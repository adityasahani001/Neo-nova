"""Fixtures and strict disposable-target safety checks for PostgreSQL integration tests."""

from __future__ import annotations

import os
from collections.abc import AsyncIterator
from pathlib import Path
from urllib.parse import urlsplit

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from neonova_api.core.config import Settings, normalize_postgres_url
from neonova_api.db.session import create_db_engine, create_session_factory

_AUTHORIZED_TEST_HOSTS = frozenset({"localhost", "127.0.0.1", "::1", "postgres", "db"})
_API_ROOT = Path(__file__).resolve().parents[2]
ALEMBIC_INI_PATH = _API_ROOT / "alembic.ini"


def resolve_authorized_test_database_url() -> str:
    """Validate integration test execution mode and ensure target DB is disposable."""
    is_ci = os.getenv("CI", "").strip().lower() == "true"
    integration_enabled = os.getenv("DB_INTEGRATION_TESTS", "").strip().lower() == "true"

    if not integration_enabled:
        if is_ci:
            pytest.fail("DB_INTEGRATION_TESTS=true is required in CI backend runs.")
        pytest.skip(
            "Integration tests skipped (set DB_INTEGRATION_TESTS=true and TEST_DATABASE_URL)."
        )

    raw_url = os.getenv("TEST_DATABASE_URL", "").strip()
    if not raw_url:
        pytest.fail("TEST_DATABASE_URL must be configured when DB_INTEGRATION_TESTS=true.")

    normalized = normalize_postgres_url(raw_url)
    parsed = urlsplit(normalized)
    host = (parsed.hostname or "").lower()
    db_name = parsed.path.lstrip("/")

    if not (db_name == "test" or db_name.endswith("_test")):
        pytest.fail(
            f"Refusing destructive tests against non-test database name '{db_name}'. "
            "Database name must equal 'test' or end with '_test'."
        )

    if host not in _AUTHORIZED_TEST_HOSTS:
        pytest.fail(
            f"Refusing destructive tests against non-local/remote host '{host}'. "
            "Destructive integration tests only target authorized local or CI containers."
        )

    return normalized


@pytest.fixture
def test_db_url() -> str:
    """Provide validated disposable PostgreSQL URL for an integration test."""
    return resolve_authorized_test_database_url()


@pytest.fixture
def integration_settings(test_db_url: str) -> Settings:
    """Provide Settings locked to APP_ENV=test and isolated TEST_DATABASE_URL."""
    return Settings(
        _env_file=None,
        app_env="test",
        database_url=test_db_url,
        migration_database_url=test_db_url,
        db_required=True,
    )


def build_test_alembic_config(integration_settings: Settings) -> Config:
    """Construct Alembic Config bound directly to isolated integration settings."""
    cfg = Config(str(ALEMBIC_INI_PATH))
    cfg.attributes["settings"] = integration_settings
    return cfg


@pytest.fixture
async def pg_engine(integration_settings: Settings) -> AsyncIterator[AsyncEngine]:
    """Ensure Alembic schema is migrated at head and yield a clean AsyncEngine."""
    alembic_cfg = build_test_alembic_config(integration_settings)
    command.upgrade(alembic_cfg, "head")

    engine = create_db_engine(integration_settings)
    try:
        async with engine.begin() as conn:
            await conn.execute(
                text(
                    "TRUNCATE TABLE budgets, usage_events, model_pricing, "
                    "messages, conversations, user_preferences, users CASCADE"
                )
            )
        yield engine
    finally:
        await engine.dispose()


@pytest.fixture
async def db_session(pg_engine: AsyncEngine) -> AsyncIterator[AsyncSession]:
    """Provide a request-style AsyncSession against the migrated test database."""
    factory = create_session_factory(pg_engine)
    async with factory() as session:
        yield session
        await session.rollback()
