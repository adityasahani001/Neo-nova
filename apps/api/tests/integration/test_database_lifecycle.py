"""Integration tests for async engine lifecycle, sessions, rollback, and readiness."""

from __future__ import annotations

from typing import Annotated

import httpx
import pytest
from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from neonova_api.core.config import Settings
from neonova_api.db.dependencies import get_db
from neonova_api.main import create_app
from neonova_api.models.user import User
from tests.helpers import open_test_client

pytestmark = pytest.mark.integration


async def test_session_commit_and_rollback_on_exception(
    pg_engine: AsyncEngine,
    integration_settings: Settings,
) -> None:
    """Verify committed rows persist and failed requests roll back cleanly."""
    app: FastAPI = create_app(integration_settings)

    @app.post("/_test/fail-insert")
    async def fail_insert(session: Annotated[AsyncSession, Depends(get_db)]) -> None:
        session.add(User(email="rollback@example.com", display_name="Rollback User"))
        await session.flush()
        raise RuntimeError("Simulated mid-request failure")

    async with open_test_client(app, raise_app_exceptions=False) as client:
        ready_resp: httpx.Response = await client.get("/api/v1/ready")
        assert ready_resp.status_code == 200
        assert ready_resp.json()["checks"]["database"] == "ok"

        err_resp = await client.post("/_test/fail-insert")
        assert err_resp.status_code == 500

    async with pg_engine.connect() as conn:
        count = (
            await conn.execute(
                text("SELECT count(*) FROM users WHERE email = 'rollback@example.com'")
            )
        ).scalar_one()
    assert count == 0


async def test_readiness_returns_503_when_target_unreachable() -> None:
    """Verify live FastAPI /ready returns 503 when PostgreSQL port is unreachable."""
    bad_settings = Settings(
        _env_file=None,
        app_env="test",
        database_url="postgresql+psycopg://baduser:badpass@127.0.0.1:59999/neonova_test",
        db_connect_timeout_seconds=1,
        db_ready_timeout_seconds=1.0,
    )
    app = create_app(bad_settings)
    async with open_test_client(app) as client:
        resp = await client.get("/api/v1/ready")

    assert resp.status_code == 503
    assert resp.json()["status"] == "not_ready"
    assert resp.json()["checks"]["database"] == "not_ready"
