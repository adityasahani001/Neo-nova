"""Tests for liveness (/api/v1/health) and readiness (/api/v1/ready) endpoints."""

from __future__ import annotations

import httpx

from neonova_api.core.config import Settings
from neonova_api.main import create_app
from tests.helpers import open_test_client


async def test_health_endpoint_preserves_frontend_contract(client: httpx.AsyncClient) -> None:
    """Verify GET /api/v1/health matches the Next.js health proxy contract."""
    response = await client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"
    assert response.json() == {
        "status": "ok",
        "service": "neonova-api",
        "version": "2.0.0-dev",
    }


async def test_health_endpoint_succeeds_without_lifespan() -> None:
    """Verify liveness returns 200 even before lifespan startup."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    async with open_test_client(app, run_lifespan=False) as unstarted_client:
        response = await unstarted_client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


async def test_readiness_endpoint_returns_200_when_ready(client: httpx.AsyncClient) -> None:
    """Verify GET /api/v1/ready returns 200 with genuine configuration/lifecycle checks."""
    response = await client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "service": "neonova-api",
        "version": "2.0.0-dev",
        "checks": {
            "configuration": "ok",
            "lifecycle": "ok",
        },
    }


async def test_readiness_endpoint_returns_503_when_not_ready() -> None:
    """Verify GET /api/v1/ready returns 503 when application lifecycle is not ready."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    async with open_test_client(app, run_lifespan=False) as unstarted_client:
        response = await unstarted_client.get("/api/v1/ready")

    assert response.status_code == 503
    assert response.json() == {
        "status": "not_ready",
        "service": "neonova-api",
        "version": "2.0.0-dev",
        "checks": {
            "configuration": "ok",
            "lifecycle": "not_ready",
        },
    }
