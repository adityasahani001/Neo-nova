"""Centralized environment-based configuration for NEO NOVA 2.0 API."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_API_DIR = Path(__file__).resolve().parents[3]
_REPO_ROOT = Path(__file__).resolve().parents[5]
_API_ENV = _API_DIR / ".env"
_ROOT_ENV = _REPO_ROOT / ".env"

_DEV_DEFAULT_ORIGINS = ["http://127.0.0.1:3000", "http://localhost:3000"]

AppEnv = Literal["development", "test", "staging", "production"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]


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
        return self

    @property
    def show_docs(self) -> bool:
        """Return whether OpenAPI/Swagger/ReDoc endpoints should be exposed."""
        if self.docs_enabled is not None:
            return self.docs_enabled
        return self.app_env != "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
