# NEO NOVA 2.0

**Reason. Retrieve. Remember. Act.**

NEO NOVA 2.0 is the structured rebuild of NEO NOVA into a production-oriented **Agentic AI and Knowledge Intelligence Platform**. The original v1.0.0 academic chatbot has been removed from the V2 working tree and remains preserved intact on the [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) branch and [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0) release tag.

## Current Development Status

**Active Stage:** Phase 2.5 — PostgreSQL Database Foundation (`feat/database-foundation`)

| Area | Status | Notes |
| :--- | :--- | :--- |
| **Phase 2.4 Baseline (`main` @ `2eb0734`)** | Merged & CI-Validated | Phase 2.4 frontend workspace refinement merged via PR #4 at `2eb0734`; automated checks (`secret-scan`, `detect`, `backend`, `frontend`: `npm ci`, `eslint`, `tsc`, `npm run build`) passed in CI. *(Full post-refinement manual browser checks remain unconfirmed until full runtime soak.)* |
| **Backend (`apps/api` — Phase 2.5)** | Source Implemented (Pending Codespaces & CI Validation) | Added `sqlalchemy[asyncio]`, `psycopg[binary]`, and `alembic` config, async engine/session lifecycle (`db/`), monetary decimal guards, 7 ORM models (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), credential-free async Alembic migrations, DB-aware `/api/v1/ready`, DSN redaction, unit tests, and PostgreSQL 16 integration tests. **Pending Codespaces `uv.lock` sync, local/CI `postgres:16` verification, and PR CI.** |
| **Historical V1 Key Remediation** | Owner-Confirmed (24 Dec 2026) | Repository owner confirmed API key revocation, Programmable Search `CX` review, and GCP billing review on 24 December 2026; full audit record preserved in [`docs/security/SECURITY_REMEDIATION.md`](docs/security/SECURITY_REMEDIATION.md). |
| **Future Platform Features** | Not Implemented | Authentication & session tokens (Phase 2.6), user-scoped CRUD endpoints (Phase 2.6), Conversational AI & Multi-LLM integration (Phase 3), RAG (Phase 4), LangGraph agents / Redis / MCP (Phase 5), and cloud production deployment (Phase 6) remain planned. |

## Product Vision & Six-Phase Roadmap

Planned workspace modules: **NOVA Chat**, **NOVA Playground**, **NOVA Knowledge**, **NOVA Research**, **NOVA Agents**, **NOVA Memory**, **NOVA Connect**, and **NOVA Analytics**.

1. **Phase 1:** Project Planning, Research & Security Audit *(Completed; historical credential remediation confirmed by owner on 24 December 2026)*
2. **Phase 2:** System Architecture & Core Application Foundation *(Active — 2.1 Docs & 2.2 Foundation merged via PR #2 `9dbb08c`; 2.3 Core Backend merged via PR #3 `093b09e`; 2.4 Frontend Application merged via PR #4 `2eb0734`; 2.5 PostgreSQL Database source implemented pending Codespaces/CI validation)*
3. **Phase 3:** Conversational AI & Multi-LLM Integration *(Planned)*
4. **Phase 4:** RAG & Knowledge Intelligence *(Planned)*
5. **Phase 5:** Agentic AI, Memory & Advanced Integrations *(Planned)*
6. **Phase 6:** Testing, Optimization & Production Deployment *(Planned)*

## Technology Stack

- **Cloud Development & Testing Environment:** GitHub Codespaces (`Ubuntu 24.04`, Python `3.12`, Node.js `22` LTS, `uv`, `npm`) — *used strictly for development and testing, not permanent production deployment*
- **Backend (`apps/api`):** Python `3.12`, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy 2.x (async), `psycopg` v3, Alembic, `structlog`, `uv`, Ruff, Pytest, `pytest-asyncio`, HTTPX
- **Frontend (`apps/web`):** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), ESLint `9.39.5` (`eslint-config-next 16.5.3`), Lucide React `1.96.0`, `react-markdown` `10.1.0`, `remark-gfm` `4.0.1`, `rehype-sanitize` `6.0.0`, `clsx`, `tailwind-merge`
- **Data & AI (Implemented / Planned):** PostgreSQL `16` (Phase 2.5 core & usage ledger schemas); `pgvector`, LiteLLM, LangGraph, Redis, S3-compatible storage, MCP, OpenTelemetry / Langfuse (Phases 3–5)

## Visual Identity & Design System

NEO NOVA 2.0 replaces conventional neon/blue/purple chatbot styling with a restrained, multi-tone **Dark** default theme and a **Light** theme foundation defined in [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css):

- **Dark Theme Reference Tokens:** Deep Charcoal workspace (`#191817`), Warm Espresso sidebar (`#26211F`), Soft Cocoa elevated cards & composer (`#332B28`), Warm Ivory text (`#FAF7F2`), Muted Taupe secondary text (`#A69B92`), Pastel Pink primary accent (`#F2B8C6`), Muted Gold secondary accent (`#E8C77B`), Sage Green (`#A3B899`), and Terracotta (`#D68C78`).
- **Light Theme Reference Tokens:** Warm Ivory background (`#FAF7F2`), Soft Beige sidebar (`#F2EAE0`), Near-White elevated cards (`#FFFDF9`), Dark Charcoal text (`#1E1B19`), and contrast-verified pink (`#9E475D`), gold (`#8A6518`), sage (`#48663E`), and terracotta (`#9E4B39`) accents.
- **UI Colour Restrictions:** Blue, cyan, indigo, violet, and purple are excluded from all UI components, links, focus rings, and status indicators. *(Note: the preserved legacy logo asset retains its original artwork until a separate future logo redesign task.)*

## Monorepo & Frontend Structure

```text
Neo-nova/
├── .devcontainer/devcontainer.json # Ubuntu 24.04 + Python 3.12 + Node 22 LTS + uv + npm
├── .github/workflows/ci.yml        # Gitleaks secret scan + backend & frontend CI
├── apps/
│   ├── api/                        # FastAPI core backend & PostgreSQL foundation
│   │   ├── alembic/                # Async Alembic migrations (0001 initial schema)
│   │   ├── alembic.ini             # Credential-free Alembic configuration
│   │   ├── src/neonova_api/
│   │   │   ├── api/v1/             # Versioned router & /health, /ready (bounded DB probe)
│   │   │   ├── core/               # Config, structlog + DSN redaction, exceptions, ASGI middleware
│   │   │   ├── db/                 # Async engine, session DI, base/mixins, monetary & pricing helpers
│   │   │   ├── models/             # User, UserPreference, Conversation, Message, ModelPricing, UsageEvent, Budget
│   │   │   ├── schemas/            # Typed health/readiness & standardized error schemas
│   │   │   └── main.py             # create_app() factory & lifespan DB disposal
│   │   ├── tests/                  # DB-free unit suite + isolated Postgres integration suite
│   │   ├── pyproject.toml
│   │   └── uv.lock
│   └── web/                        # Next.js App Router frontend
│       ├── public/images/neo-nova-logo.jpg   # Preserved legacy asset (unmodified)
│       ├── src/
│       │   ├── app/
│       │   │   ├── (workspace)/
│       │   │   │   ├── chat/                 # /chat welcome & /chat/[id] preview fixtures
│       │   │   │   ├── settings/             # /settings (General & Diagnostics tabs)
│       │   │   │   ├── usage/                # /usage (Usage & Costs monitoring foundation)
│       │   │   │   ├── layout.tsx            # WorkspaceShell wrapper
│       │   │   │   └── loading.tsx           # Route loading state
│       │   │   ├── api/health/route.ts       # Same-origin proxy -> FastAPI /api/v1/health
│       │   │   ├── globals.css               # Multi-tone warm design tokens (Tailwind v4)
│       │   │   ├── layout.tsx                # Root layout + theme init & providers
│       │   │   └── page.tsx                  # Redirects / -> /chat
│       │   ├── components/
│       │   │   ├── branding/                 # Minimal geometric BrandMark
│       │   │   ├── chat/                     # WelcomeScreen, MessageList, MarkdownContent, CodeBlock, ModelSelector, ChatComposer
│       │   │   ├── layout/                   # WorkspaceShell, AppSidebar, ModuleNav, SidebarHistory, WorkspaceHeader, ThemeToggle
│       │   │   ├── settings/                 # SettingsView (General & Diagnostics)
│       │   │   ├── status/                   # BackendStatusCard
│       │   │   ├── usage/                    # UsageDashboard
│       │   │   └── ui/                       # Warm accessible primitives (Badge, Button, DialogDrawer)
│       │   ├── context/                      # ThemeProvider, HealthProvider, WorkspacePreferencesProvider, ChatDraftProvider
│       │   ├── lib/
│       │   │   ├── api/health.ts             # Typed health client & 8s timeout / abort handling
│       │   │   ├── data/                     # Module registry, preview models, preview fixtures, Usage metadata
│       │   │   └── utils.ts                  # cn(), date formatting & clipboard helpers
│       │   └── types/                        # chat.ts, health.ts, usage.ts, workspace.ts
│       ├── AGENTS.md
│       ├── eslint.config.mjs
│       ├── next.config.ts
│       ├── package-lock.json
│       ├── package.json
│       ├── postcss.config.mjs
│       └── tsconfig.json
├── docs/                           # planning/, architecture/, security/
├── .env.example
├── .gitattributes
├── .gitignore
├── .nvmrc                          # Node.js 22 LTS
├── CHANGELOG.md
├── README.md
└── SECURITY.md
```

## Same-Origin API Integration & Environment Configuration

```text
Browser ──(GET /api/health)──► Next.js Route Handler (:3000) ──(GET /api/v1/health)──► FastAPI (:8000)
```

- **Server-Only Proxy Config:** `apps/web/src/app/api/health/route.ts` reads `BACKEND_API_BASE_URL` (default `http://127.0.0.1:8000`) with a 4-second server timeout, paired with an 8-second browser client timeout, `no-store` caching, strict payload validation, and sanitized HTTP `503` error responses.
- **Environment Loading:**
  - **Backend (`apps/api`):** `pydantic-settings` checks OS environment variables first, then merges deterministic `("apps/api/.env", "<repo-root>/.env")` paths left-to-right regardless of working directory (so repository root `.env` overrides `apps/api/.env` for overlapping keys). Configure `CORS_ORIGINS` as a comma-separated string or JSON string list.
  - **Frontend (`apps/web`):** Next.js does **not** automatically load `.env` from the monorepo root. If overriding `BACKEND_API_BASE_URL`, place it in `apps/web/.env.local` (server-only; never expose backend URLs or secrets via `NEXT_PUBLIC_*`).

## Development Workflow (Local Authoring -> GitHub -> Codespaces)

1. Author source code, architecture updates, and static reviews locally.
2. Commit and push the feature branch (`chore/*`, `feat/*`, `fix/*`, `docs/*`) to `origin`.
3. Resume the **2-core** GitHub Codespace, pull the branch, install locked dependencies, and execute full-stack runtime tests. *(Codespaces is strictly a cloud development and testing environment, not the permanent production hosting target.)*
4. Keep forwarded ports **`3000`** and **`8000`** set to **`private`**; stop/delete inactive Codespaces to stay within monthly core-hour and storage allowances.
5. Open a Pull Request targeting `main` and wait for GitHub Actions CI to pass before merging.

## Codespaces Setup & Full-Stack Testing

Run commands from the repository root (`/workspaces/Neo-nova`) or the explicitly indicated working directory in **separate terminals**:

### Terminal 1 — Backend (`apps/api`)

```bash
cd /workspaces/Neo-nova/apps/api
uv lock
uv sync --locked
uv run ruff check .
uv run pytest -v
uv run uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
```

*(Note: unit tests run DB-free without `DATABASE_URL`; integration tests require `DB_INTEGRATION_TESTS=true`, `TEST_DATABASE_URL` targeting a disposable `*_test` database, and run automatically against an ephemeral `postgres:16` service container in GitHub Actions CI. Migrations are executed explicitly via `uv run alembic upgrade head` with `MIGRATION_DATABASE_URL`, never automatically at app startup.)*

## Workspace Capabilities & Preview Boundaries (Phase 2.4)

- **Implemented Workspace UI:** `/` redirects to `/chat` (centered welcome screen, `Write`/`Research`/`Code`/`Learn` starter prompt chips with overwrite protection, and centered composer); `/chat/[id]` displays read-only preview fixtures accessible via **Settings → Diagnostics**; `/usage` establishes the **Usage & Costs** monitoring foundation (`—` unavailable metrics and honest empty states); `/settings` separates **General** (Dark/Light theme, default `NOVA Auto` preview preference) from **Diagnostics** (backend connectivity, application version, last check, manual retry, and preview fixtures).
- **Same-Origin Health Integration:** `HealthProvider` executes one initial `GET /api/health` check on mount plus manual refresh/retry exposed in **Settings → Diagnostics** (`BackendStatusCard`).
- **Preview Limitations:** No database persistence (Phase 2.5), authentication (Phase 2.6), live LLM completions (Phase 3), file uploads/RAG (Phase 4), or agent execution (Phase 5) run in Phase 2.4; submitting a prompt preserves the local draft and shows a concise preview notice.

### Terminal 2 — Frontend (`apps/web`)

`dev` and `start` scripts in `apps/web/package.json` already bind `127.0.0.1:3000`:

```bash
cd /workspaces/Neo-nova/apps/web
npm ci
npm run lint
npm run typecheck
npm run build
npm run dev
```

*(For production-mode testing after stopping the dev server: `npm run build && npm run start`.)*

### Terminal 3 — Integration Verification

```bash
curl -i http://127.0.0.1:8000/api/v1/health
curl -i http://127.0.0.1:3000/api/health
```

Verify in the browser that `NEO NOVA 2.0` displays `Connected` when FastAPI is running, transitions cleanly to `Backend unavailable` with a working `Retry` button when FastAPI is stopped, recovers on restart, and keeps ports `3000` and `8000` private.

## Accessing Preserved Legacy V1

The original academic chatbot (`v1.0.0`) remains preserved without modification:

- **GitHub Branch:** [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1)
- **GitHub Release Tag:** [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0)
- **Local Git Inspection:** `git checkout legacy/v1` or `git show v1.0.0:README.md`

## Documentation & Security

- **Planning:** [Product Requirements](docs/planning/PRODUCT_REQUIREMENTS.md) | [Tech Stack](docs/planning/TECH_STACK.md) | [Roadmap](docs/planning/DEVELOPMENT_ROADMAP.md) | [Cloud Strategy](docs/planning/CLOUD_STRATEGY.md)
- **Architecture:** [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) | [Database Schema](docs/architecture/DATABASE_SCHEMA.md) | [API Contracts](docs/architecture/API_CONTRACTS.md)
- **Security:** [Security Policy](SECURITY.md) | [Security Architecture](docs/security/SECURITY_ARCHITECTURE.md) | [Remediation Tracker](docs/security/SECURITY_REMEDIATION.md)
