"""Shared pytest fixtures and environment isolation for NEO NOVA 2.0 API."""

from __future__ import annotations

from collections.abc import AsyncIterator, Iterator

import httpx
import pytest

from neonova_api.core.config import Settings, get_settings
from neonova_api.main import create_app
from tests.helpers import open_test_client

_ENV_VARS_TO_ISOLATE = (
    "APP_NAME",
    "APP_ENV",
    "API_HOST",
    "API_PORT",
    "LOG_LEVEL",
    "CORS_ORIGINS",
    "CORS_ALLOW_CREDENTIALS",
    "DOCS_ENABLED",
)


@pytest.fixture(autouse=True)
def isolate_test_environment(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Isolate tests from host OS env overrides and cached Settings."""
    for env_var in _ENV_VARS_TO_ISOLATE:
        monkeypatch.delenv(env_var, raising=False)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
async def client() -> AsyncIterator[httpx.AsyncClient]:
    """Provide an active test-mode FastAPI client isolated from local .env files."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    async with open_test_client(app) as async_client:
        yield async_client
