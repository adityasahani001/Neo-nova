"""Tests for liveness (/api/v1/health) and readiness (/api/v1/ready) endpoints."""

from __future__ import annotations

import httpx
import pytest

from neonova_api.api.v1.endpoints import health as health_endpoint
from neonova_api.core.config import Settings
from neonova_api.main import create_app
from tests.helpers import open_test_client


async def test_health_endpoint_preserves_frontend_contract(client: httpx.AsyncClient) -> None:
    """Verify GET /api/v1/health matches the Next.js health proxy contract."""
    response = await client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"
    assert response.json() == {
        "status": "ok",
        "service": "neonova-api",
        "version": "2.0.0-dev",
    }


async def test_health_endpoint_succeeds_without_lifespan() -> None:
    """Verify liveness returns 200 even before lifespan startup."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    async with open_test_client(app, run_lifespan=False) as unstarted_client:
        response = await unstarted_client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


async def test_readiness_endpoint_returns_200_without_db_in_test_mode(
    client: httpx.AsyncClient,
) -> None:
    """Verify GET /api/v1/ready returns 200 with database not_configured when optional."""
    response = await client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "service": "neonova-api",
        "version": "2.0.0-dev",
        "checks": {
            "configuration": "ok",
            "lifecycle": "ok",
            "database": "not_configured",
        },
    }


async def test_readiness_returns_503_when_db_required_but_missing() -> None:
    """Verify DB_REQUIRED=true returns 503 when database_url is unset."""
    app = create_app(Settings(_env_file=None, app_env="development", db_required=True))
    async with open_test_client(app) as ready_client:
        response = await ready_client.get("/api/v1/ready")

    assert response.status_code == 503
    assert response.json()["status"] == "not_ready"
    assert response.json()["checks"]["database"] == "not_ready"


async def test_readiness_returns_503_in_protected_envs_even_if_db_required_false() -> None:
    """Verify DB_REQUIRED=false cannot weaken mandatory staging/production DB requirement."""
    for env in ("staging", "production"):
        app = create_app(Settings(_env_file=None, app_env=env, db_required=False))
        async with open_test_client(app) as protected_client:
            response = await protected_client.get("/api/v1/ready")

        assert response.status_code == 503
        assert response.json() == {
            "status": "not_ready",
            "service": "neonova-api",
            "version": "2.0.0-dev",
            "checks": {
                "configuration": "ok",
                "lifecycle": "ok",
                "database": "not_ready",
            },
        }


async def test_readiness_returns_503_when_configured_db_is_unreachable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify configured but unreachable DB returns sanitized 503 without DSN leakage."""

    async def _fail_probe(_engine: object, *, timeout_seconds: float) -> bool:
        assert timeout_seconds > 0
        return False

    monkeypatch.setattr(health_endpoint, "check_database_readiness", _fail_probe)

    secret_dsn = "postgresql+psycopg://app_user:SYNTHETIC_DB_SECRET@db.internal:5432/neonova_dev"
    app = create_app(Settings(_env_file=None, app_env="development", database_url=secret_dsn))
    async with open_test_client(app) as ready_client:
        response = await ready_client.get("/api/v1/ready")

    assert response.status_code == 503
    assert response.json()["status"] == "not_ready"
    assert response.json()["checks"]["database"] == "not_ready"
    assert "SYNTHETIC_DB_SECRET" not in response.text
    assert "db.internal" not in response.text


async def test_readiness_returns_200_when_configured_db_probe_succeeds(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify configured DB returning True yields 200 with database status ok."""

    async def _ok_probe(_engine: object, *, timeout_seconds: float) -> bool:
        assert timeout_seconds > 0
        return True

    monkeypatch.setattr(health_endpoint, "check_database_readiness", _ok_probe)

    app = create_app(
        Settings(
            _env_file=None,
            app_env="production",
            database_url="postgresql+psycopg://user:secret@db.example:5432/neonova?sslmode=verify-full",
        )
    )
    async with open_test_client(app) as ready_client:
        response = await ready_client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json()["checks"]["database"] == "ok"


async def test_readiness_endpoint_returns_503_when_not_ready() -> None:
    """Verify GET /api/v1/ready returns 503 when application lifecycle is not ready."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    async with open_test_client(app, run_lifespan=False) as unstarted_client:
        response = await unstarted_client.get("/api/v1/ready")

    assert response.status_code == 503
    assert response.json() == {
        "status": "not_ready",
        "service": "neonova-api",
        "version": "2.0.0-dev",
        "checks": {
            "configuration": "ok",
            "lifecycle": "not_ready",
            "database": "not_configured",
        },
    }
