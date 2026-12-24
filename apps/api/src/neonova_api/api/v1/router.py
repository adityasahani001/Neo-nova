"""API v1 router aggregation."""

from __future__ import annotations

from fastapi import APIRouter

from neonova_api.api.v1.endpoints.health import router as health_router

api_router = APIRouter()
api_router.include_router(health_router)
