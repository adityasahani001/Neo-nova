"""Tests for Request ID validation, concurrent isolation, and structured log safety."""

from __future__ import annotations

import asyncio
import json
import logging
from logging.config import fileConfig
from pathlib import Path

import httpx
import pytest
import structlog

from neonova_api.core.config import Settings
from neonova_api.core.logging import (
    _APP_HANDLER_ATTR,
    configure_logging,
    redact_sensitive_processor,
)
from neonova_api.main import create_app
from tests.helpers import open_test_client


async def test_request_id_generation_and_validation(client: httpx.AsyncClient) -> None:
    """Verify valid request IDs propagate and invalid/unsafe values are replaced."""
    generated = await client.get("/api/v1/health")
    assert generated.status_code == 200
    assert len(generated.headers["x-request-id"]) == 32

    propagated = await client.get(
        "/api/v1/health",
        headers={"X-Request-ID": "trace_123.abc-XYZ"},
    )
    assert propagated.headers["x-request-id"] == "trace_123.abc-XYZ"

    oversized = await client.get(
        "/api/v1/health",
        headers={"X-Request-ID": "a" * 65},
    )
    assert oversized.headers["x-request-id"] != "a" * 65
    assert len(oversized.headers["x-request-id"]) == 32

    invalid_chars = await client.get(
        "/api/v1/health",
        headers={"X-Request-ID": "bad id;injected=1"},
    )
    assert invalid_chars.headers["x-request-id"] != "bad id;injected=1"


async def test_concurrent_request_context_isolation(client: httpx.AsyncClient) -> None:
    """Verify concurrent requests maintain isolated request IDs without leaking context."""
    expected_ids = [f"concurrent-req-{idx}" for idx in range(12)]
    responses = await asyncio.gather(
        *(
            client.get("/api/v1/health", headers={"X-Request-ID": req_id})
            for req_id in expected_ids
        )
    )

    for expected, response in zip(expected_ids, responses, strict=True):
        assert response.status_code == 200
        assert response.headers["x-request-id"] == expected

    assert structlog.contextvars.get_contextvars() == {}


def test_recursive_sensitive_field_redaction() -> None:
    """Verify nested credentials, cookies, tokens, and Bearer strings are redacted."""
    sample_event = {
        "event": "auth_debug",
        "authorization": "Bearer top-secret-jwt",
        "nested": {
            "user_password": "plain-password",
            "headers": {"Cookie": "session=abc", "X-API-Key": "key-123"},
            "items": [{"refresh_token": "tok-456"}, "Header Bearer xyz.123"],
        },
        "safe_field": "ok",
    }

    redacted = redact_sensitive_processor(None, "info", sample_event)

    serialized = json.dumps(redacted)
    for secret in (
        "top-secret-jwt",
        "plain-password",
        "session=abc",
        "key-123",
        "tok-456",
        "xyz.123",
    ):
        assert secret not in serialized
    assert redacted["safe_field"] == "ok"
    assert redacted["authorization"] == "[REDACTED]"


def test_configure_logging_is_idempotent_and_preserves_external_handlers() -> None:
    """Verify configure_logging keeps external handlers, avoids dupes, disables access."""
    root_logger = logging.getLogger()
    external_handler = logging.NullHandler()
    root_logger.addHandler(external_handler)
    try:
        configure_logging("INFO", "test")
        configure_logging("DEBUG", "test")

        owned = [h for h in root_logger.handlers if getattr(h, _APP_HANDLER_ATTR, False)]
        assert len(owned) == 1
        assert external_handler in root_logger.handlers
        assert logging.getLogger("uvicorn.access").disabled is True
    finally:
        root_logger.removeHandler(external_handler)


async def test_request_logs_exclude_sensitive_headers_and_query(
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Verify caplog captures request_id and duration_ms without secrets or query params."""
    app = create_app(Settings(_env_file=None, app_env="test"))

    async with open_test_client(app) as test_client:
        with caplog.at_level(logging.INFO):
            response = await test_client.get(
                "/api/v1/health?api_key=RAW_QUERY_SECRET",
                headers={
                    "X-Request-ID": "log-check-001",
                    "Authorization": "Bearer SUPER_SECRET_BEARER",
                    "Cookie": "refresh=SECRET_COOKIE",
                },
            )

    assert response.status_code == 200
    combined_logs = caplog.text
    assert "http_request_completed" in combined_logs
    assert "log-check-001" in combined_logs
    assert "duration_ms" in combined_logs
    assert "RAW_QUERY_SECRET" not in combined_logs
    assert "SUPER_SECRET_BEARER" not in combined_logs
    assert "SECRET_COOKIE" not in combined_logs


def test_uvicorn_exception_logging_is_sanitized(
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Ensure Uvicorn exception logs never expose raw exception details."""
    create_app(Settings(_env_file=None, app_env="test"))
    logger = logging.getLogger("uvicorn.error")

    with caplog.at_level(logging.ERROR):
        try:
            raise RuntimeError("SYNTHETIC_EXCEPTION_SECRET")
        except RuntimeError:
            logger.exception("Exception in ASGI application")

    assert "RuntimeError" in caplog.text
    assert "details suppressed" in caplog.text
    assert "SYNTHETIC_EXCEPTION_SECRET" not in caplog.text
    assert "Traceback" not in caplog.text


def test_database_url_redaction_preserves_harmless_urls() -> None:
    """Verify DB URLs and embedded DSN passwords scrub without hiding harmless URL fields."""
    sample_event = {
        "event": "db_config_debug",
        "database_url": "postgresql+psycopg://app:SYNTHETIC_APP_PW@host:5432/db",
        "migration_database_url": "postgresql+psycopg://mig:SYNTHETIC_MIG_PW@host:5432/db",
        "test_database_url": "postgresql+psycopg://tst:SYNTHETIC_TST_PW@localhost:5432/db_test",
        "embedded_msg": "Failed connecting to postgres://u1:p%40ss%2Fword@db.example:5432/neonova",
        "request_url": "https://api.example/api/v1/health",
        "docs_url": "/docs",
    }

    redacted = redact_sensitive_processor(None, "info", sample_event)
    serialized = json.dumps(redacted)

    for secret in ("SYNTHETIC_APP_PW", "SYNTHETIC_MIG_PW", "SYNTHETIC_TST_PW", "p%40ss%2Fword"):
        assert secret not in serialized

    assert redacted["database_url"] == "[REDACTED]"
    assert redacted["migration_database_url"] == "[REDACTED]"
    assert redacted["test_database_url"] == "[REDACTED]"
    assert redacted["embedded_msg"] == "Failed connecting to postgres://[REDACTED]@db.example:5432/neonova"
    assert redacted["request_url"] == "https://api.example/api/v1/health"
    assert redacted["docs_url"] == "/docs"


async def test_logging_survives_alembic_file_config_interference(
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Verify Alembic fileConfig does not break request logging, Uvicorn filter, or caplog."""
    alembic_ini = Path(__file__).resolve().parents[1] / "alembic.ini"
    root_logger = logging.getLogger()
    saved_handlers = list(root_logger.handlers)
    saved_level = root_logger.level

    try:
        # Ensure app loggers exist prior to fileConfig, mirroring test collection order.
        create_app(Settings(_env_file=None, app_env="test"))

        # Standard fileConfig with disable_existing_loggers=False preserves existing loggers.
        fileConfig(str(alembic_ini), disable_existing_loggers=False)
        assert logging.getLogger("neonova_api.core.middleware").disabled is False
        assert logging.getLogger("uvicorn.error").disabled is False

        # Even if an external tool runs fileConfig(disable_existing_loggers=True),
        # configure_logging() via create_app() restores app and server loggers cleanly.
        fileConfig(str(alembic_ini), disable_existing_loggers=True)
        # Re-attach Pytest's caplog handler because fileConfig replaces root handlers;
        # this mirrors subsequent tests acquiring a fresh caplog fixture.
        for handler in saved_handlers:
            if handler not in root_logger.handlers:
                root_logger.addHandler(handler)

        app = create_app(Settings(_env_file=None, app_env="test"))

        async with open_test_client(app) as app_client:
            with caplog.at_level(logging.INFO):
                resp = await app_client.get(
                    "/api/v1/health?secret=SYNTHETIC_ALEMBIC_QUERY_SECRET",
                    headers={"Authorization": "Bearer SYNTHETIC_ALEMBIC_BEARER"},
                )

        assert resp.status_code == 200
        assert "request_completed" in caplog.text
        assert "SYNTHETIC_ALEMBIC_QUERY_SECRET" not in caplog.text
        assert "SYNTHETIC_ALEMBIC_BEARER" not in caplog.text

        server_logger = logging.getLogger("uvicorn.error")
        with caplog.at_level(logging.ERROR):
            try:
                raise RuntimeError("SYNTHETIC_ALEMBIC_EXCEPTION_SECRET")
            except RuntimeError:
                server_logger.exception("Exception after fileConfig")

        assert "RuntimeError" in caplog.text
        assert "details suppressed" in caplog.text
        assert "SYNTHETIC_ALEMBIC_EXCEPTION_SECRET" not in caplog.text
    finally:
        for handler in list(root_logger.handlers):
            if handler not in saved_handlers and not getattr(handler, _APP_HANDLER_ATTR, False):
                root_logger.removeHandler(handler)
        for handler in saved_handlers:
            if handler not in root_logger.handlers:
                root_logger.addHandler(handler)
        root_logger.setLevel(saved_level)
        configure_logging("INFO", "test")
