"""Async Alembic migration environment for NEO NOVA 2.0."""

from __future__ import annotations

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from neonova_api import models  # noqa: F401 — registers all ORM tables on Base.metadata
from neonova_api.core.config import Settings
from neonova_api.db.base import Base
from neonova_api.db.session import build_connect_args

config = context.config

if (
    config.config_file_name is not None
    and not config.attributes.get("skip_logging_config", False)
):
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def _resolve_migration_context() -> tuple[Settings, str]:
    """Load Settings (or explicit test settings) and resolve direct migration URL."""
    try:
        preconfigured = config.attributes.get("settings")
        settings = preconfigured if isinstance(preconfigured, Settings) else Settings()
        migration_url = settings.resolve_migration_url()
    except Exception as exc:
        raise RuntimeError(
            f"Alembic migration configuration error ({type(exc).__name__})."
        ) from None
    return settings, migration_url


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode without a live database connection."""
    _settings, migration_url = _resolve_migration_context()
    context.configure(
        url=migration_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    """Execute migrations synchronously over an active async connection."""
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """Run online migrations using a direct unpooled PostgreSQL connection."""
    settings, migration_url = _resolve_migration_context()
    connectable = create_async_engine(
        migration_url,
        poolclass=pool.NullPool,
        echo=False,
        hide_parameters=True,
        connect_args=build_connect_args(settings, pooled=False),
    )

    try:
        async with connectable.begin() as connection:
            await connection.run_sync(do_run_migrations)
    finally:
        await connectable.dispose()


def run_migrations_online() -> None:
    """Entry point for online migrations supporting injected sync connections."""
    preconfigured_connection = config.attributes.get("connection")
    if isinstance(preconfigured_connection, Connection):
        do_run_migrations(preconfigured_connection)
        return
    if preconfigured_connection is not None:
        raise TypeError("Alembic config.attributes['connection'] must be a SQLAlchemy Connection.")

    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
