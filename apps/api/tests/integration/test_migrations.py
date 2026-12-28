"""Alembic upgrade, downgrade, round-trip, and schema drift verification tests."""

from __future__ import annotations

import pytest
from alembic import command
from sqlalchemy import inspect

from neonova_api.core.config import Settings
from neonova_api.db.session import create_db_engine
from tests.integration.conftest import build_test_alembic_config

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
    cfg = build_test_alembic_config(integration_settings)
    command.upgrade(cfg, "head")

    engine = create_db_engine(integration_settings)
    try:
        async with engine.connect() as conn:
            tables_after_up = await conn.run_sync(
                lambda sync_c: set(inspect(sync_c).get_table_names())
            )
        assert _EXPECTED_TABLES.issubset(tables_after_up)

        command.downgrade(cfg, "base")

        async with engine.connect() as conn:
            tables_after_down = await conn.run_sync(
                lambda sync_c: set(inspect(sync_c).get_table_names())
            )
        assert _EXPECTED_TABLES.isdisjoint(tables_after_down)

        command.upgrade(cfg, "head")
        command.check(cfg)
    finally:
        await engine.dispose()
