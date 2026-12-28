"""Tests for centralized Pydantic Settings, path resolution, and validation."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from pydantic import ValidationError

from neonova_api.core import config as config_module
from neonova_api.core.config import Settings


def test_settings_defaults() -> None:
    """Verify default configuration values in development mode."""
    settings = Settings(_env_file=None)

    assert settings.app_name == "NEO NOVA API"
    assert settings.app_env == "development"
    assert settings.api_host == "127.0.0.1"
    assert settings.api_port == 8000
    assert settings.log_level == "INFO"
    assert settings.cors_origins == ["http://127.0.0.1:3000", "http://localhost:3000"]
    assert settings.show_docs is True


def test_deterministic_env_paths_independent_of_cwd() -> None:
    """Verify _API_ENV and _ROOT_ENV resolve to expected repository locations."""
    assert config_module._API_ENV.name == ".env"
    assert config_module._API_ENV.parent.name == "api"
    assert config_module._ROOT_ENV.name == ".env"
    assert (config_module._ROOT_ENV.parent / "apps" / "api").is_dir()


def test_env_precedence_os_over_root_over_api(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify OS env > repo root .env > apps/api/.env precedence regardless of cwd."""
    api_env = tmp_path / "api.env"
    root_env = tmp_path / "root.env"
    other_cwd = tmp_path / "unrelated_cwd"
    other_cwd.mkdir()

    api_env.write_text(
        "APP_NAME=FromApiEnv\nLOG_LEVEL=WARNING\nAPI_PORT=8100\n",
        encoding="utf-8",
    )
    root_env.write_text(
        "APP_NAME=FromRootEnv\nLOG_LEVEL=ERROR\n",
        encoding="utf-8",
    )

    monkeypatch.chdir(other_cwd)
    monkeypatch.setenv("LOG_LEVEL", "debug")

    settings = Settings(_env_file=(str(api_env), str(root_env)))

    assert settings.api_port == 8100
    assert settings.app_name == "FromRootEnv"
    assert settings.log_level == "DEBUG"


def test_cors_origins_parsing_variants() -> None:
    """Verify comma-separated, JSON array, and empty CORS_ORIGINS inputs."""
    comma = Settings(_env_file=None, cors_origins="https://a.example , https://b.example")
    json_list = Settings(_env_file=None, cors_origins='["https://c.example"]')
    empty = Settings(_env_file=None, cors_origins="")

    assert comma.cors_origins == ["https://a.example", "https://b.example"]
    assert json_list.cors_origins == ["https://c.example"]
    assert empty.cors_origins == []


def test_production_defaults_disable_docs_and_cors() -> None:
    """Verify production disables Swagger/ReDoc/OpenAPI and defaults CORS to empty."""
    prod = Settings(_env_file=None, app_env="production")
    prod_with_docs = Settings(_env_file=None, app_env="production", docs_enabled=True)

    assert prod.show_docs is False
    assert prod.cors_origins == []
    assert prod_with_docs.show_docs is True


def test_invalid_configuration_rejected() -> None:
    """Verify invalid app_env, port, log_level, and wildcard CORS with credentials fail."""
    with pytest.raises(ValidationError):
        Settings(_env_file=None, app_env="invalid")

    with pytest.raises(ValidationError):
        Settings(_env_file=None, log_level="TRACE")

    with pytest.raises(ValidationError):
        Settings(_env_file=None, api_port=70000)

    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_origins=["*"], cors_allow_credentials=True)

    # Wildcard is permitted only when credentials are explicitly disabled.
    no_creds = Settings(_env_file=None, cors_origins=["*"], cors_allow_credentials=False)
    assert no_creds.cors_origins == ["*"]
    assert os.environ.get("NEO_NOVA_NONEXISTENT") is None


def test_postgres_url_normalization_preserves_encoded_credentials() -> None:
    """Verify postgres:// and postgresql:// normalize without altering encoded secrets."""
    raw = "postgres://app_user:p%40ss%2Fword%251@db.example:5432/neonova_dev?sslmode=require"
    settings = Settings(_env_file=None, database_url=raw)

    assert settings.database_url == (
        "postgresql+psycopg://app_user:p%40ss%2Fword%251@db.example:5432/neonova_dev"
        "?sslmode=require"
    )

    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="sqlite+aiosqlite:///./local.db")

    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="postgresql+psycopg://user:pass@localhost")


def test_protected_environments_require_verified_tls_and_direct_migrations() -> None:
    """Verify staging/production reject weak sslmode and require explicit migration URL."""
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="production",
            database_url="postgresql+psycopg://u:p@db.example:5432/neonova?sslmode=disable",
        )

    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="staging",
            database_url="postgresql+psycopg://u:p@db.example:5432/neonova?sslmode=require",
            db_ssl_mode="verify-full",
        )

    prod = Settings(
        _env_file=None,
        app_env="production",
        database_url="postgresql+psycopg://u:p@ep-1-pooler.db.example:5432/neonova",
    )
    assert prod.effective_ssl_mode == "verify-full"
    assert prod.is_pooled_connection is True
    assert prod.requires_database is True

    # Pooled app URL without MIGRATION_DATABASE_URL must fail migration resolution.
    with pytest.raises(ValueError, match="MIGRATION_DATABASE_URL"):
        prod.resolve_migration_url()

    # Even if DB_REQUIRED=false, protected environments always require database readiness.
    prod_flag_override = Settings(_env_file=None, app_env="production", db_required=False)
    assert prod_flag_override.requires_database is True
