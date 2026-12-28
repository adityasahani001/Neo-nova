"""Async SQLAlchemy engine, session factory, and connectivity verification."""

from __future__ import annotations

import asyncio
from typing import Any

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from neonova_api.core.config import Settings
from neonova_api.core.logging import get_logger

_logger = get_logger(__name__)


def build_connect_args(settings: Settings, *, pooled: bool) -> dict[str, Any]:
    """Build psycopg v3 connection arguments for direct or pooled PostgreSQL hosts."""
    connect_args: dict[str, Any] = {
        "connect_timeout": settings.db_connect_timeout_seconds,
    }
    if settings.effective_ssl_mode is not None:
        connect_args["sslmode"] = settings.effective_ssl_mode

    if pooled:
        # Conservative choice for transaction poolers (e.g. PgBouncer); disable server-side
        # prepared statement caching unless explicitly configured for session-level support.
        connect_args["prepare_threshold"] = None
    else:
        connect_args["options"] = f"-c statement_timeout={settings.db_statement_timeout_ms}"

    return connect_args


def create_db_engine(settings: Settings) -> AsyncEngine:
    """Create the application-owned async PostgreSQL engine."""
    if not settings.database_url:
        raise RuntimeError("Cannot initialize database engine without DATABASE_URL.")

    return create_async_engine(
        settings.database_url,
        echo=False,
        echo_pool=False,
        hide_parameters=True,
        pool_pre_ping=True,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_timeout=settings.db_pool_timeout_seconds,
        pool_recycle=settings.db_pool_recycle_seconds,
        connect_args=build_connect_args(settings, pooled=settings.is_pooled_connection),
    )


def create_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    """Create an async session factory with explicit transaction boundaries."""
    return async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
        autocommit=False,
    )


async def check_database_readiness(
    engine: AsyncEngine,
    *,
    timeout_seconds: float,
) -> bool:
    """Verify lightweight PostgreSQL connectivity using bounded SELECT 1.

    Note: SELECT 1 checks live connectivity only, not Alembic migration completeness.
    """

    async def _probe() -> None:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))

    try:
        await asyncio.wait_for(_probe(), timeout=timeout_seconds)
        return True
    except (TimeoutError, SQLAlchemyError, OSError) as exc:
        _logger.warning(
            "database_readiness_failed",
            exception_type=type(exc).__name__,
        )
        return False
