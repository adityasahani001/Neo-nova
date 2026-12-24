"""Typed Pydantic schemas for liveness and readiness endpoints."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Liveness response schema preserved for frontend proxy compatibility."""

    status: Literal["ok"]
    service: str
    version: str


class ReadinessResponse(BaseModel):
    """Readiness response schema reporting genuine application checks."""

    status: Literal["ready", "not_ready"]
    service: str
    version: str
    checks: dict[str, Literal["ok", "not_ready"]]
