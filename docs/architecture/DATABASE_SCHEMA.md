# Database Schema — NEO NOVA 2.0

**Engine:** PostgreSQL 16+ (via async SQLAlchemy 2.x + `psycopg` v3 + Alembic)
**Environment Separation:** Separate runtime (`DATABASE_URL`), migration (`MIGRATION_DATABASE_URL`, direct/unpooled), and disposable integration test (`TEST_DATABASE_URL`) connections. In CI, integration tests execute against an ephemeral `postgres:16` service container (`pgvector` remains disabled until Phase 4).

## 1. Entity Relationship Diagram (Phase 2.5 Implemented Entities)

```mermaid
erDiagram
    USERS ||--|| USER_PREFERENCES : "configures"
    USERS ||--o{ CONVERSATIONS : "owns"
    CONVERSATIONS ||--o{ MESSAGES : "composite_owner_fk"
    USERS |o--o{ USAGE_EVENTS : "attributed_to"
    CONVERSATIONS |o--o{ USAGE_EVENTS : "composite_owner_fk"
    MODEL_PRICING |o--o{ USAGE_EVENTS : "prices_restrict"
    USERS |o--o{ BUDGETS : "scoped_to"

    USERS {
        uuid id PK
        varchar email UK
        varchar display_name
        varchar password_hash
        varchar role
        varchar account_status
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }
    USER_PREFERENCES {
        uuid user_id PK,FK
        varchar theme
        varchar default_model
        jsonb ui_settings
        timestamptz created_at
        timestamptz updated_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        varchar title
        boolean is_archived
        timestamptz deleted_at
        timestamptz last_activity_at
        timestamptz created_at
        timestamptz updated_at
    }
    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        integer sequence_number
        varchar role
        text content
        varchar status
        varchar model_id
        jsonb message_metadata
        timestamptz created_at
    }
    MODEL_PRICING {
        uuid id PK
        varchar provider
        varchar model_or_service
        varchar billing_unit
        numeric input_unit_price
        numeric output_unit_price
        numeric cached_input_unit_price
        numeric flat_unit_price
        varchar currency
        timestamptz effective_from
        timestamptz effective_to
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
        uuid user_id FK
        uuid conversation_id FK
        uuid pricing_id FK
        varchar environment
        varchar module
        varchar api_service
        varchar provider
        varchar model_or_service
        varchar status
        integer input_tokens
        integer output_tokens
        integer cached_tokens
        integer reasoning_tokens
        numeric billable_units
        integer latency_ms
        integer ttft_ms
        numeric estimated_cost
        numeric reconciled_cost
        varchar currency
        jsonb event_metadata
        timestamptz occurred_at
    }
    BUDGETS {
        uuid id PK
        varchar scope
        uuid user_id FK
        varchar period
        numeric limit_amount
        integer warning_threshold_pct
        varchar currency
        boolean is_enabled
        timestamptz created_at
        timestamptz updated_at
    }
```

## 2. Implemented Entities (Phase 2.5)

All tables use deterministic constraint names (`NAMING_CONVENTION` in `neonova_api.db.base`), timezone-aware UTC timestamps (`TIMESTAMPTZ`), and explicit `updated_at` updates on ORM mutations.

### `users`
- **Columns:** `id` (`UUID` PK), `email` (`VARCHAR(320)` `NOT NULL`, normalized lowercase), `display_name` (`VARCHAR(120)` `NOT NULL`), `password_hash` (`VARCHAR(255)` `NULL` — populated in Phase 2.6), `role` (`VARCHAR(24)` `NOT NULL` default `'member'`, `CHECK IN ('member','admin')`), `account_status` (`VARCHAR(24)` `NOT NULL` default `'pending_verification'`, `CHECK IN ('pending_verification','active','suspended','disabled')`), `email_verified_at` (`TIMESTAMPTZ` `NULL`), `created_at`, `updated_at`.
- **Indexes & Constraints:** Unique functional index `uq_users_email_lower` on `lower(email)`.
- **Retention & Deletion:** Cascades deletion to `user_preferences`, `conversations`, `messages`, and `budgets`. Sets `usage_events.user_id` to `NULL` so anonymized billing history stays intact (see Privacy Notes below).

### `user_preferences`
- **Columns:** `user_id` (`UUID` PK, FK -> `users.id` `ON DELETE CASCADE`), `theme` (`VARCHAR(16)` `NOT NULL` default `'dark'`, `CHECK IN ('dark','light','system')`), `default_model` (`VARCHAR(100)` `NULL`), `ui_settings` (`JSONB` `NOT NULL` default `'{}'`), `created_at`, `updated_at`.

### `conversations`
- **Columns:** `id` (`UUID` PK), `user_id` (`UUID` `NOT NULL` FK -> `users.id` `ON DELETE CASCADE`), `title` (`VARCHAR(200)` `NOT NULL` default `'New Chat'`), `is_archived` (`BOOLEAN` `NOT NULL` default `FALSE`), `deleted_at` (`TIMESTAMPTZ` `NULL`), `last_activity_at` (`TIMESTAMPTZ` `NOT NULL` default `now()`), `created_at`, `updated_at`.
- **Constraints & Indexes:**
  - `UNIQUE (id, user_id)` (`uq_conversations_id_user`) for composite parent-child ownership integrity in `messages` and `usage_events`.
  - Partial index `ix_conversations_user_activity` on `(user_id, last_activity_at DESC) WHERE deleted_at IS NULL`.

### `messages`
- **Columns:** `id` (`UUID` PK), `conversation_id` (`UUID` `NOT NULL`), `user_id` (`UUID` `NOT NULL`), `sequence_number` (`INTEGER` `NOT NULL` `CHECK >= 1`), `role` (`VARCHAR(20)` `NOT NULL` `CHECK IN ('user','assistant','system','tool')`), `content` (`TEXT` `NOT NULL`), `status` (`VARCHAR(24)` `NOT NULL` default `'completed'` `CHECK IN ('pending','streaming','completed','failed','cancelled')`), `model_id` (`VARCHAR(120)` `NULL`), `message_metadata` (`JSONB` `NOT NULL` default `'{}'`), `created_at` (`TIMESTAMPTZ` `NOT NULL`).
- **Constraints & Indexes:**
  - Composite FK `(conversation_id, user_id)` -> `conversations(id, user_id)` `ON DELETE CASCADE`.
  - `UNIQUE (conversation_id, sequence_number)` (`uq_messages_conv_seq`) + `ix_messages_user_created`.
- **Concurrency-Safe Sequence Allocation Strategy (Future Writers):** Future Phase 2.6/3 message persistence MUST allocate `sequence_number` inside a transaction under row lock (`SELECT id FROM conversations WHERE id = :id FOR UPDATE`) or via an atomic parent sequence counter (`RETURNING`), never via unprotected `SELECT MAX(sequence_number) + 1`.

### `model_pricing`
- **Columns:** `id` (`UUID` PK), `provider`, `model_or_service`, `billing_unit` (`CHECK IN ('per_1m_tokens','per_1k_tokens','per_request','per_unit')`), nullable rates `input_unit_price`, `output_unit_price`, `cached_input_unit_price`, `flat_unit_price` (`NUMERIC(14, 8)` `NULL` — inapplicable/unknown rates remain `NULL`, never silently `0`), `currency` (`VARCHAR(3)` default `'USD'`), `effective_from`, `effective_to` (`CHECK (effective_to IS NULL OR effective_to > effective_from)`), `pricing_source`, `pricing_version`, `created_at`.
- **Historical Integrity:**
  - Referenced pricing records are protected by `ON DELETE RESTRICT` from `usage_events.pricing_id`.
  - Partial unique index `uq_model_pricing_active_window` enforces at most one open-ended rate (`effective_to IS NULL`) per `(provider, model_or_service, billing_unit, currency)`.
  - Transactional helper `create_pricing_version` acquires a deterministic PostgreSQL transaction-scoped advisory lock (`pg_advisory_xact_lock`) before locking matching rows (`FOR UPDATE`), preventing concurrent overlap races even when inserting the first version from an empty table, closing prior active windows (`effective_to = new.effective_from`), and rejecting overlapping `[effective_from, effective_to)` windows without requiring `btree_gist`.
  - Point-in-time selection (`select_pricing_version`) queries `effective_from <= :at AND (effective_to IS NULL OR effective_to > :at) ORDER BY effective_from DESC LIMIT 1`.

### `usage_events`
- **Columns:** `id` (`UUID` PK), `idempotency_key` (`VARCHAR(128)` `UNIQUE`), `request_id` (`VARCHAR(64)`), `operation_id` (`UUID` — groups logical operation across attempts), `attempt_number` (`INTEGER` >= 1), `is_fallback` (`BOOLEAN`), nullable `user_id` (`FK -> users.id ON DELETE SET NULL`), nullable `conversation_id`, nullable `pricing_id` (`FK -> model_pricing.id ON DELETE RESTRICT`), `environment`, `module`, `api_service` (`llm_generation | embeddings | web_search | reranking | agent_tool_execution`), `provider`, `model_or_service`, `status` (`succeeded | failed | rate_limited | timeout | cancelled`), nullable metrics (`input_tokens`, `output_tokens`, `cached_tokens`, `reasoning_tokens`, `billable_units` `NUMERIC(14,4)`, `latency_ms`, `ttft_ms`), nullable `estimated_cost` (`NUMERIC(14, 8)` `NULL` — never defaults to `0`), nullable `reconciled_cost` (`NUMERIC(14, 8)` `NULL`), `currency` (`VARCHAR(3)`), `event_metadata` (`JSONB`), `occurred_at`.
- **Monetary Precision & Rounding Policy:** All costs use `Decimal` and PostgreSQL `NUMERIC(14, 8)` quantized with `ROUND_HALF_UP` to `0.00000001`. Both ORM `@validates` and PostgreSQL `CHECK` constraints (`>= 0 AND <> 'NaN'::numeric AND <> 'Infinity'::numeric`) reject negative, non-finite (`NaN`/`Infinity`), and floating-point values even on direct SQL writes bypassing Python.
- **Logical vs. Attempt Counting & Token Subsets:** Logical user requests count `COUNT(DISTINCT operation_id)` whereas provider invocations count rows (`attempt_number`). Whether `cached_tokens` / `reasoning_tokens` are subsets of `input_tokens` / `output_tokens` varies by provider; Phase 3 adapters must record provider-native breakdowns without double counting.
- **Ownership & Privacy Boundaries:** Composite FK `(conversation_id, user_id)` -> `conversations(id, user_id) ON DELETE SET NULL (conversation_id)` prevents cross-user conversation attribution, `ck_usage_events_conv_requires_user` (`conversation_id IS NULL OR user_id IS NOT NULL`) forbids referencing a conversation without an owning `user_id`, and `trg_users_clear_usage_conversation` (`BEFORE DELETE ON users`) clears `conversation_id` cleanly prior to `user_id` nullification (`ON DELETE SET NULL`). Note: `ON DELETE SET NULL` drops relational user links, which is **not** full anonymization if identifying text were placed inside `event_metadata`; raw user prompts/responses and secrets must never be stored in `event_metadata`.

### `budgets`
- **Scope (Phase 2.5):** Implements `user` and `platform` budgets only (`CHECK ((scope = 'user' AND user_id IS NOT NULL) OR (scope = 'platform' AND user_id IS NULL))`), `period IN ('daily', 'monthly')` (measured in **UTC** calendar boundaries), `limit_amount` (`NUMERIC(14, 4)` `> 0`), `warning_threshold_pct` (`1..100`), `currency`, and `is_enabled`.
- **Duplicate Active Protection:** Partial unique indexes `uq_budgets_active_user` and `uq_budgets_active_platform` prevent duplicate active budgets for the same scope/period/currency. Provider/agent budgets and live enforcement are deferred to Phase 5.

## 3. Future-Phase Entities (Documented Only, Not Migrated Yet)

| Phase | Entities | Key Purpose |
| :--- | :--- | :--- |
| **Phase 2.6 (Auth & Sessions)** | `refresh_tokens`, `auth_action_tokens` | Hashed rotating refresh tokens with family reuse detection, email verification, and password recovery tokens. |
| **Phase 4 (`NOVA Knowledge`)** | `knowledge_collections`, `documents`, `document_chunks` | User-owned KB collections, R2 object keys, text chunks, `TSVECTOR` FTS, and `pgvector` embeddings. |
| **Phase 5 (`Agents`, `Memory`, `MCP`)** | `agent_sessions`, `agent_execution_logs`, `memory_records`, `tool_execution_logs`, `feedback_records` | LangGraph checkpoints, persistent semantic memory, MCP tool audit trails, and evaluation feedback. |

## 4. User Data Isolation
Future authenticated endpoints will filter explicitly by `current_user.id`, return `404` for unauthorized resource IDs, and restrict platform-wide `usage_events` / `budgets` views strictly to `role = 'admin'`. Composite FKs on `messages` and `usage_events` prevent cross-tenant parent-child drift at the PostgreSQL layer.
