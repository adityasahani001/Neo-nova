"""Centralized environment-based configuration for NEO NOVA 2.0 API."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any, Literal
from urllib.parse import parse_qs, urlsplit

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_API_DIR = Path(__file__).resolve().parents[3]
_REPO_ROOT = Path(__file__).resolve().parents[5]
_API_ENV = _API_DIR / ".env"
_ROOT_ENV = _REPO_ROOT / ".env"

_DEV_DEFAULT_ORIGINS = ["http://127.0.0.1:3000", "http://localhost:3000"]
_PROTECTED_ENVS = frozenset({"staging", "production"})
_INSECURE_SSL_MODES = frozenset({"disable", "allow", "prefer"})

AppEnv = Literal["development", "test", "staging", "production"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
SslMode = Literal["disable", "allow", "prefer", "require", "verify-ca", "verify-full"]


def normalize_postgres_url(raw_url: str) -> str:
    """Normalize standard PostgreSQL URL schemes to postgresql+psycopg:// verbatim.

    Preserves encoded passwords, usernames, query parameters, and hostnames without
    re-encoding components.
    """
    stripped = raw_url.strip()
    if not stripped:
        raise ValueError("Database URL cannot be empty.")

    lowered = stripped.lower()
    if lowered.startswith("postgres://"):
        normalized = "postgresql+psycopg://" + stripped[len("postgres://") :]
    elif lowered.startswith("postgresql://"):
        normalized = "postgresql+psycopg://" + stripped[len("postgresql://") :]
    elif lowered.startswith("postgresql+psycopg://"):
        normalized = "postgresql+psycopg://" + stripped[len("postgresql+psycopg://") :]
    else:
        raise ValueError(
            "Database URL must use a PostgreSQL scheme (postgresql+psycopg://, "
            "postgresql://, or postgres://)."
        )

    parsed = urlsplit(normalized)
    if not parsed.hostname:
        raise ValueError("Database URL must include a valid hostname.")
    if not parsed.path or parsed.path == "/":
        raise ValueError("Database URL must include a database name.")
    return normalized


class Settings(BaseSettings):
    """Application settings loaded from OS environment and deterministic .env paths.

    Precedence (highest to lowest):
    1. OS / process environment variables
    2. Repository root `.env` (`<repo-root>/.env`)
    3. Backend `.env` (`apps/api/.env`)
    4. Field defaults
    """

    app_name: str = "NEO NOVA API"
    app_env: AppEnv = "development"
    api_host: str = "127.0.0.1"
    api_port: int = Field(default=8000, ge=1, le=65535)
    log_level: LogLevel = "INFO"

    cors_origins: Annotated[list[str], NoDecode] = Field(default_factory=list)
    cors_allow_credentials: bool = True
    docs_enabled: bool | None = None

    database_url: str | None = None
    migration_database_url: str | None = None
    test_database_url: str | None = None
    db_required: bool | None = None
    db_use_pooler: bool | None = None
    db_ssl_mode: SslMode | None = None
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_max_overflow: int = Field(default=5, ge=0, le=50)
    db_pool_timeout_seconds: float = Field(default=10.0, gt=0, le=120.0)
    db_pool_recycle_seconds: int = Field(default=1800, ge=60, le=86400)
    db_connect_timeout_seconds: int = Field(default=10, ge=1, le=60)
    db_statement_timeout_ms: int = Field(default=10000, ge=500, le=120000)
    db_ready_timeout_seconds: float = Field(default=2.0, gt=0, le=15.0)
    db_integration_tests: bool = False

    model_config = SettingsConfigDict(
        env_file=(str(_API_ENV), str(_ROOT_ENV)),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("app_env", mode="before")
    @classmethod
    def _normalize_app_env(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("log_level", mode="before")
    @classmethod
    def _normalize_log_level(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("db_ssl_mode", mode="before")
    @classmethod
    def _normalize_ssl_mode(cls, value: Any) -> Any:
        if value is None:
            return None
        if isinstance(value, str):
            cleaned = value.strip().lower()
            return cleaned or None
        return value

    @field_validator("database_url", "migration_database_url", "test_database_url", mode="before")
    @classmethod
    def _validate_optional_database_url(cls, value: Any) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Database URL must be a string.")
        if not value.strip():
            return None
        return normalize_postgres_url(value)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: Any) -> list[str]:
        if value is None:
            return []
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON value must be a list of origin strings.")
                return [str(item).strip() for item in parsed if str(item).strip()]
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        raise ValueError("CORS_ORIGINS must be a comma-separated string or JSON string list.")

    @staticmethod
    def _validate_protected_tls(url: str, label: str, configured_ssl_mode: SslMode | None) -> None:
        parsed = urlsplit(url)
        query_ssl = parse_qs(parsed.query, keep_blank_values=True).get("sslmode")
        if query_ssl:
            mode = query_ssl[-1].strip().lower()
            if mode in _INSECURE_SSL_MODES or (mode and mode not in ("verify-full", "verify-ca")):
                raise ValueError(
                    f"{label} sslmode query parameter must enforce certificate verification "
                    "(verify-full or verify-ca) in staging/production."
                )
        if configured_ssl_mode is not None and configured_ssl_mode not in (
            "verify-full",
            "verify-ca",
        ):
            raise ValueError(
                "DB_SSL_MODE must be verify-full or verify-ca in staging/production."
            )

    @model_validator(mode="after")
    def _apply_env_defaults_and_security_guards(self) -> Settings:
        if "cors_origins" not in self.model_fields_set and self.app_env in (
            "development",
            "test",
        ):
            self.cors_origins = list(_DEV_DEFAULT_ORIGINS)

        if self.cors_allow_credentials and "*" in self.cors_origins:
            raise ValueError(
                "Wildcard CORS origin '*' is not permitted when credentials are enabled."
            )

        if self.app_env in _PROTECTED_ENVS:
            if self.database_url is not None:
                self._validate_protected_tls(self.database_url, "DATABASE_URL", self.db_ssl_mode)
            if self.migration_database_url is not None:
                self._validate_protected_tls(
                    self.migration_database_url,
                    "MIGRATION_DATABASE_URL",
                    self.db_ssl_mode,
                )

        return self

    @property
    def show_docs(self) -> bool:
        """Return whether OpenAPI/Swagger/ReDoc endpoints should be exposed."""
        if self.docs_enabled is not None:
            return self.docs_enabled
        return self.app_env != "production"

    @property
    def requires_database(self) -> bool:
        """Return whether database readiness is mandatory in this environment.

        Staging and production always require a working database regardless of DB_REQUIRED.
        """
        if self.app_env in _PROTECTED_ENVS:
            return True
        if self.db_required is not None:
            return self.db_required
        return self.database_url is not None

    @property
    def effective_ssl_mode(self) -> SslMode | None:
        """Return TLS sslmode applied when creating runtime/migration database connections."""
        if self.db_ssl_mode is not None:
            return self.db_ssl_mode
        if self.app_env in _PROTECTED_ENVS:
            return "verify-full"
        return None

    @property
    def is_pooled_connection(self) -> bool:
        """Return whether runtime connections target a connection pooler."""
        if self.db_use_pooler is not None:
            return self.db_use_pooler
        if self.database_url is None:
            return False
        host = (urlsplit(self.database_url).hostname or "").lower()
        return "-pooler." in host

    def resolve_migration_url(self) -> str:
        """Return explicit migration URL without silent pooled fallback in protected envs."""
        if self.app_env in _PROTECTED_ENVS:
            if not self.migration_database_url:
                raise ValueError(
                    "MIGRATION_DATABASE_URL is required in staging and production environments."
                )
            return self.migration_database_url

        if self.migration_database_url:
            return self.migration_database_url

        if self.database_url:
            if self.is_pooled_connection:
                raise ValueError(
                    "MIGRATION_DATABASE_URL must be configured separately when DATABASE_URL "
                    "targets a pooled endpoint."
                )
            return self.database_url

        raise ValueError("MIGRATION_DATABASE_URL or direct DATABASE_URL must be configured.")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
