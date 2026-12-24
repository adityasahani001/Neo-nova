"""Pure ASGI request context, security headers, and timing middleware."""

from __future__ import annotations

import re
import time
import uuid

import structlog
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from neonova_api.core.logging import get_logger

REQUEST_ID_HEADER = "X-Request-ID"
REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,64}$")

_SECURITY_HEADERS: tuple[tuple[str, str], ...] = (
    ("X-Content-Type-Options", "nosniff"),
    ("X-Frame-Options", "DENY"),
    ("Referrer-Policy", "strict-origin-when-cross-origin"),
    ("Permissions-Policy", "camera=(), microphone=(), geolocation=()"),
)

_logger = get_logger(__name__)


def resolve_or_generate_request_id(raw_value: str | None) -> str:
    """Return a validated external request ID or generate a fresh UUID hex."""
    if raw_value is not None:
        candidate = raw_value.strip()
        if REQUEST_ID_PATTERN.fullmatch(candidate):
            return candidate
    return uuid.uuid4().hex


def apply_response_headers(headers: MutableHeaders, request_id: str, path: str) -> None:
    """Attach correlation and baseline security headers while preserving existing ones."""
    headers[REQUEST_ID_HEADER] = request_id
    for header_name, header_value in _SECURITY_HEADERS:
        headers.setdefault(header_name, header_value)
    if path.startswith("/api/"):
        headers.setdefault("Cache-Control", "no-store")


def _extract_request_id_header(scope: Scope) -> str | None:
    for header_name, header_value in scope.get("headers", []):
        if header_name.lower() == b"x-request-id":
            try:
                return header_value.decode("latin-1")
            except UnicodeDecodeError:
                return None
    return None


class RequestContextMiddleware:
    """Pure ASGI middleware for request ID correlation, timing, and security headers."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = resolve_or_generate_request_id(_extract_request_id_header(scope))
        scope.setdefault("state", {})["request_id"] = request_id

        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(request_id=request_id)

        path = scope.get("path", "")
        method = scope.get("method", "")
        start_ns = time.perf_counter_ns()
        status_code = 500
        errored = False

        async def send_wrapper(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message["status"])
                headers = MutableHeaders(scope=message)
                apply_response_headers(headers, request_id, path)
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception:
            errored = True
            raise
        finally:
            duration_ms = round((time.perf_counter_ns() - start_ns) / 1_000_000, 3)
            if not errored:
                _logger.info(
                    "http_request_completed",
                    method=method,
                    path=path,
                    status_code=status_code,
                    duration_ms=duration_ms,
                )
            else:
                _logger.warning(
                    "http_request_errored",
                    method=method,
                    path=path,
                    status_code=status_code,
                    duration_ms=duration_ms,
                )
            structlog.contextvars.clear_contextvars()
