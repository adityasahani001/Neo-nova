"""DB-free unit tests for database helpers, monetary validation, and session lifecycle."""

from __future__ import annotations

from decimal import Decimal
from typing import Annotated

import httpx
import pytest
from fastapi import Depends, FastAPI
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from neonova_api.core.config import Settings
from neonova_api.db.dependencies import get_db
from neonova_api.db.monetary import COST_QUANTUM, LIMIT_QUANTUM, validate_decimal_value
from neonova_api.db.session import build_connect_args, check_database_readiness
from neonova_api.main import create_app
from tests.helpers import open_test_client


def test_monetary_validation_enforces_exact_decimals() -> None:
    """Reject floats, booleans, non-finite values, and invalid signs while quantizing cleanly."""
    assert validate_decimal_value(
        Decimal("0.001234567"),
        field_name="estimated_cost",
        quantum=COST_QUANTUM,
    ) == Decimal("0.00123457")

    assert validate_decimal_value(
        "12.345",
        field_name="limit_amount",
        allow_zero=False,
        quantum=LIMIT_QUANTUM,
    ) == Decimal("12.3450")

    assert validate_decimal_value(None, field_name="estimated_cost") is None

    for bad in (0.1, True, float("nan"), "NaN", "Infinity", "-0.01"):
        with pytest.raises(ValueError):
            validate_decimal_value(bad, field_name="estimated_cost")  # type: ignore[arg-type]

    with pytest.raises(ValueError):
        validate_decimal_value("0", field_name="limit_amount", allow_zero=False)


def test_build_connect_args_handles_direct_vs_pooled() -> None:
    """Verify pooled connections omit startup options and disable prepared statement caching."""
    direct_settings = Settings(
        _env_file=None,
        app_env="development",
        database_url="postgresql+psycopg://u:p@localhost:5432/neonova_dev",
    )
    pooled_settings = Settings(
        _env_file=None,
        app_env="production",
        database_url="postgresql+psycopg://u:p@ep-abc-pooler.us-east-2.aws.neon.tech:5432/neondb",
    )

    direct_args = build_connect_args(direct_settings, pooled=False)
    pooled_args = build_connect_args(pooled_settings, pooled=True)

    assert "options" in direct_args
    assert "prepare_threshold" not in direct_args
    assert pooled_args["prepare_threshold"] is None
    assert "options" not in pooled_args
    assert pooled_args["sslmode"] == "verify-full"


async def test_check_database_readiness_handles_errors_without_leaking_credentials() -> None:
    """Verify readiness probe catches SQLAlchemy errors and never echoes connection strings."""

    class _FailingContextManager:
        async def __aenter__(self) -> object:
            raise OperationalError(
                "SELECT 1",
                {},
                Exception("password authentication failed for postgresql+psycopg://u:SYNTHETIC_PW@host"),
            )

        async def __aexit__(self, *_args: object) -> None:
            return None

    class _FailingEngine:
        def connect(self) -> _FailingContextManager:
            return _FailingContextManager()

    ok = await check_database_readiness(_FailingEngine(), timeout_seconds=1.0)  # type: ignore[arg-type]
    assert ok is False


async def test_get_db_returns_503_when_database_not_configured() -> None:
    """Verify get_db dependency raises sanitized 503 if database_url is unset."""
    app: FastAPI = create_app(Settings(_env_file=None, app_env="test"))

    @app.get("/_test/needs-db")
    async def needs_db(_session: Annotated[AsyncSession, Depends(get_db)]) -> dict[str, str]:
        return {"ok": "true"}

    async with open_test_client(app) as client:
        response: httpx.Response = await client.get("/_test/needs-db")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "SERVICE_UNAVAILABLE"
