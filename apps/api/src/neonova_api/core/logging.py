"""Structured logging configuration and recursive sensitive-data redaction."""

from __future__ import annotations

import logging
import re
import sys
from typing import Any

import structlog

_APP_HANDLER_ATTR = "_neonova_owned"
_SENSITIVE_EXACT_KEYS = frozenset(
    {
        "authorization",
        "proxy-authorization",
        "cookie",
        "set-cookie",
        "password",
        "passwd",
        "secret",
        "token",
        "access_token",
        "refresh_token",
        "api_key",
        "apikey",
        "x-api-key",
        "credentials",
        "database_url",
        "migration_database_url",
        "test_database_url",
        "db_url",
        "dsn",
        "connection_string",
        "sql_params",
        "message_content",
    }
)
_SENSITIVE_SUFFIXES = ("_password", "_secret", "_token", "_api_key", "_key", "_dsn")
_BEARER_PATTERN = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._~+/-]+=*")
_POSTGRES_CREDENTIAL_PATTERN = re.compile(
    r"(?i)\b(postgres(?:ql)?(?:\+[a-z0-9_.-]+)?://)([^\s/@]+(?::[^\s/@]*)?)@"
)


def _is_sensitive_key(key: str) -> bool:
    normalized = key.strip().lower()
    if normalized in _SENSITIVE_EXACT_KEYS:
        return True
    return normalized.endswith(_SENSITIVE_SUFFIXES)


def _scrub_string(text: str) -> str:
    cleaned = _BEARER_PATTERN.sub("Bearer [REDACTED]", text)
    return _POSTGRES_CREDENTIAL_PATTERN.sub(r"\1[REDACTED]@", cleaned)


def _redact_value(value: Any, *, key_hint: str | None = None) -> Any:
    if key_hint is not None and _is_sensitive_key(key_hint):
        return "[REDACTED]"

    if isinstance(value, dict):
        return {
            str(k): _redact_value(v, key_hint=str(k))
            for k, v in value.items()
        }
    if isinstance(value, list):
        return [_redact_value(item) for item in value]
    if isinstance(value, tuple):
        return tuple(_redact_value(item) for item in value)
    if isinstance(value, str):
        return _scrub_string(value)
    return value


def redact_sensitive_processor(
    _logger: Any,
    _method_name: str,
    event_dict: dict[str, Any],
) -> dict[str, Any]:
    """Recursively redact configured sensitive keys, bearer tokens, and DB credentials."""
    return {
        key: _redact_value(value, key_hint=key)
        for key, value in event_dict.items()
    }


class UvicornExceptionFilter(logging.Filter):
    """Prevent raw ASGI exception details from reaching server logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if record.exc_info or record.exc_text or record.stack_info:
            exception_type = (
                record.exc_info[0].__name__
                if record.exc_info and record.exc_info[0]
                else "UnknownException"
            )
            record.msg = "Server exception: %s (details suppressed)"
            record.args = (exception_type,)
            record.exc_info = None
            record.exc_text = None
            record.stack_info = None
        return True


def configure_logging(log_level: str, app_env: str) -> None:
    """Idempotently configure structlog while preserving external/Pytest log handlers."""
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)

    shared_processors: list[structlog.types.Processor] = [
        structlog.contextvars.merge_contextvars,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso", utc=True),
        redact_sensitive_processor,
    ]

    renderer: structlog.types.Processor = (
        structlog.dev.ConsoleRenderer(colors=False)
        if app_env == "development"
        else structlog.processors.JSONRenderer()
    )

    structlog.configure(
        processors=[
            *shared_processors,
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )

    formatter = structlog.stdlib.ProcessorFormatter(
        foreign_pre_chain=shared_processors,
        processors=[
            structlog.stdlib.ProcessorFormatter.remove_processors_meta,
            renderer,
        ],
    )

    root_logger = logging.getLogger()
    owned_handlers = [h for h in root_logger.handlers if getattr(h, _APP_HANDLER_ATTR, False)]

    if owned_handlers:
        primary = owned_handlers[0]
        primary.setFormatter(formatter)
        for duplicate in owned_handlers[1:]:
            root_logger.removeHandler(duplicate)
    else:
        handler = logging.StreamHandler(sys.stdout)
        setattr(handler, _APP_HANDLER_ATTR, True)
        handler.setFormatter(formatter)
        root_logger.addHandler(handler)

    root_logger.setLevel(numeric_level)
    root_logger.disabled = False

    # Re-enable application loggers in case an external tool (such as logging.config.fileConfig
    # with disable_existing_loggers=True) disabled previously registered stdlib loggers.
    for logger_name, logger_obj in list(logging.Logger.manager.loggerDict.items()):
        if isinstance(logger_obj, logging.Logger) and (
            logger_name == "neonova_api" or logger_name.startswith("neonova_api.")
        ):
            logger_obj.disabled = False

    # Suppress Uvicorn's raw access logger so query strings and duplicate access lines
    # are not emitted alongside RequestContextMiddleware's sanitized structured logs.
    uvicorn_access = logging.getLogger("uvicorn.access")
    uvicorn_access.disabled = True
    uvicorn_access.propagate = False

    # Sanitize server exception records before any handler receives them.
    for logger_name in ("uvicorn", "uvicorn.error", "uvicorn.asgi"):
        server_logger = logging.getLogger(logger_name)
        server_logger.disabled = False
        server_logger.propagate = True
        if not any(
            isinstance(item, UvicornExceptionFilter)
            for item in server_logger.filters
        ):
            server_logger.addFilter(UvicornExceptionFilter())

    # Prevent routine HTTP and SQL client logs from exposing credentials or SQL parameters.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.pool").setLevel(logging.WARNING)


def get_logger(name: str) -> structlog.stdlib.BoundLogger:
    """Return a bound structured logger."""
    return structlog.get_logger(name)
