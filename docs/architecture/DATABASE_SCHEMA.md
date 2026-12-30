# Database Architecture & Schema — NEO NOVA 2.0

This document details **NEO NOVA 2.0**'s implemented PostgreSQL 16 database architecture, asynchronous SQLAlchemy/Psycopg layer, Neon development setup, migration lifecycle, integrity constraints, and monetary usage ledger.

For step-by-step Neon setup, `PGSSLROOTCERT` export commands, and migration troubleshooting, see the [Database Setup & Operations Guide](../guides/DATABASE_SETUP.md).

---

## 1. PostgreSQL Architecture & Design Rationale

- **PostgreSQL 16+:** Chosen for ACID compliance, `UUID` generation (`gen_random_uuid()`), `JSONB` extensible metadata, composite foreign keys (`ON DELETE SET NULL (column)` in PG 15+), partial/functional indexes, transactional advisory locks, and seamless future expansion to `pgvector` and `tsvector` hybrid RAG in Phase 4.
- **Asynchronous SQLAlchemy 2.x + `psycopg` v3:** Using `sqlalchemy[asyncio]` with `psycopg[binary]` keeps database queries non-blocking inside FastAPI's asyncio event loop—essential for future concurrent SSE streaming and LangGraph orchestration.
- **Modular Monolith Data Access (`apps/api/src/neonova_api/db/`):**
  - `base.py`: Shared `DeclarativeBase` (`AsyncAttrs`), deterministic `NAMING_CONVENTION` (`pk_`, `fk_`, `uq_`, `ck_`, `ix_`), and `TimestampMixin` (`created_at`, explicit Python `onupdate=utcnow` for `updated_at`).
  - `session.py`: `create_db_engine()`, `create_session_factory()`, `build_connect_args()`, and bounded `check_database_readiness()`.
  - `dependencies.py`: Request-scoped `get_db()` generator yielding an `AsyncSession` and issuing `await session.rollback()` cleanly if a route raises.
  - `monetary.py`: Exact `Decimal` validation and `ROUND_HALF_UP` quantization (`COST_QUANTUM = 0.00000001`, `LIMIT_QUANTUM = 0.0001`), explicitly rejecting `float`, `bool`, `NaN`, `Infinity`, and invalid signs.
  - `pricing.py`: Transactional versioned pricing helpers (`create_pricing_version`, `select_pricing_version`) serialized with `pg_advisory_xact_lock`.

## 2. Engine, Session, TLS & Readiness Architecture

### Async Engine & `AsyncSession` Lifecycle
- **Engine Initialization:** Created during FastAPI `lifespan` startup in `main.py` when `DATABASE_URL` is set (`pool_pre_ping=True`, `hide_parameters=True`, `pool_size=5`, `max_overflow=5`, `pool_timeout=10.0`, `pool_recycle=1800`, `connect_timeout=10`, `statement_timeout=10000ms`), and explicitly disposed via `await engine.dispose()` during shutdown.
- **Session Management & Transaction Boundaries:** `create_session_factory()` configures `expire_on_commit=False`, `autoflush=False`, and `autocommit=False`. Note that while `commit()` preserves loaded attributes in memory (`expire_on_commit=False`), `rollback()` always expires ORM attributes, and server-side cascades (`ON DELETE SET NULL`) require `populate_existing=True` or `await session.refresh(...)` if reading already-loaded objects afterward.

### Pooled Runtime vs. Direct Migration Connections & TLS Verification
- **Neon Development Provisioning:** Neon PostgreSQL is provisioned **strictly for development** (`APP_ENV=development`) in GitHub Codespaces—never as production infrastructure.
- **Pooled Runtime (`DATABASE_URL`):** Any hostname containing `"-pooler."` (such as Neon's pooler endpoint) triggers `Settings.is_pooled_connection == True`, configuring `connect_args["prepare_threshold"] = None` in `build_connect_args()` so `psycopg` avoids prepared statement collisions behind PgBouncer transaction pooling.
- **Direct Migrations (`MIGRATION_DATABASE_URL`):** Alembic runs over an unpooled `NullPool` engine (`alembic/env.py`) using `Settings.resolve_migration_url()`, preventing pooled connections from interfering with DDL locks or transactions.
- **TLS Certificate Verification:** `DB_SSL_MODE=verify-full` enforces full CA trust and hostname verification. Because `psycopg` / `libpq` reads `PGSSLROOTCERT` directly from the **OS process environment** (and `Settings` does not export `.env` keys into `os.environ`), `PGSSLROOTCERT` must be exported in the Codespaces/shell environment (e.g., `export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt`) or supplied explicitly via connection parameters.

### Readiness Checks & Validated Development Configuration
- **`/api/v1/ready` Policy:**
  - `development` / `test` without `DATABASE_URL`: returns `200 ready` with `"database": "not_configured"` unless `DB_REQUIRED=true`.
  - `staging` / `production`: `requires_database` is **always** `True` (even if `DB_REQUIRED=false`), enforcing `503 not_ready` when unconfigured/unreachable and requiring `verify-full` or `verify-ca`.
  - **Timeout Behavior:** Application default is `DB_READY_TIMEOUT_SECONDS=2.0`. In the validated Neon development environment, **`DB_READY_TIMEOUT_SECONDS=15.0`** provides cold-start wake-up headroom for suspended serverless Neon computes. Note that `SELECT 1` verifies live connectivity only—not Alembic schema state.

| Variable | Validated Development Value | App Default |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | `development` |
| `DATABASE_URL` | Safe pooled URL placeholder (`postgresql+psycopg://app_user:CHANGE_ME@ep-example-pooler.region.aws.neon.tech/neondb?sslmode=verify-full`) | `None` |
| `MIGRATION_DATABASE_URL` | Safe direct URL placeholder (`postgresql+psycopg://migrator:CHANGE_ME@ep-example.region.aws.neon.tech/neondb?sslmode=verify-full`) | `None` |
| `DB_SSL_MODE` | `verify-full` | `None` *(dev)* / `verify-full` *(staging/prod)* |
| `PGSSLROOTCERT` | `/etc/ssl/certs/ca-certificates.crt` *(exported env var)* | Unset *(OS/driver default)* |
| `DB_READY_TIMEOUT_SECONDS` | `15.0` | `2.0` |
| `DB_REQUIRED` | `true` | `None` *(true when `DATABASE_URL` is set)* |

### Validated Phase 2.5 Baseline
- **Migration Revision:** `20261228_0001` (`20261228_0001_initial_database_foundation.py`) applied cleanly to Neon dev PostgreSQL.
- **Schema Parity:** `uv run --locked alembic check` confirmed zero drift between ORM models and PostgreSQL schema.
- **Live Readiness:** Fresh FastAPI `/api/v1/ready` returned `HTTP 200` with `{"status": "ready", "service": "neonova-api", "version": "2.0.0-dev", "checks": {"configuration": "ok", "lifecycle": "ok", "database": "ok"}}`.

### Environment Separation Summary
- **Development (`APP_ENV=development`):** Dedicated development-only Neon PostgreSQL database for Codespaces validation.
- **Testing (`APP_ENV=test`):** Ephemeral `postgres:16` service container in GitHub Actions CI or local disposable `*_test` database (`pgvector` disabled until Phase 4).
- **Staging / Production (`APP_ENV=staging|production`):** Future Phase 6 dedicated managed PostgreSQL instance with separate credentials and strict TLS (`verify-full`/`verify-ca`).

---

## 3. Entity Relationship Diagram (Implemented Entities)

Derived directly from `apps/api/src/neonova_api/models/` and revision `20261228_0001`:

```mermaid
erDiagram
    USERS ||--o| USER_PREFERENCES : "user_id PK/FK (CASCADE)"
    USERS ||--o{ CONVERSATIONS : "user_id FK (CASCADE)"
    CONVERSATIONS ||--o{ MESSAGES : "composite (conversation_id, user_id) (CASCADE)"
    USERS |o--o{ USAGE_EVENTS : "user_id FK (SET NULL)"
    CONVERSATIONS |o--o{ USAGE_EVENTS : "composite (conversation_id, user_id) (SET NULL conversation_id)"
    MODEL_PRICING |o--o{ USAGE_EVENTS : "pricing_id FK (RESTRICT)"
    USERS |o--o{ BUDGETS : "user_id FK nullable (CASCADE)"

    USERS {
        uuid id PK
        varchar email "lower(email) unique"
        varchar display_name
        varchar password_hash "nullable until P2.6"
        varchar role "member | admin"
        varchar account_status
        timestamptz email_verified_at "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    USER_PREFERENCES {
        uuid user_id PK,FK
        varchar theme "dark | light | system"
        varchar default_model "nullable"
        jsonb ui_settings
        timestamptz created_at
        timestamptz updated_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid user_id FK "uq_conversations_id_user(id, user_id)"
        varchar title
        boolean is_archived
        timestamptz deleted_at "nullable"
        timestamptz last_activity_at
        timestamptz created_at
        timestamptz updated_at
    }
    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        integer sequence_number "unique(conversation_id, sequence_number)"
        varchar role "user | assistant | system | tool"
        text content
        varchar status
        varchar model_id "nullable"
        jsonb message_metadata
        timestamptz created_at
    }
    MODEL_PRICING {
        uuid id PK
        varchar provider
        varchar model_or_service
        varchar billing_unit
        numeric input_unit_price "NUMERIC(14,8) NULL"
        numeric output_unit_price "NUMERIC(14,8) NULL"
        numeric cached_input_unit_price "NUMERIC(14,8) NULL"
        numeric flat_unit_price "NUMERIC(14,8) NULL"
        varchar currency "ISO3"
        timestamptz effective_from
        timestamptz effective_to "nullable"
        varchar pricing_source
        varchar pricing_version
        timestamptz created_at
    }
    USAGE_EVENTS {
        uuid id PK
        varchar idempotency_key UK
        varchar request_id
        uuid operation_id
        integer attempt_number
        boolean is_fallback
        uuid user_id FK "nullable"
        uuid conversation_id FK "nullable"
        uuid pricing_id FK "nullable"
        varchar environment
        varchar module
        varchar api_service
        varchar provider
        varchar model_or_service
        varchar status
        integer input_tokens "nullable"
        integer output_tokens "nullable"
        integer cached_tokens "nullable"
        integer reasoning_tokens "nullable"
        numeric billable_units "NUMERIC(14,4) NULL"
        integer latency_ms "nullable"
        integer ttft_ms "nullable"
        numeric estimated_cost "NUMERIC(14,8) NULL"
        numeric reconciled_cost "NUMERIC(14,8) NULL"
        varchar currency "ISO3"
        jsonb event_metadata
        timestamptz occurred_at
    }
    BUDGETS {
        uuid id PK
        varchar scope "user | platform"
        uuid user_id FK "nullable"
        varchar period "daily | monthly"
        numeric limit_amount "NUMERIC(14,4) > 0"
        integer warning_threshold_pct "1..100"
        varchar currency "ISO3"
        boolean is_enabled
        timestamptz created_at
        timestamptz updated_at
    }
```

## 4. Implemented Entities, Ownership & Monetary Semantics

### Core Identity & Conversation Entities
- **`users`:** Stores `UUID` PK, unique lowercase email (`uq_users_email_lower` on `lower(email)`), `display_name`, nullable `password_hash` (populated in Phase 2.6), `role` (`member`, `admin`), `account_status` (`pending_verification`, `active`, `suspended`, `disabled`), `email_verified_at`, and UTC timestamps.
- **`user_preferences`:** 1:1 with `users` (`ON DELETE CASCADE`), storing `theme` (`dark`, `light`, `system`), optional `default_model`, and `ui_settings` (`JSONB`).
- **`conversations`:** User-owned threads (`ON DELETE CASCADE`) with soft-delete support (`deleted_at`), `is_archived`, `last_activity_at`, partial activity index `ix_conversations_user_activity` (`WHERE deleted_at IS NULL`), and `UNIQUE (id, user_id)` (`uq_conversations_id_user`) to enforce cross-table ownership integrity.
- **`messages`:** Ordered thread entries using `UNIQUE (conversation_id, sequence_number)` (`uq_messages_conv_seq`) and composite FK `(conversation_id, user_id) -> conversations(id, user_id) ON DELETE CASCADE`, making cross-user message injection impossible at the database layer.
  - *Future Sequence Allocation Strategy:* Phase 2.6+/3 writers must allocate `sequence_number` inside a transaction under row lock (`SELECT id FROM conversations WHERE id = :id FOR UPDATE`) or atomic counter update—never unprotected `MAX(sequence_number) + 1`.

### Usage, Pricing & Budget Entities
- **`model_pricing`:** Immutable versioned rate cards (`NUMERIC(14, 8)`, nullable unit prices so inapplicable/unknown components never default silently to `0`). `uq_model_pricing_active_window` permits at most one active open-ended (`effective_to IS NULL`) record per `(provider, model_or_service, billing_unit, currency)`. `create_pricing_version` uses `pg_advisory_xact_lock` + `FOR UPDATE` to prevent overlapping `[effective_from, effective_to)` windows even under empty-table concurrency, and `usage_events.pricing_id` enforces `ON DELETE RESTRICT`.
- **`usage_events`:** Attempt-level telemetry and cost ledger:
  - **Idempotency & Request Distinction:** `idempotency_key` (`UNIQUE`) prevents retry duplicates; `operation_id` + `attempt_number` (`UNIQUE`) distinguishes logical user operations (`COUNT(DISTINCT operation_id)`) from provider invocation attempts.
  - **Nullable Cost & Metric Semantics:** `estimated_cost`, `reconciled_cost`, `billable_units`, and token/latency fields are **nullable** (`NULL` = unknown/unavailable, distinct from confirmed `Decimal("0")`). Both Python `@validates` and SQL `CHECK` constraints (`>= 0 AND <> 'NaN'::numeric AND <> 'Infinity'::numeric`) reject negative, `NaN`, and `Infinity` writes—even via raw SQL.
  - **Ownership & Retention Trigger:** Composite FK `fk_usage_events_conversation_owner` enforces `(conversation_id, user_id) -> conversations(id, user_id) ON DELETE SET NULL (conversation_id)`, `ck_usage_events_conv_requires_user` (`conversation_id IS NULL OR user_id IS NOT NULL`) blocks unowned conversation links, and PostgreSQL trigger `trg_users_clear_usage_conversation` (`BEFORE DELETE ON users`) nulls `conversation_id` before `users.id` `ON DELETE SET NULL` runs so ledger rows stay preserved without violating `conv_requires_user`. *Note: clearing FKs is not full PII anonymization if identifying data were placed in `event_metadata`; prompts and secrets must never be stored in `event_metadata`.*
- **`budgets`:** Implements `user` and `platform` UTC period (`daily`, `monthly`) budget definitions (`limit_amount` `NUMERIC(14, 4) > 0`, `warning_threshold_pct` `1..100`) with partial unique indexes (`uq_budgets_active_user`, `uq_budgets_active_platform`). Budget enforcement arrives in Phase 5.

## 5. Planned Future Entities (Not Migrated Yet)

| Phase | Planned Entities | Purpose |
| :--- | :--- | :--- |
| **Phase 2.6** | `refresh_tokens`, `auth_action_tokens` | Hashed rotating refresh tokens with reuse-family detection, email verification, and password reset tokens |
| **Phase 4** | `knowledge_collections`, `documents`, `document_chunks` | User-owned KB collections, object storage keys, `tsvector` FTS, and `pgvector` embeddings |
| **Phase 5** | `agent_sessions`, `agent_execution_logs`, `memory_records`, `tool_execution_logs`, `feedback_records` | LangGraph checkpoints, persistent semantic memory, MCP tool audit trails, and evaluations |
