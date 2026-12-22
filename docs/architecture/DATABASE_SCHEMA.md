# Database Schema â€” NEO NOVA 2.0

**Engine:** PostgreSQL 16+ (via async SQLAlchemy 2.x + `psycopg` v3 + Alembic)
**Environment Separation:** Separate `DATABASE_URL` per environment (development-only Neon PostgreSQL preferred while local Docker/WSL 2 are unavailable, subject to verification & owner approval; isolated ephemeral Postgres in CI tests; dedicated production instance).

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| USER_PREFERENCES : "has"
    USERS ||--o{ REFRESH_TOKENS : "sessions"
    USERS ||--o{ AUTH_ACTION_TOKENS : "verification_reset"
    USERS ||--o{ CONVERSATIONS : "owns"
    CONVERSATIONS ||--o{ MESSAGES : "composite_owner_fk"

    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        boolean is_active
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }
    USER_PREFERENCES {
        uuid user_id PK,FK
        varchar theme
        varchar default_model
        jsonb ui_settings
        timestamptz updated_at
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        uuid token_family_id
        varchar token_hash UK
        uuid replaced_by_id FK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
    AUTH_ACTION_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar purpose
        varchar token_hash UK
        timestamptz expires_at
        timestamptz used_at
        timestamptz created_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        varchar title
        boolean is_archived
        timestamptz deleted_at
        timestamptz created_at
        timestamptz updated_at
    }
    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        varchar role
        text content
        jsonb message_metadata
        timestamptz created_at
    }
```

## 2. Phase 2 Entities (Implemented in Phase 2.5)

### `users`
- **Columns:** `id` (`UUID` PK), `email` (`VARCHAR(255)` `NOT NULL`), `full_name` (`VARCHAR(120)` `NOT NULL`), `password_hash` (`VARCHAR(255)` `NOT NULL`), `is_active` (`BOOLEAN` `NOT NULL` default `TRUE`), `email_verified_at` (`TIMESTAMPTZ` `NULL`), `created_at` (`TIMESTAMPTZ` `NOT NULL` `now()`), `updated_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).
- **Indexes & Constraints:** Unique functional index `uq_users_email_lower` on `LOWER(email)`.
- **Deletion/Retention:** Deleting a user cascades to owned preferences, tokens, conversations, and messages.

### `user_preferences`
- **Columns:** `user_id` (`UUID` PK, FK -> `users.id` `ON DELETE CASCADE`), `theme` (`VARCHAR(16)` `NOT NULL` default `'dark'`, `CHECK (theme IN ('dark','light','system'))`), `default_model` (`VARCHAR(100)` `NULL`), `ui_settings` (`JSONB` `NOT NULL` default `'{}'`), `updated_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).

### `refresh_tokens`
- **Purpose:** Hashed rotating refresh tokens with **reuse detection**.
- **Columns:** `id` (`UUID` PK), `user_id` (`UUID` `NOT NULL` FK -> `users.id` `ON DELETE CASCADE`), `token_family_id` (`UUID` `NOT NULL`), `token_hash` (`VARCHAR(64)` `NOT NULL` `UNIQUE`), `replaced_by_id` (`UUID` `NULL` FK -> `refresh_tokens.id`), `expires_at` (`TIMESTAMPTZ` `NOT NULL`), `revoked_at` (`TIMESTAMPTZ` `NULL`), `created_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).
- **Indexes:** `ix_refresh_tokens_user_family` on `(user_id, token_family_id)`.
- **Retention:** Periodically purge expired rows (`expires_at < now()`).

### `auth_action_tokens`
- **Purpose:** Hashed one-time tokens for email verification and password recovery before public signup is enabled.
- **Columns:** `id` (`UUID` PK), `user_id` (`UUID` `NOT NULL` FK -> `users.id` `ON DELETE CASCADE`), `purpose` (`VARCHAR(32)` `NOT NULL`, `CHECK (purpose IN ('email_verify','password_reset'))`), `token_hash` (`VARCHAR(64)` `NOT NULL` `UNIQUE`), `expires_at` (`TIMESTAMPTZ` `NOT NULL`), `used_at` (`TIMESTAMPTZ` `NULL`), `created_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).
- **Indexes:** `ix_auth_action_tokens_user_purpose` on `(user_id, purpose)`.

### `conversations`
- **Columns:** `id` (`UUID` PK), `user_id` (`UUID` `NOT NULL` FK -> `users.id` `ON DELETE CASCADE`), `title` (`VARCHAR(200)` `NOT NULL` default `'New Conversation'`), `is_archived` (`BOOLEAN` `NOT NULL` default `FALSE`), `deleted_at` (`TIMESTAMPTZ` `NULL`), `created_at` (`TIMESTAMPTZ` `NOT NULL` `now()`), `updated_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).
- **Constraints & Indexes:**
  - `UNIQUE (id, user_id)` (`uq_conversations_id_user`) to enforce strict parent-child ownership integrity in `messages`.
  - Partial index `ix_conversations_user_updated` on `(user_id, updated_at DESC) WHERE deleted_at IS NULL`.
- **Deletion:** API `DELETE` sets `deleted_at`; user purge hard-deletes via cascade.

### `messages`
- **Columns:** `id` (`UUID` PK), `conversation_id` (`UUID` `NOT NULL`), `user_id` (`UUID` `NOT NULL`), `role` (`VARCHAR(20)` `NOT NULL`, `CHECK (role IN ('user','assistant','system','tool'))`), `content` (`TEXT` `NOT NULL`), `message_metadata` (`JSONB` `NOT NULL` default `'{}'`), `created_at` (`TIMESTAMPTZ` `NOT NULL` `now()`).
- **SQLAlchemy Naming Rule:** Attribute and column are named `message_metadata`â€”explicitly avoiding SQLAlchemy's reserved `Base.metadata` attribute name.
- **Ownership Consistency Constraint:** Composite foreign key `FOREIGN KEY (conversation_id, user_id) REFERENCES conversations (id, user_id) ON DELETE CASCADE` guarantees at the database level that a message's `user_id` can **never** differ from its parent conversation's `user_id`.
- **Indexes:** `ix_messages_conv_created` on `(conversation_id, created_at ASC)`.

## 3. Future-Phase Entities (Designed, Not Migrated in Phase 2)

| Phase | Entities | Key Purpose |
| :--- | :--- | :--- |
| **Phase 4 (`NOVA Knowledge`)** | `knowledge_collections`, `documents`, `document_chunks` | User-owned KB collections, R2 object keys, text chunks, `TSVECTOR` FTS, and `pgvector` embeddings (`HNSW` index). |
| **Phase 5 (`Agents`, `Memory`, `Analytics`)** | `agent_sessions`, `agent_execution_logs`, `memory_records`, `tool_execution_logs`, `usage_logs`, `feedback_records` | LangGraph state checkpoints, cross-thread semantic memory, MCP tool audit trails, token/cost telemetry, and user feedback/eval records. |

## 4. User Data Isolation
All queries filter explicitly by `current_user.id`, missing or cross-user IDs return `404`, and the composite FK on `messages` prevents cross-tenant parent-child drift. Denormalized `user_id` columns keep future PostgreSQL Row-Level Security (`RLS`) trivial to enable.
