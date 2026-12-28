"""Liveness and readiness endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Request, status
from fastapi.responses import JSONResponse

from neonova_api import __version__
from neonova_api.db.session import check_database_readiness
from neonova_api.schemas.health import (
    HealthResponse,
    ReadinessCheckStatus,
    ReadinessResponse,
)

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Liveness probe operating without database or external dependencies."""
    return HealthResponse(
        status="ok",
        service="neonova-api",
        version=__version__,
    )


@router.get(
    "/ready",
    response_model=ReadinessResponse,
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"model": ReadinessResponse}},
)
async def readiness_check(request: Request) -> ReadinessResponse | JSONResponse:
    """Readiness probe verifying configuration, lifecycle, and database connectivity.

    Note: SELECT 1 checks live PostgreSQL connectivity only, not migration completeness.
    """
    settings = getattr(request.app.state, "settings", None)
    settings_loaded = settings is not None
    lifecycle_ready = bool(getattr(request.app.state, "is_ready", False))
    db_engine = getattr(request.app.state, "db_engine", None)

    database_status: ReadinessCheckStatus
    if db_engine is not None and settings is not None:
        db_ok = await check_database_readiness(
            db_engine,
            timeout_seconds=settings.db_ready_timeout_seconds,
        )
        database_status = "ok" if db_ok else "not_ready"
    elif settings is not None and not settings.requires_database:
        database_status = "not_configured"
    else:
        database_status = "not_ready"

    checks: dict[str, ReadinessCheckStatus] = {
        "configuration": "ok" if settings_loaded else "not_ready",
        "lifecycle": "ok" if lifecycle_ready else "not_ready",
        "database": database_status,
    }

    overall_ready = (
        settings_loaded
        and lifecycle_ready
        and database_status in ("ok", "not_configured")
    )

    if overall_ready:
        return ReadinessResponse(
            status="ready",
            service="neonova-api",
            version=__version__,
            checks=checks,
        )

    payload = ReadinessResponse(
        status="not_ready",
        service="neonova-api",
        version=__version__,
        checks=checks,
    )
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content=payload.model_dump(),
    )
