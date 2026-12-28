"""FastAPI application factory and ASGI entry point for NEO NOVA 2.0."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from neonova_api import __version__
from neonova_api.api.v1.router import api_router
from neonova_api.core.config import Settings, get_settings
from neonova_api.core.exceptions import register_exception_handlers
from neonova_api.core.logging import configure_logging, get_logger
from neonova_api.core.middleware import REQUEST_ID_HEADER, RequestContextMiddleware
from neonova_api.db.session import create_db_engine, create_session_factory


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    active_settings = settings or get_settings()
    configure_logging(active_settings.log_level, active_settings.app_env)
    logger = get_logger(__name__)

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        configure_logging(active_settings.log_level, active_settings.app_env)
        application.state.settings = active_settings

        engine = None
        if active_settings.database_url is not None:
            engine = create_db_engine(active_settings)
            application.state.db_engine = engine
            application.state.db_session_factory = create_session_factory(engine)
        else:
            application.state.db_engine = None
            application.state.db_session_factory = None

        application.state.is_ready = True
        logger.info(
            "application_startup",
            app_env=active_settings.app_env,
            version=__version__,
            docs_enabled=active_settings.show_docs,
            database_configured=engine is not None,
        )
        try:
            yield
        finally:
            application.state.is_ready = False
            if engine is not None:
                await engine.dispose()
            application.state.db_engine = None
            application.state.db_session_factory = None
            logger.info("application_shutdown", app_env=active_settings.app_env)

    application = FastAPI(
        title=active_settings.app_name,
        version=__version__,
        lifespan=lifespan,
        docs_url="/docs" if active_settings.show_docs else None,
        redoc_url="/redoc" if active_settings.show_docs else None,
        openapi_url="/openapi.json" if active_settings.show_docs else None,
    )
    application.state.settings = active_settings
    application.state.is_ready = False
    application.state.db_engine = None
    application.state.db_session_factory = None

    register_exception_handlers(application)

    # Registration order matters in Starlette: the last middleware added is outermost.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origins,
        allow_credentials=active_settings.cors_allow_credentials,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token", "X-Request-ID"],
        expose_headers=[REQUEST_ID_HEADER],
    )
    application.add_middleware(RequestContextMiddleware)

    application.include_router(api_router, prefix="/api/v1")
    return application


app = create_app()
