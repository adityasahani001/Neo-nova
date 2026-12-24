"""Smoke tests for the Phase 2.2 FastAPI foundation."""

from fastapi.testclient import TestClient

from neonova_api.main import create_app


def test_health_endpoint_returns_ok() -> None:
    """Verify that the liveness probe succeeds without external dependencies."""
    client = TestClient(create_app())

    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "neonova-api",
        "version": "2.0.0-dev",
    }
