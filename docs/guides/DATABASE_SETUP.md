# Database Setup & Operations Guide (Phase 2.5)

This guide documents the operational configuration, Neon development database setup, TLS verification, Alembic migration workflow, and readiness validation for **NEO NOVA 2.0**'s PostgreSQL 16 database layer.

For entity definitions, column constraints, monetary precision rules, and the ER diagram, see [Database Schema](../architecture/DATABASE_SCHEMA.md).

## 1. Environment Separation Policy

NEO NOVA 2.0 strictly isolates database targets by purpose:

| Environment | Target Database | Purpose | Scope Boundary |
| :--- | :--- | :--- | :--- |
| **Development (`APP_ENV=development`)** | Provisioned **development-only** Neon PostgreSQL | Local / GitHub Codespaces API verification & migrations | **Not** production hosting; contains zero production data |
| **Testing (`APP_ENV=test`)** | Ephemeral `postgres:16` service container (CI) or isolated local `*_test` DB | Automated Pytest unit & destructive integration tests (`DB_INTEGRATION_TESTS=true`) | Guardrails in `tests/integration/conftest.py` reject remote hosts and non-`*_test` DB names |
| **Staging / Production (`APP_ENV=staging\|production`)** | Future Phase 6 dedicated managed PostgreSQL (`pgvector` enabled in Phase 4+) | Future production deployment | Not provisioned yet; requires separate project/branch, credentials, and `verify-full`/`verify-ca` TLS |

## 2. Pooled Runtime vs. Direct Migration Connections

FastAPI runtime queries and Alembic DDL migrations intentionally use **separate connection URLs**:

```text
  FastAPI Runtime (AsyncEngine) ──► DATABASE_URL (Pooled, e.g. Neon "-pooler.")
                                     └─ Auto-detects "-pooler." -> prepare_threshold=None
                                     └─ Session factory: expire_on_commit=False, pool_pre_ping=True

  Alembic DDL CLI / Migrations  ──► MIGRATION_DATABASE_URL (Direct, Unpooled)
                                     └─ PoolClass: NullPool
                                     └─ Enforced by Settings.resolve_migration_url()
```

### Why Two Connections Are Required
1. **Transaction Pooler Compatibility:** Managed connection poolers (such as Neon's PgBouncer `-pooler.` endpoint) multiplex client transactions across backend PostgreSQL connections, which conflicts with session-level prepared statements and advisory/migration locking.
2. **Automatic Pooler Adaptation:** `Settings.is_pooled_connection` detects `"-pooler."` in `DATABASE_URL` (unless overridden via `DB_USE_POOLER`), causing `build_connect_args()` (`apps/api/src/neonova_api/db/session.py`) to set `prepare_threshold=None` for `psycopg` v3.
3. **Direct DDL Enforcement:** `Settings.resolve_migration_url()` refuses to run Alembic over a pooled `DATABASE_URL` or fall back silently in `staging`/`production`—requiring an explicit unpooled `MIGRATION_DATABASE_URL`.

## 3. Validated Development Environment Configuration

Configure application settings in your persistent GitHub Codespaces environment or untracked `.env` file (remember `<repo-root>/.env` overrides `apps/api/.env`, and OS environment variables take highest precedence). **Never commit `.env` files, real connection strings, passwords, or endpoint hostnames.**

| Variable | Validated Development Value / Placeholder | Application Default | Purpose & Operational Notes |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | `development` | `development` | Enables dev CORS defaults, `/docs`, console structlog renderer, and non-strict optional DB fallback unless `DB_REQUIRED=true`. |
| `DATABASE_URL` | `postgresql+psycopg://app_user:CHANGE_ME@ep-example-pooler.region.aws.neon.tech/neondb?sslmode=verify-full` | `None` | Async runtime connection URL (normalized safely from `postgres://`, `postgresql://`, or `postgresql+psycopg://`). Uses Neon `-pooler.` host. |
| `MIGRATION_DATABASE_URL` | `postgresql+psycopg://migrator:CHANGE_ME@ep-example.region.aws.neon.tech/neondb?sslmode=verify-full` | `None` | Direct unpooled PostgreSQL connection for Alembic DDL operations (`upgrade`, `downgrade`, `check`). |
| `DB_SSL_MODE` | `verify-full` | `None` *(in dev)*; `verify-full` *(in staging/prod)* | Enforces full TLS certificate chain + hostname verification in `psycopg`. Staging/production reject insecure modes (`disable`, `allow`, `prefer`). |
| `PGSSLROOTCERT` | `/etc/ssl/certs/ca-certificates.crt` | *(Unset; OS/driver default)* | Standard `libpq`/`psycopg` CA bundle path. **Must be exported as an OS/Codespaces environment variable** or passed explicitly; `pydantic-settings` does not export `.env` keys to `psycopg`. |
| `DB_READY_TIMEOUT_SECONDS` | `15.0` | `2.0` | Bounds `SELECT 1` probe duration in `/api/v1/ready` (`0 < value <= 15.0`). Set to `15.0` in Codespaces to absorb serverless Neon compute cold-start latency; keep `2.0` default for always-warm servers. |
| `DB_REQUIRED` | `true` | `None` *(resolves to `True` when `DATABASE_URL` is set)* | Requires `/api/v1/ready` to report `"database": "ok"` (`503` if unavailable). In `staging`/`production`, `requires_database` is always `True` regardless of `DB_REQUIRED`. |

### Exporting `PGSSLROOTCERT` Correctly in Codespaces

Because `Settings` uses `extra="ignore"` and does not inject arbitrary `.env` keys into `os.environ`, `psycopg` will **not** see `PGSSLROOTCERT` if it is only placed inside `apps/api/.env` or `<repo-root>/.env`. Export it in your persistent Codespaces environment or shell session:

```bash
export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt
```

Verify the file exists and has no whitespace before starting the backend:

```bash
test -f "$PGSSLROOTCERT" && printf 'Verified CA bundle: [%s]\n' "$PGSSLROOTCERT"
```

## 4. Validated Neon Setup & Alembic Migration Workflow

Phase 2.5 has been validated in GitHub Codespaces against a development-only Neon PostgreSQL database using the following reproducible steps (executed from `apps/api`):

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"

# 1. Install locked Python dependencies
env -u VIRTUAL_ENV uv sync --locked

# 2. Apply migrations using direct MIGRATION_DATABASE_URL + verify-full TLS
env -u VIRTUAL_ENV uv run --locked alembic upgrade head

# 3. Confirm current revision (validated: 20261228_0001)
env -u VIRTUAL_ENV uv run --locked alembic current

# 4. Confirm zero schema drift between ORM models and PostgreSQL schema
env -u VIRTUAL_ENV uv run --locked alembic check
```

### Validated Outcomes (Revision `20261228_0001`)
- `alembic upgrade head` migrated all seven core and usage ledger tables (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), indexes, `CHECK` constraints, and the `trg_users_clear_usage_conversation` trigger cleanly to **`20261228_0001`**.
- `alembic check` passed with zero detected schema drift against `Base.metadata`.

## 5. Readiness Verification

Start a fresh backend instance (ensuring no stale process holds port `8000` and updated env vars are loaded into `lifespan`):

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"
env -u VIRTUAL_ENV uv run --locked uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify both probes in another terminal:

```bash
# Liveness (DB-independent)
curl -i http://127.0.0.1:8000/api/v1/health

# Readiness (configuration + lifespan + bounded SELECT 1)
curl -i http://127.0.0.1:8000/api/v1/ready
```

Validated fresh backend `/api/v1/ready` response (`HTTP 200 OK`):

```json
{
  "status": "ready",
  "service": "neonova-api",
  "version": "2.0.0-dev",
  "checks": {
    "configuration": "ok",
    "lifecycle": "ok",
    "database": "ok"
  }
}
```

> **Important Probe Limitation:** `/api/v1/ready` executes a bounded `SELECT 1` connectivity check (`check_database_readiness`). It proves network, TLS, authentication, and query execution are healthy—it does **not** verify whether Alembic migrations are at `head`. Always run `uv run --locked alembic check` after schema changes or deployments.

## 6. Automated CI & Integration Testing

- **GitHub Actions CI (`.github/workflows/ci.yml`):** Provisions an ephemeral `postgres:16` service container (`POSTGRES_DB: neonova_test`), installs `apps/api/uv.lock` with `uv sync --locked`, runs `uv run ruff check .`, and runs `uv run pytest -v` with `DB_INTEGRATION_TESTS=true` and `TEST_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:5432/neonova_test`.
- **Integration Safety Guardrails:** Destructive round-trip tests (`upgrade head` -> `downgrade base` -> `upgrade head` -> `check`, concurrency, constraint, and cascade tests) only execute against disposable `test` or `*_test` databases on local/container hosts (`localhost`, `127.0.0.1`, `::1`, `postgres`, `db`), injecting an async `Connection` into `alembic/env.py` so Pytest's event loop and logging handlers remain intact.
