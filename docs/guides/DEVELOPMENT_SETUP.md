# Developer Setup & Troubleshooting Guide

This guide covers setting up the **NEO NOVA 2.0** monorepo locally or inside **GitHub Codespaces**, installing locked dependencies, running backend and frontend services, executing tests, and resolving common environment errors.

For database-specific Neon provisioning, TLS certificate setup, and Alembic migrations, see the [Database Setup & Operations Guide](./DATABASE_SETUP.md).

## 1. Prerequisites & Standardized Runtimes

NEO NOVA 2.0 standardizes runtimes across GitHub Codespaces (`.devcontainer/devcontainer.json`) and GitHub Actions (`.github/workflows/ci.yml`):

| Component | Required Version | Enforcement / Source |
| :--- | :--- | :--- |
| **Python** | `3.12` (`>=3.12,<3.13`) | `apps/api/pyproject.toml`, `.devcontainer/devcontainer.json` |
| **Python Package Manager** | `uv` | `apps/api/uv.lock` |
| **Node.js** | `22` LTS (`>=22.0.0 <23.0.0`) | `.nvmrc`, `apps/web/package.json` |
| **Node Package Manager** | `npm` | `apps/web/package-lock.json` |
| **Database (Dev / CI)** | PostgreSQL `16` | Neon (dev), `postgres:16` service container (CI) |

> **Windows Authoring vs. Linux Runtime:** On workstations where Windows Application Control blocks unsigned Python/Node executables or WSL 2 / Docker is unavailable, author source code and run static `git` / `ruff` checks locally, then perform dependency syncing, database migrations, Pytest, Next.js builds, and runtime checks inside **GitHub Codespaces** (`Ubuntu 24.04`).

## 2. Locating Your Repository Checkout

Do not assume a fixed filesystem path across different Codespaces, clones, or worktrees. Locate the repository root dynamically:

```bash
# Linux / GitHub Codespaces / Git Bash
REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"
pwd
```

From `$REPO_ROOT`, application directories are always:
- **Backend API:** `$REPO_ROOT/apps/api` (`pyproject.toml`, `uv.lock`, `alembic.ini`)
- **Frontend Web:** `$REPO_ROOT/apps/web` (`package.json`, `package-lock.json`, `next.config.ts`)

Verify your active Git branch before editing:

```bash
git branch --show-current
git status --short
```

## 3. GitHub Codespaces Environment

The `.devcontainer/devcontainer.json` configuration provisions an `Ubuntu 24.04` container with `Python 3.12`, `Node.js 22`, `uv`, `git`, and the VS Code extensions for Python, Ruff, ESLint, Prettier, and Tailwind CSS:

- **Automatic bootstrap (`postCreateCommand`):** Runs `uv sync --locked` in `apps/api` and `npm ci` in `apps/web`.
- **Forwarded ports:** Port `3000` (Next.js Frontend) and port `8000` (FastAPI Backend). Keep both ports **private** during development.
- **Cost & allowance hygiene:** GitHub Codespaces is strictly for development and testing (not production hosting). Stop or delete idle Codespaces to preserve core-hour and storage allowances.

## 4. Environment Configuration

NEO NOVA 2.0 loads configuration with strict isolation between backend and frontend:

### Backend (`apps/api`)
`pydantic-settings` in `apps/api/src/neonova_api/core/config.py` resolves `.env` files deterministically regardless of working directory, with the following precedence (highest to lowest):
1. Process / OS environment variables (including Codespaces secrets)
2. Repository root `.env` (`<repo-root>/.env`)
3. Backend `.env` (`apps/api/.env`)
4. Field defaults in `Settings`

Start from the root template (never commit `.env` files):

```bash
cp .env.example .env
```

> **Important (`PGSSLROOTCERT`):** `psycopg` reads `PGSSLROOTCERT` directly from the OS/process environment, **not** from `apps/api/.env` or `<repo-root>/.env`. Export `PGSSLROOTCERT` in your Codespaces environment or shell profile (see [Database Setup & Operations](./DATABASE_SETUP.md)).

### Frontend (`apps/web`)
Next.js does **not** load `<repo-root>/.env`. If you need to override `BACKEND_API_BASE_URL` (default `http://127.0.0.1:8000`), place it in `apps/web/.env.local`. Never expose backend secrets or internal URLs via `NEXT_PUBLIC_*`.

## 5. Dependency Installation & Running Services

Run backend and frontend servers in **separate terminals** inside Linux / GitHub Codespaces. Always use `--locked` with `uv run` and `npm ci` for reproducible installs.

### Terminal 1 — FastAPI Backend (`apps/api`)

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"
env -u VIRTUAL_ENV uv sync --locked
env -u VIRTUAL_ENV uv run --locked uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
```

### Terminal 2 — Next.js Frontend (`apps/web`)

The scripts in `apps/web/package.json` already bind `--hostname 127.0.0.1 --port 3000`:

```bash
cd "$(git rev-parse --show-toplevel)/apps/web"
npm ci
npm run dev
```

For production-bundle runtime testing, stop `npm run dev` first and run:

```bash
npm run build && npm run start
```

### Terminal 3 — Connectivity Smoke Checks

```bash
curl -i http://127.0.0.1:8000/api/v1/health
curl -i http://127.0.0.1:8000/api/v1/ready
curl -i http://127.0.0.1:3000/api/health
```

## 6. Database Migrations & Automated Testing

### Apply & Verify Migrations (Against Neon Dev or Local Postgres)

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"
env -u VIRTUAL_ENV uv run --locked alembic upgrade head
env -u VIRTUAL_ENV uv run --locked alembic current
env -u VIRTUAL_ENV uv run --locked alembic check
```

### Backend Lint & Unit Tests (DB-Free)

Unit tests run without requiring a live PostgreSQL instance (`APP_ENV=test`):

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"
env -u VIRTUAL_ENV uv run --locked ruff check .
env -u VIRTUAL_ENV uv run --locked pytest -v
```

### Backend PostgreSQL Integration Tests (Disposable `*_test` DB Only)

Integration tests in `apps/api/tests/integration/` enforce strict guardrails (`tests/integration/conftest.py`): they **skip** unless `DB_INTEGRATION_TESTS=true`, require `TEST_DATABASE_URL` to target an authorized local/CI host (`localhost`, `127.0.0.1`, `::1`, `postgres`, `db`), and require the database name to be `test` or end with `_test`. **Never point `TEST_DATABASE_URL` at Neon development or production data.**

```bash
cd "$(git rev-parse --show-toplevel)/apps/api"
APP_ENV=test DB_INTEGRATION_TESTS=true TEST_DATABASE_URL="postgresql+psycopg://postgres@127.0.0.1:5432/neonova_test" env -u VIRTUAL_ENV uv run --locked pytest -v
```

### Frontend Lint, Typecheck & Build

```bash
cd "$(git rev-parse --show-toplevel)/apps/web"
npm run lint
npm run typecheck
npm run build
```

## 7. GitHub Development Workflow

- **Branching:** Follow GitHub Flow from `main` using short-lived branches (`feat/*`, `fix/*`, `docs/*`, `chore/*`). Never modify `legacy/v1` or tag `v1.0.0`.
- **Commits:** Use Conventional Commits (`feat(api): ...`, `fix(tests): ...`, `docs: ...`).
- **Pre-PR Checks:** Run `git diff --check`, backend Ruff/Pytest checks, and frontend lint/typecheck/build before opening a PR against `main`. All PRs trigger Gitleaks secret scanning, backend CI (`postgres:16`), and frontend CI in `.github/workflows/ci.yml`.

---

## 8. Troubleshooting Guide

### 1. Incorrect Working Directory

- **Symptom:** `uv: error: No pyproject.toml found`, `alembic.util.CommandError: No config file 'alembic.ini' found`, or `npm ERR! Could not read package.json`.
- **Likely Cause:** Running `uv`/`alembic` or `npm` commands from the repository root instead of `apps/api` or `apps/web`.
- **Diagnostic Command:**
  ```bash
  pwd && ls -la pyproject.toml package.json 2>/dev/null
  ```
- **Safe Resolution:** `cd` into the target app directory before running commands:
  ```bash
  cd "$(git rev-parse --show-toplevel)/apps/api"   # for uv, ruff, pytest, alembic, uvicorn
  cd "$(git rev-parse --show-toplevel)/apps/web"   # for npm scripts
  ```

### 2. Missing `MIGRATION_DATABASE_URL`

- **Symptom:** `RuntimeError: Alembic migration configuration error (ValueError).` when running `alembic upgrade head` or `alembic check`.
- **Likely Cause:** `DATABASE_URL` points to a pooled endpoint (such as Neon `-pooler.`) or `APP_ENV` is `staging`/`production`, and `MIGRATION_DATABASE_URL` is unset. `Settings.resolve_migration_url()` intentionally blocks running DDL migrations through pooled connections.
- **Diagnostic Command:**
  ```bash
  env -u VIRTUAL_ENV uv run --locked python -c "from neonova_api.core.config import Settings; s = Settings(); print('env=', s.app_env, 'pooled=', s.is_pooled_connection, 'has_mig=', bool(s.migration_database_url))"
  ```
- **Safe Resolution:** Set `MIGRATION_DATABASE_URL` in `.env` or your Codespaces environment to the direct (unpooled) PostgreSQL URL (`sslmode=verify-full`), then rerun `uv run --locked alembic upgrade head`.

### 3. Incorrect Environment Variable Names

- **Symptom:** Backend starts with `"database": "not_configured"` or connects using unexpected defaults despite variables existing in `.env`; or Next.js `/api/health` hits the wrong backend URL.
- **Likely Cause:** Typo or non-standard variable name (e.g., `DB_URL` or `NEON_DATABASE_URL` instead of `DATABASE_URL`, `ALEMBIC_URL` instead of `MIGRATION_DATABASE_URL`, `SSL_CERT_FILE` instead of `PGSSLROOTCERT`). `Settings` sets `extra="ignore"`, so misspelled keys are ignored silently. Also note Next.js ignores `<repo-root>/.env`.
- **Diagnostic Command:**
  ```bash
  env | grep -E '^(APP_ENV|DATABASE_URL|MIGRATION_DATABASE_URL|DB_SSL_MODE|PGSSLROOTCERT|DB_READY_TIMEOUT_SECONDS|DB_REQUIRED|BACKEND_API_BASE_URL)=' | sed 's/=.*/=<SET>/'
  ```
- **Safe Resolution:** Use the exact documented variable names (`DATABASE_URL`, `MIGRATION_DATABASE_URL`, `DB_SSL_MODE`, `PGSSLROOTCERT`, `DB_READY_TIMEOUT_SECONDS`, `DB_REQUIRED`, `APP_ENV`), export `PGSSLROOTCERT` into the OS environment, and place any frontend proxy override (`BACKEND_API_BASE_URL`) in `apps/web/.env.local`.

### 4. SSL Certificate Path Whitespace

- **Symptom:** Database connections or migrations fail with TLS/SSL root certificate errors (for example `root certificate file ... does not exist` or `OperationalError`).
- **Likely Cause:** Leading/trailing whitespace on `PGSSLROOTCERT` in `.env` / shell exports, unquoted paths containing spaces, or placing `PGSSLROOTCERT` only inside `.env` without exporting it to the process environment.
- **Diagnostic Command:**
  ```bash
  printf 'PGSSLROOTCERT=[%s]\n' "${PGSSLROOTCERT:-UNSET}"
  test -f "${PGSSLROOTCERT:-}" && echo "CA bundle exists" || echo "CA bundle NOT found"
  ```
- **Safe Resolution:** Export a clean, unpadded CA bundle path in Codespaces/Linux:
  ```bash
  export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt
  ```
  If a custom path contains spaces, quote it cleanly (`export PGSSLROOTCERT="/path/with spaces/root.crt"`).

### 5. Neon Compute Startup & Readiness Timeouts

- **Symptom:** First `GET /api/v1/ready` call returns HTTP `503` (`"database": "not_ready"`) right after opening a Codespace, while structured logs emit `database_readiness_failed` (`TimeoutError`), and subsequent calls succeed.
- **Likely Cause:** Serverless Neon development computes suspend after inactivity; cold wake-up can exceed the strict `2.0` second application default for `DB_READY_TIMEOUT_SECONDS`.
- **Diagnostic Command:**
  ```bash
  curl -i http://127.0.0.1:8000/api/v1/ready
  ```
- **Safe Resolution:** Configure `DB_READY_TIMEOUT_SECONDS=15.0` (the maximum allowed bounded value in `Settings`) in your **development** Codespaces environment / `.env`, then retry `/api/v1/ready`. Keep a tighter timeout in future production deployments where compute stays warm.

### 6. Occupied Backend Port (`8000`)

- **Symptom:** Uvicorn fails to start with `[Errno 98] Address already in use`, or `GET /api/v1/ready` returns stale responses from an earlier process before recent `.env` changes took effect.
- **Likely Cause:** A previous `uvicorn` process is still bound to `127.0.0.1:8000`. Moving FastAPI to a different port breaks the default `BACKEND_API_BASE_URL=http://127.0.0.1:8000` target used by `apps/web`.
- **Diagnostic Command:**
  ```bash
  lsof -i :8000 || ss -tulpn | grep 8000
  ```
- **Safe Resolution:** Terminate the stale process gracefully and start a fresh backend instance:
  ```bash
  pkill -f "uvicorn neonova_api.main:app"
  cd "$(git rev-parse --show-toplevel)/apps/api"
  env -u VIRTUAL_ENV uv run --locked uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
  ```

### 7. HTTP `404` at Undefined Backend Root (`/`)

- **Symptom:** Visiting or `curl`ing `http://127.0.0.1:8000/` returns `404` with `{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found.", ...}}`.
- **Likely Cause:** FastAPI intentionally mounts versioned API routes exclusively under `/api/v1` (with interactive docs at `/docs` and `/redoc` when `APP_ENV != "production"`). There is no root `/` HTML handler on the API server; the user-facing UI runs on port `3000` (`/` redirects to `/chat`).
- **Diagnostic Command:**
  ```bash
  curl -i http://127.0.0.1:8000/api/v1/health
  ```
- **Safe Resolution:** Target `http://127.0.0.1:8000/api/v1/health`, `/api/v1/ready`, or `/docs` for backend inspection, and `http://127.0.0.1:3000/` for the Next.js workspace.

### 8. HTTP `503` Database Readiness Failures

- **Symptom:** `GET /api/v1/ready` returns HTTP `503 Service Unavailable` with `"status": "not_ready"` and `"checks": {"configuration": "ok", "lifecycle": "ok", "database": "not_ready"}`.
- **Likely Cause:**
  1. `DB_REQUIRED=true` (explicitly or in `staging`/`production`) with `DATABASE_URL` unset.
  2. Incorrect host/database/credentials, expired password, or blocked network egress.
  3. Missing or invalid `PGSSLROOTCERT` when `DB_SSL_MODE=verify-full`.
  4. Neon compute cold start exceeding `DB_READY_TIMEOUT_SECONDS`.
- **Diagnostic Command:**
  Check structured backend logs (`database_readiness_failed` with sanitized `exception_type`, e.g., `TimeoutError` or `OperationalError`), and confirm env presence without printing secrets:
  ```bash
  env -u VIRTUAL_ENV uv run --locked python -c "from neonova_api.core.config import Settings; s = Settings(); print('db_set=', bool(s.database_url), 'requires_db=', s.requires_database, 'ssl=', s.effective_ssl_mode, 'timeout=', s.db_ready_timeout_seconds)"
  ```
- **Safe Resolution:** Ensure `DATABASE_URL` (pooled or direct) and `DB_SSL_MODE=verify-full` are valid, `export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt` is exported in the backend shell, `DB_READY_TIMEOUT_SECONDS=15.0` is set for Neon dev, and restart a fresh Uvicorn process so `lifespan` rebuilds the `AsyncEngine`.
