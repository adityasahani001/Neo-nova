"""Tests for app factory, lifespan, errors, CORS, security headers, and ASGI streaming."""

from __future__ import annotations

from collections.abc import AsyncIterator

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, field_validator

from neonova_api.core.config import Settings
from neonova_api.core.exceptions import AppError
from neonova_api.main import create_app
from tests.helpers import open_test_client

_EXPECTED_SECURITY_HEADERS = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
}


def _assert_security_headers(headers: httpx.Headers) -> None:
    for name, expected in _EXPECTED_SECURITY_HEADERS.items():
        assert headers.get(name) == expected
    assert headers.get("x-request-id")


async def test_lifespan_toggles_readiness_state() -> None:
    """Verify lifespan marks app.state.is_ready True on startup and False on shutdown."""
    app = create_app(Settings(_env_file=None, app_env="test"))
    assert app.state.is_ready is False

    async with app.router.lifespan_context(app):
        assert app.state.is_ready is True

    assert app.state.is_ready is False


async def test_production_disables_openapi_and_docs() -> None:
    """Verify /docs, /redoc, and /openapi.json return 404 in production by default."""
    prod_app = create_app(Settings(_env_file=None, app_env="production"))
    async with open_test_client(prod_app) as prod_client:
        for path in ("/docs", "/redoc", "/openapi.json"):
            resp = await prod_client.get(path)
            assert resp.status_code == 404
            _assert_security_headers(resp.headers)


async def test_404_standardized_error_envelope(client: httpx.AsyncClient) -> None:
    """Verify unknown endpoints return standardized ErrorResponse with matching request ID."""
    response = await client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    _assert_security_headers(response.headers)
    body = response.json()
    assert body["error"]["code"] == "NOT_FOUND"
    assert body["error"]["request_id"] == response.headers["x-request-id"]


async def test_405_preserves_allow_header(client: httpx.AsyncClient) -> None:
    """Verify Method Not Allowed returns standardized envelope and keeps Allow header."""
    response = await client.post("/api/v1/health")

    assert response.status_code == 405
    _assert_security_headers(response.headers)
    assert "GET" in response.headers.get("allow", "")
    assert response.json()["error"]["code"] == "METHOD_NOT_ALLOWED"


async def test_http_exception_sanitizes_internal_detail_and_preserves_headers() -> None:
    """Verify Starlette/FastAPI HTTPException hides internal detail and keeps headers."""
    app = create_app(Settings(_env_file=None, app_env="test"))

    @app.get("/_test/http-400")
    async def internal_bad_request() -> None:
        raise HTTPException(
            status_code=400,
            detail="SYNTHETIC_INTERNAL_SQL_SECRET_LEAK",
        )

    @app.get("/_test/http-429")
    async def rate_limited() -> None:
        raise HTTPException(
            status_code=429,
            detail="SYNTHETIC_REDIS_QUOTA_SECRET",
            headers={"Retry-After": "30"},
        )

    async with open_test_client(app) as test_client:
        resp_400 = await test_client.get("/_test/http-400")
        resp_429 = await test_client.get("/_test/http-429")

    assert resp_400.status_code == 400
    assert "SYNTHETIC_INTERNAL_SQL_SECRET_LEAK" not in resp_400.text
    assert resp_400.json()["error"]["message"] == "The request could not be processed."
    _assert_security_headers(resp_400.headers)

    assert resp_429.status_code == 429
    assert resp_429.headers.get("retry-after") == "30"
    assert "SYNTHETIC_REDIS_QUOTA_SECRET" not in resp_429.text
    assert resp_429.json()["error"]["code"] == "RATE_LIMITED"
    _assert_security_headers(resp_429.headers)


async def test_app_error_preserves_public_message_and_www_authenticate() -> None:
    """Verify approved AppError keeps public message and WWW-Authenticate header."""
    app = create_app(Settings(_env_file=None, app_env="test"))

    @app.get("/_test/auth-error")
    async def trigger_auth_error() -> None:
        raise AppError(
            status_code=401,
            code="UNAUTHORIZED",
            message="Invalid credentials provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    async with open_test_client(app) as test_client:
        response = await test_client.get("/_test/auth-error")

    assert response.status_code == 401
    assert response.headers.get("www-authenticate") == "Bearer"
    _assert_security_headers(response.headers)
    assert response.json()["error"]["code"] == "UNAUTHORIZED"
    assert response.json()["error"]["message"] == "Invalid credentials provided."


async def test_422_validation_error_sanitizes_input_and_custom_validator_messages() -> None:
    """Verify 422 errors never leak raw input or sensitive custom validator messages."""
    app = create_app(Settings(_env_file=None, app_env="test"))

    class SecretPayload(BaseModel):
        count: int
        api_secret: str

        @field_validator("api_secret")
        @classmethod
        def check_secret(cls, value: str) -> str:
            if "BAD" in value:
                raise ValueError(f"Secret value {value} is forbidden")
            return value

    @app.post("/_test/validate")
    async def validate_endpoint(
        payload: SecretPayload,
        page: int = Query(ge=1),
    ) -> dict[str, int]:
        return {"count": payload.count, "page": page}

    async with open_test_client(app) as test_client:
        response = await test_client.post(
            "/_test/validate?page=0",
            json={
                "count": "SENSITIVE_INPUT_VALUE_999",
                "api_secret": "BAD_SYNTHETIC_TOKEN_XYZ",
            },
        )

    assert response.status_code == 422
    _assert_security_headers(response.headers)
    raw_text = response.text
    assert "SENSITIVE_INPUT_VALUE_999" not in raw_text
    assert "BAD_SYNTHETIC_TOKEN_XYZ" not in raw_text
    body = response.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert body["error"]["request_id"] == response.headers["x-request-id"]
    assert any(issue["msg"] == "Invalid value." for issue in body["error"]["details"])


async def test_500_unhandled_error_sanitized_with_headers_and_cors() -> None:
    """Verify unhandled exceptions return sanitized 500 with headers, request_id, and CORS."""
    app = create_app(
        Settings(_env_file=None, app_env="test", cors_origins=["http://localhost:3000"])
    )

    @app.get("/_test/boom")
    async def boom() -> None:
        raise RuntimeError("postgresql://user:SUPER_SECRET_PASS@db/app")

    async with open_test_client(app, raise_app_exceptions=False) as test_client:
        allowed = await test_client.get(
            "/_test/boom",
            headers={"Origin": "http://localhost:3000", "X-Request-ID": "req-500-check"},
        )
        disallowed = await test_client.get(
            "/_test/boom",
            headers={"Origin": "https://untrusted.example", "X-Request-ID": "req-500-bad"},
        )

    assert allowed.status_code == 500
    assert allowed.headers.get("x-request-id") == "req-500-check"
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3000"
    _assert_security_headers(allowed.headers)
    assert "SUPER_SECRET_PASS" not in allowed.text
    assert "Traceback" not in allowed.text
    assert allowed.json() == {
        "error": {
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected internal error occurred.",
            "request_id": "req-500-check",
        }
    }

    assert disallowed.status_code == 500
    assert disallowed.headers.get("access-control-allow-origin") is None
    _assert_security_headers(disallowed.headers)


async def test_500_wildcard_cors_when_credentials_disabled() -> None:
    """Verify wildcard CORS works consistently on 500 responses when credentials are False."""
    app = create_app(
        Settings(
            _env_file=None,
            app_env="test",
            cors_origins=["*"],
            cors_allow_credentials=False,
        )
    )

    @app.get("/_test/boom-wildcard")
    async def boom_wildcard() -> None:
        raise RuntimeError("internal failure")

    async with open_test_client(app, raise_app_exceptions=False) as test_client:
        normal = await test_client.get(
            "/api/v1/health",
            headers={"Origin": "https://any.example"},
        )
        error_500 = await test_client.get(
            "/_test/boom-wildcard",
            headers={"Origin": "https://any.example"},
        )

    assert normal.status_code == 200
    assert normal.headers.get("access-control-allow-origin") == "*"

    assert error_500.status_code == 500
    assert error_500.headers.get("access-control-allow-origin") == "*"
    assert error_500.headers.get("access-control-allow-credentials") is None
    assert "X-Request-ID" in error_500.headers.get("access-control-expose-headers", "")
    _assert_security_headers(error_500.headers)


async def test_cors_allowed_disallowed_and_preflight(client: httpx.AsyncClient) -> None:
    """Verify CORS allows configured origins, excludes others, and exposes X-Request-ID."""
    allowed = await client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:3000"},
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert "X-Request-ID" in allowed.headers.get("access-control-expose-headers", "")

    disallowed = await client.get(
        "/api/v1/health",
        headers={"Origin": "https://untrusted.example"},
    )
    assert disallowed.status_code == 200
    assert disallowed.headers.get("access-control-allow-origin") is None

    preflight = await client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://127.0.0.1:3000",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "X-Request-ID",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://127.0.0.1:3000"
    _assert_security_headers(preflight.headers)


async def test_asgi_streaming_response_compatibility() -> None:
    """Verify pure ASGI middleware delivers StreamingResponse chunks without buffering."""
    app = create_app(Settings(_env_file=None, app_env="test"))

    @app.get("/_test/stream")
    async def stream_chunks() -> StreamingResponse:
        async def generator() -> AsyncIterator[bytes]:
            yield b"chunk-1\n"
            yield b"chunk-2\n"

        return StreamingResponse(generator(), media_type="text/event-stream")

    async with open_test_client(app) as test_client:
        async with test_client.stream("GET", "/_test/stream") as response:
            chunks = [chunk async for chunk in response.aiter_text()]

    assert response.status_code == 200
    _assert_security_headers(response.headers)
    assert "".join(chunks) == "chunk-1\nchunk-2\n"


def test_module_entrypoint_creates_fastapi_app() -> None:
    """Verify neonova_api.main:app remains importable for Uvicorn."""
    from neonova_api.main import app

    assert isinstance(app, FastAPI)
    assert app.title


def test_app_assert_no_starlette_testclient_import() -> None:
    """Guard against reintroducing Starlette TestClient in tests."""
    import sys

    assert "starlette.testclient" not in sys.modules
