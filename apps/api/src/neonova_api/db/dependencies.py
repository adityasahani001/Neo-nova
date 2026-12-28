"""FastAPI dependency injection helpers for request-scoped database sessions."""

from __future__ import annotations

from collections.abc import AsyncIterator

from fastapi import Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from neonova_api.core.exceptions import AppError


async def get_db(request: Request) -> AsyncIterator[AsyncSession]:
    """Yield a request-scoped AsyncSession with automatic rollback on unhandled errors."""
    session_factory = getattr(request.app.state, "db_session_factory", None)
    if session_factory is None:
        raise AppError(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="SERVICE_UNAVAILABLE",
            message="Database service is unavailable.",
        )

    async with session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
