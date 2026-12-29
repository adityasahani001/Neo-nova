"""Alembic upgrade, downgrade, round-trip, and schema drift verification tests."""

from __future__ import annotations

import logging

import pytest
from alembic import command
from sqlalchemy import inspect

from neonova_api.core.config import Settings
from neonova_api.db.session import create_db_engine
from neonova_api.main import create_app
from tests.helpers import open_test_client
from tests.integration.conftest import run_alembic_command

pytestmark = pytest.mark.integration

_EXPECTED_TABLES = {
    "users",
    "user_preferences",
    "conversations",
    "messages",
    "model_pricing",
    "usage_events",
    "budgets",
}


async def test_alembic_upgrade_downgrade_and_drift_check(
    integration_settings: Settings,
) -> None:
    """Verify upgrade head -> downgrade base -> upgrade head -> alembic check cleanly."""
    await run_alembic_command(
        integration_settings,
        lambda cfg: command.upgrade(cfg, "head"),
    )

    engine = create_db_engine(integration_settings)
    try:
        async with engine.connect() as conn:
            tables_after_up = await conn.run_sync(
                lambda sync_c: set(inspect(sync_c).get_table_names())
            )
        assert _EXPECTED_TABLES.issubset(tables_after_up)

        await run_alembic_command(
            integration_settings,
            lambda cfg: command.downgrade(cfg, "base"),
        )

        async with engine.connect() as conn:
            tables_after_down = await conn.run_sync(
                lambda sync_c: set(inspect(sync_c).get_table_names())
            )
        assert _EXPECTED_TABLES.isdisjoint(tables_after_down)

        await run_alembic_command(
            integration_settings,
            lambda cfg: command.upgrade(cfg, "head"),
        )
        await run_alembic_command(
            integration_settings,
            lambda cfg: command.check(cfg),
        )
    finally:
        await engine.dispose()


async def test_programmatic_migrations_preserve_logging_and_caplog(
    integration_settings: Settings,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Verify running Alembic programmatically preserves app and Pytest caplog logging."""
    await run_alembic_command(
        integration_settings,
        lambda cfg: command.upgrade(cfg, "head"),
    )

    app = create_app(integration_settings)
    async with open_test_client(app) as app_client:
        with caplog.at_level(logging.INFO):
            response = await app_client.get(
                "/api/v1/health?token=SYNTHETIC_MIGRATION_LOG_SECRET",
                headers={"Authorization": "Bearer SYNTHETIC_MIGRATION_BEARER"},
            )

    assert response.status_code == 200
    assert "request_completed" in caplog.text
    assert "SYNTHETIC_MIGRATION_LOG_SECRET" not in caplog.text
    assert "SYNTHETIC_MIGRATION_BEARER" not in caplog.text

    server_logger = logging.getLogger("uvicorn.error")
    with caplog.at_level(logging.ERROR):
        try:
            raise RuntimeError("SYNTHETIC_UVICORN_MIGRATION_SECRET")
        except RuntimeError:
            server_logger.exception("Exception after migration")

    assert "RuntimeError" in caplog.text
    assert "details suppressed" in caplog.text
    assert "SYNTHETIC_UVICORN_MIGRATION_SECRET" not in caplog.text
