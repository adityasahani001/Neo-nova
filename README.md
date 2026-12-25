# NEO NOVA 2.0

**Reason. Retrieve. Remember. Act.**

NEO NOVA 2.0 is the structured rebuild of NEO NOVA into a production-oriented **Agentic AI and Knowledge Intelligence Platform**. The original v1.0.0 academic chatbot has been removed from the V2 working tree and remains preserved intact on the [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) branch and [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0) release tag.

## Current Development Status

**Active Stage:** Phase 2.4 — Frontend Application Development (`feat/frontend-foundation`)

| Area | Status | Notes |
| :--- | :--- | :--- |
| **Phase 2.3 Baseline (`main` @ `093b09e`)** | Merged & Validated | Phase 2.3 modular FastAPI backend merged via PR #3 at `093b09e` with 29 automated backend tests passing. |
| **Frontend (`apps/web` — Phase 2.4)** | Source Implemented (Pending Codespaces & CI Validation) | Implemented responsive AI workspace shell, collapsible sidebar & `<dialog>` mobile drawer, `/chat`, `/chat/[id]`, and `/settings` routes, Espresso Dark / Warm Ivory Light theme system, explicitly labelled Preview Data threads, sanitized `react-markdown` + `remark-gfm` + `rehype-sanitize` renderer, and centralized `/api/health` context. **Pending Codespaces lockfile sync (`package-lock.json`), `npm run lint`, `npm run typecheck`, `npm run build`, browser checks, and PR CI.** |
| **Backend (`apps/api`)** | Active (Phase 2.3) | Modular FastAPI application (`core/`, `api/v1/`, `schemas/`), `create_app()`, `/api/v1/health`, `/api/v1/ready`, pure ASGI middleware, `structlog` logging, and 29 async tests preserved unchanged. |
| **Historical V1 Key Remediation** | Owner-Confirmed (24 Dec 2026) | Repository owner confirmed API key revocation, Programmable Search `CX` review, and GCP billing review on 24 December 2026; full audit record preserved in [`docs/security/SECURITY_REMEDIATION.md`](docs/security/SECURITY_REMEDIATION.md). |
| **Future Platform Features** | Not Implemented | Database integration (Phase 2.5), authentication and core integration (Phase 2.6), Conversational AI & Multi-LLM integration (Phase 3), RAG (Phase 4), LangGraph agents / Redis / MCP (Phase 5), and cloud production deployment (Phase 6) remain planned. |

## Product Vision & Six-Phase Roadmap

Planned workspace modules: **NOVA Chat**, **NOVA Playground**, **NOVA Knowledge**, **NOVA Research**, **NOVA Agents**, **NOVA Memory**, **NOVA Connect**, and **NOVA Analytics**.

1. **Phase 1:** Project Planning, Research & Security Audit *(Completed; historical credential remediation confirmed by owner on 24 December 2026)*
2. **Phase 2:** System Architecture & Core Application Foundation *(Active — 2.1 Docs & 2.2 Foundation merged via PR #2 `9dbb08c`; 2.3 Core Backend merged via PR #3 `093b09e`; 2.4 Frontend Application source implemented pending Codespaces/CI validation)*
3. **Phase 3:** Conversational AI & Multi-LLM Integration *(Planned)*
4. **Phase 4:** RAG & Knowledge Intelligence *(Planned)*
5. **Phase 5:** Agentic AI, Memory & Advanced Integrations *(Planned)*
6. **Phase 6:** Testing, Optimization & Production Deployment *(Planned)*

## Technology Stack

- **Cloud Development & Testing Environment:** GitHub Codespaces (`Ubuntu 24.04`, Python `3.12`, Node.js `22` LTS, `uv`, `npm`) — *used strictly for development and testing, not permanent production deployment*
- **Backend (`apps/api`):** Python `3.12`, FastAPI, Uvicorn, Pydantic Settings, `structlog`, `uv`, Ruff, Pytest, `pytest-asyncio`, HTTPX
- **Frontend (`apps/web`):** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), ESLint `9.39.5` (`eslint-config-next 16.5.3`), Lucide React `1.96.0`, `react-markdown` `10.1.0`, `remark-gfm` `4.0.1`, `rehype-sanitize` `6.0.0`, `clsx`, `tailwind-merge`
- **Data & AI (Planned Phases 2.5–5):** PostgreSQL, `pgvector`, SQLAlchemy 2.x (async), Alembic, LiteLLM, LangGraph, Redis, S3-compatible storage, MCP, OpenTelemetry / Langfuse

## Visual Identity & Design System

NEO NOVA 2.0 replaces conventional neon/blue/purple chatbot styling with a restrained, warm-toned **Espresso Dark** default theme and a **Warm Ivory** light-theme token foundation defined in [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css):

- **Core Tokens:** Espresso Brown (`#241C19`), Dark Cocoa (`#322723`), Cream White (`#F5EDE4`), Muted Taupe (`#B8A398`), Soft Pink (`#F4C2C2`), Pastel Yellow (`#F5D98B`), Warm Brown (`#8B5E3C`), Sage Green (`#A3B899`), Terracotta (`#C76B5B`), and Warm Ivory (`#FFF8EE`).
- **UI Colour Restrictions:** Blue, cyan, indigo, violet, and purple are excluded from all UI components, links, focus rings, and status indicators. *(Note: the preserved legacy logo asset retains its original artwork until a separate future logo redesign task.)*

## Monorepo & Frontend Structure

```text
Neo-nova/
├── .devcontainer/devcontainer.json # Ubuntu 24.04 + Python 3.12 + Node 22 LTS + uv + npm
├── .github/workflows/ci.yml        # Gitleaks secret scan + backend & frontend CI
├── apps/
│   ├── api/                        # FastAPI core backend
│   │   ├── src/neonova_api/
│   │   │   ├── api/v1/             # Versioned router & /health, /ready endpoints
│   │   │   ├── core/               # Config, structlog logging, exceptions, ASGI middleware
│   │   │   ├── schemas/            # Typed health & standardized error schemas
│   │   │   └── main.py             # create_app() factory & lifespan
│   │   ├── tests/                  # Async pytest suite (ASGITransport)
│   │   ├── pyproject.toml
│   │   └── uv.lock
│   └── web/                        # Next.js App Router frontend
│       ├── public/images/neo-nova-logo.jpg   # Preserved legacy asset (unmodified)
│       ├── src/
│       │   ├── app/
│       │   │   ├── (workspace)/
│       │   │   │   ├── chat/                 # /chat welcome & /chat/[id] preview routes
│       │   │   │   ├── settings/             # /settings preferences & diagnostics
│       │   │   │   ├── layout.tsx            # WorkspaceShell wrapper
│       │   │   │   └── loading.tsx           # Route loading state
│       │   │   ├── api/health/route.ts       # Same-origin proxy -> FastAPI /api/v1/health
│       │   │   ├── globals.css               # Semantic warm design tokens (Tailwind v4)
│       │   │   ├── layout.tsx                # Root layout + theme init & providers
│       │   │   └── page.tsx                  # Redirects / -> /chat
│       │   ├── components/
│       │   │   ├── branding/                 # Warm geometric BrandMark
│       │   │   ├── chat/                     # WelcomeScreen, MessageList, MarkdownContent, CodeBlock, ModelSelector, ChatComposer
│       │   │   ├── layout/                   # WorkspaceShell, AppSidebar, ModuleNav, WorkspaceHeader, ThemeToggle
│       │   │   ├── settings/                 # SettingsView
│       │   │   ├── status/                   # BackendStatusPill, BackendStatusCard
│       │   │   └── ui/                       # Warm accessible primitives (Badge, Button, DialogDrawer)
│       │   ├── context/                      # ThemeProvider, HealthProvider, WorkspacePreferencesProvider
│       │   ├── lib/
│       │   │   ├── api/health.ts             # Typed health client & 8s timeout / abort handling
│       │   │   ├── data/                     # Static module taxonomy, preview models, Preview Data threads
│       │   │   └── utils.ts                  # cn(), date formatting & clipboard helpers
│       │   └── types/                        # chat.ts, health.ts, workspace.ts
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

## Workspace Capabilities & Preview Boundaries (Phase 2.4)

- **Implemented Workspace UI:** `/` redirects to `/chat` (welcome screen, suggested draft prompts, multiline composer); `/chat/[id]` displays read-only **Preview Data** fixtures demonstrating sanitized GFM Markdown and code blocks; `/settings` provides Espresso Dark / Warm Ivory Light theme switching, preview model selection, module roadmap overview, and backend diagnostics.
- **Same-Origin Health Integration:** `HealthProvider` executes one initial `GET /api/health` check on mount plus manual refresh/retry shared across `BackendStatusPill` and `BackendStatusCard`, explicitly distinguishing backend liveness reachability from Phase 3 AI model inference.
- **Preview Limitations:** No database persistence (Phase 2.5), authentication (Phase 2.6), live LLM completions (Phase 3), file uploads/RAG (Phase 4), or agent execution (Phase 5) run in Phase 2.4; submitting a prompt preserves the local draft and shows a transparent Phase 3 readiness notice.

### Terminal 2 — Frontend (`apps/web`)

`dev` and `start` scripts in `apps/web/package.json` already bind `127.0.0.1:3000`:

```bash
cd /workspaces/Neo-nova/apps/web
npm install --package-lock-only
npm ci
npm run lint
npm run typecheck
npm run build
npm run dev
```

*(Note: run `npm install` once inside GitHub Codespaces on Node 22 LTS to synchronize `package-lock.json` for `react-markdown`, `remark-gfm`, and `rehype-sanitize`, then verify `npm ci`, `lint`, `typecheck`, and `build`. For production-mode testing after stopping the dev server: `npm run build && npm run start`.)*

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
