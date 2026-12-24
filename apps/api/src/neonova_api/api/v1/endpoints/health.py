"""Liveness and readiness endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Request, status
from fastapi.responses import JSONResponse

from neonova_api import __version__
from neonova_api.schemas.health import HealthResponse, ReadinessResponse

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
    """Readiness probe verifying genuine configuration and lifecycle state."""
    settings_loaded = getattr(request.app.state, "settings", None) is not None
    lifecycle_ready = bool(getattr(request.app.state, "is_ready", False))

    checks: dict[str, str] = {
        "configuration": "ok" if settings_loaded else "not_ready",
        "lifecycle": "ok" if lifecycle_ready else "not_ready",
    }

    if settings_loaded and lifecycle_ready:
        return ReadinessResponse(
            status="ready",
            service="neonova-api",
            version=__version__,
            checks={"configuration": "ok", "lifecycle": "ok"},
        )

    payload = ReadinessResponse(
        status="not_ready",
        service="neonova-api",
        version=__version__,
        checks={
            "configuration": "ok" if checks["configuration"] == "ok" else "not_ready",
            "lifecycle": "ok" if checks["lifecycle"] == "ok" else "not_ready",
        },
    )
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content=payload.model_dump(),
    )
