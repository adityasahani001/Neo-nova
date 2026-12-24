"""Minimal runnable FastAPI application for Phase 2.2 foundation."""

from fastapi import FastAPI

from neonova_api import __version__
from neonova_api.config import get_settings


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    @app.get("/api/v1/health", tags=["health"])
    def health_check() -> dict[str, str]:
        """Liveness probe operating without database or external dependencies."""
        return {
            "status": "ok",
            "service": "neonova-api",
            "version": __version__,
        }

    return app


app = create_app()
