"""Global exception hierarchy and sanitized JSON error handlers."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from neonova_api.core.logging import get_logger
from neonova_api.core.middleware import (
    REQUEST_ID_HEADER,
    apply_response_headers,
    resolve_or_generate_request_id,
)
from neonova_api.schemas.errors import ErrorDetail, ErrorResponse, ValidationIssue

_logger = get_logger(__name__)

_HTTP_STATUS_CODES: dict[int, tuple[str, str]] = {
    status.HTTP_400_BAD_REQUEST: ("BAD_REQUEST", "The request could not be processed."),
    status.HTTP_401_UNAUTHORIZED: ("UNAUTHORIZED", "Authentication is required."),
    status.HTTP_403_FORBIDDEN: ("FORBIDDEN", "You do not have permission to access this resource."),
    status.HTTP_404_NOT_FOUND: ("NOT_FOUND", "The requested resource was not found."),
    status.HTTP_405_METHOD_NOT_ALLOWED: ("METHOD_NOT_ALLOWED", "Method not allowed."),
    status.HTTP_408_REQUEST_TIMEOUT: ("REQUEST_TIMEOUT", "The request timed out."),
    status.HTTP_409_CONFLICT: (
        "CONFLICT",
        "The request conflicts with the current resource state.",
    ),
    status.HTTP_413_CONTENT_TOO_LARGE: ("PAYLOAD_TOO_LARGE", "The request payload is too large."),
    status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: (
        "UNSUPPORTED_MEDIA_TYPE",
        "Unsupported media type.",
    ),
    status.HTTP_422_UNPROCESSABLE_CONTENT: ("VALIDATION_ERROR", "Request validation failed."),
    status.HTTP_429_TOO_MANY_REQUESTS: (
        "RATE_LIMITED",
        "Too many requests. Please try again later.",
    ),
    status.HTTP_500_INTERNAL_SERVER_ERROR: (
        "INTERNAL_SERVER_ERROR",
        "An unexpected internal error occurred.",
    ),
    status.HTTP_502_BAD_GATEWAY: ("BAD_GATEWAY", "Upstream service unavailable."),
    status.HTTP_503_SERVICE_UNAVAILABLE: (
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable.",
    ),
}


class AppError(Exception):
    """Base domain/application exception mapped to an approved public ErrorResponse."""

    def __init__(
        self,
        *,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        code: str = "APPLICATION_ERROR",
        message: str = "The request could not be completed.",
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.headers = headers


def _get_request_id(request: Request) -> str:
    state_request_id = getattr(request.state, "request_id", None)
    if isinstance(state_request_id, str) and state_request_id:
        return state_request_id
    return resolve_or_generate_request_id(request.headers.get(REQUEST_ID_HEADER))


def _build_error_payload(
    *,
    code: str,
    message: str,
    request_id: str,
    details: list[ValidationIssue] | None = None,
) -> dict[str, Any]:
    envelope = ErrorResponse(
        error=ErrorDetail(
            code=code,
            message=message,
            request_id=request_id,
            details=details,
        )
    )
    return envelope.model_dump(exclude_none=True)


def _sanitize_validation_message(err_type: str, raw_msg: str) -> str:
    """Prevent custom Pydantic validator messages from leaking sensitive input values."""
    if err_type in ("value_error", "assertion_error") or raw_msg.startswith(
        ("Value error,", "Assertion failed,")
    ):
        return "Invalid value."
    return raw_msg


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    """Handle explicit AppError instances with approved public-facing messages."""
    request_id = _get_request_id(request)
    return JSONResponse(
        status_code=exc.status_code,
        content=_build_error_payload(
            code=exc.code,
            message=exc.message,
            request_id=request_id,
        ),
        headers=exc.headers,
    )


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Normalize HTTP exceptions using public-safe messages while preserving HTTP headers."""
    request_id = _get_request_id(request)
    default_code, default_message = _HTTP_STATUS_CODES.get(
        exc.status_code,
        ("HTTP_ERROR", "An HTTP error occurred."),
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=_build_error_payload(
            code=default_code,
            message=default_message,
            request_id=request_id,
        ),
        headers=exc.headers,
    )


async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    """Return sanitized 422 validation errors without exposing raw input or validator data."""
    request_id = _get_request_id(request)
    issues = []
    for err in exc.errors():
        err_type = str(err.get("type", "value_error"))
        raw_msg = str(err.get("msg", "Invalid value."))
        issues.append(
            ValidationIssue(
                loc=".".join(str(part) for part in err.get("loc", ())),
                msg=_sanitize_validation_message(err_type, raw_msg),
                type=err_type,
            )
        )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content=_build_error_payload(
            code="VALIDATION_ERROR",
            message="Request validation failed.",
            request_id=request_id,
            details=issues,
        ),
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected server errors safely without leaking tracebacks or secrets."""
    request_id = _get_request_id(request)
    _logger.error(
        "unhandled_exception",
        request_id=request_id,
        exception_type=type(exc).__name__,
        method=request.method,
        path=request.url.path,
    )
    response = JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=_build_error_payload(
            code="INTERNAL_SERVER_ERROR",
            message="An unexpected internal error occurred.",
            request_id=request_id,
        ),
    )
    apply_response_headers(response.headers, request_id, request.url.path)

    # ServerErrorMiddleware runs outside CORSMiddleware; mirror CORS policy on 500 responses.
    origin = request.headers.get("origin")
    settings = getattr(request.app.state, "settings", None)
    if origin and settings is not None:
        if "*" in settings.cors_origins and not settings.cors_allow_credentials:
            response.headers.setdefault("Access-Control-Allow-Origin", "*")
            response.headers.setdefault("Access-Control-Expose-Headers", REQUEST_ID_HEADER)
        elif origin in settings.cors_origins:
            response.headers.setdefault("Access-Control-Allow-Origin", origin)
            if settings.cors_allow_credentials:
                response.headers.setdefault("Access-Control-Allow-Credentials", "true")
            response.headers.setdefault("Access-Control-Expose-Headers", REQUEST_ID_HEADER)
            response.headers.setdefault("Vary", "Origin")

    return response


def register_exception_handlers(app: FastAPI) -> None:
    """Register centralized exception handlers on the FastAPI application."""
    app.add_exception_handler(AppError, app_error_handler)  # type: ignore[arg-type]
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)  # type: ignore[arg-type]
    app.add_exception_handler(RequestValidationError, validation_exception_handler)  # type: ignore[arg-type]
    app.add_exception_handler(Exception, unhandled_exception_handler)
