"""Typed Pydantic schemas for liveness and readiness endpoints."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

ReadinessCheckStatus = Literal["ok", "not_ready", "not_configured"]


class HealthResponse(BaseModel):
    """Liveness response schema preserved for frontend proxy compatibility."""

    status: Literal["ok"]
    service: str
    version: str


class ReadinessResponse(BaseModel):
    """Readiness response schema reporting genuine configuration, lifecycle, and DB checks."""

    status: Literal["ready", "not_ready"]
    service: str
    version: str
    checks: dict[str, ReadinessCheckStatus]
