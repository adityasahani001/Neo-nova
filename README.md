# NEO NOVA 2.0

**Reason. Retrieve. Remember. Act.**

NEO NOVA 2.0 is the structured rebuild of NEO NOVA into a production-oriented **Agentic AI and Knowledge Intelligence Platform**. The original v1.0.0 academic chatbot remains preserved intact on the [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) branch and [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0) release tag.

## Current Development Status

**Active Stage:** Phase 2.2 — Monorepo & Cloud Development Foundation (`chore/monorepo-foundation`)

- **Implemented:** Monorepo structure, `.devcontainer/devcontainer.json` (Ubuntu 24.04 + Python 3.12 + Node.js 22 LTS + `uv` + `npm`), targeted `.gitignore` & `.gitattributes`, `.nvmrc`, `.env.example`, minimal FastAPI backend foundation (`apps/api`) with `uv.lock`, `/api/v1/health` liveness endpoint, Ruff/Pytest smoke test, migrated brand logo (`apps/web/public/images/neo-nova-logo.jpg`), and GitHub Actions CI (`secret-scan`, `detect`, `backend`, gated `frontend`).
- **Pending / Not Yet Implemented:** Next.js frontend initialization inside GitHub Codespaces (legacy `index.html`, `style.css`, `script.js`, and root `N.jpg` remain temporarily until `apps/web` is initialized), PostgreSQL connectivity & Alembic migrations, authentication, multi-LLM routing, RAG pipelines, Redis caching, LangGraph agents, MCP connectors, and production cloud deployment.

## Product Vision & Six-Phase Roadmap

Long-term platform modules: **NOVA Chat**, **NOVA Playground**, **NOVA Knowledge**, **NOVA Research**, **NOVA Agents**, **NOVA Memory**, **NOVA Connect**, and **NOVA Analytics**.

1. **Phase 1:** Project Planning, Research & Security Audit *(Completed; manual legacy key revocation pending owner confirmation)*
2. **Phase 2:** System Architecture & Core Application Foundation *(In Progress — 2.1 Docs done, 2.2 Monorepo & DevContainer active)*
3. **Phase 3:** Conversational AI & Multi-LLM Integration *(Planned)*
4. **Phase 4:** RAG & Knowledge Intelligence *(Planned)*
5. **Phase 5:** Agentic AI, Memory & Advanced Integrations *(Planned)*
6. **Phase 6:** Testing, Optimization & Production Deployment *(Planned)*

## Technology Stack

- **Cloud Dev Runtime:** GitHub Codespaces / DevContainer (`Ubuntu 24.04`, Python `3.12`, Node.js `22` LTS, `uv`, `npm`, VS Code for the Web)
- **Backend (Active Foundation):** Python 3.12, FastAPI, Uvicorn, Pydantic Settings, `uv`, Ruff, Pytest, HTTPX
- **Frontend (Target — Pending Init in Codespaces):** Next.js (App Router), React, TypeScript (`strict`), Tailwind CSS, shadcn/ui, Lucide React, `npm`
- **Data & AI (Planned Phases 2.5–5):** PostgreSQL, `pgvector`, SQLAlchemy 2.x (async), Alembic, LiteLLM, LangGraph, Redis, S3-compatible storage, MCP, OpenTelemetry / Langfuse
- **CI/CD:** GitHub Actions, Gitleaks secret scanning

## Monorepo Structure

```text
Neo-nova/
├── .devcontainer/
│   └── devcontainer.json           # Ubuntu 24.04 + Python 3.12 + Node 22 LTS + uv + npm
├── .github/workflows/ci.yml        # Gitleaks secret scan + conditional backend/frontend CI
├── apps/
│   ├── api/                        # FastAPI backend foundation
│   │   ├── src/neonova_api/
│   │   ├── tests/
│   │   ├── pyproject.toml
│   │   └── uv.lock
│   └── web/                        # Frontend assets (Next.js init pending in Codespaces)
│       └── public/images/neo-nova-logo.jpg
├── docs/
│   ├── architecture/               # System architecture, DB schema, API contracts
│   ├── planning/                   # PRD, tech stack, roadmap, cloud strategy
│   └── security/                   # Security architecture & remediation tracker
├── .env.example                    # Non-secret environment template
├── .gitattributes
├── .gitignore
├── .nvmrc                          # Node.js 22 LTS target
├── CHANGELOG.md
├── README.md
└── SECURITY.md
```

## GitHub Codespaces Development Workflow

Because the current Windows workstation enforces Application Control restrictions on unsigned development binaries and lacks Node.js 22 LTS and Docker/WSL 2, **GitHub Codespaces** is the primary runtime environment:

- **Antigravity (Local):** Used for architecture planning, code generation, security/diff reviews, documentation updates, and Git branch preparation.
- **GitHub Codespaces (Cloud Linux):** Used for dependency execution, FastAPI/Next.js dev servers, runtime verification, and integration testing.

### DevContainer Architecture & Runtime Requirements

[`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json) provisions a lightweight non-root (`vscode`) Ubuntu 24.04 environment with:
- **Python 3.12** and **`uv`**
- **Node.js 22 LTS** and **`npm`**
- No heavy database, Redis, or Docker-in-Docker services during Phase 2.2
- Automatic `postCreateCommand`: runs `cd apps/api && uv sync --locked`, and runs `cd apps/web && npm ci` only when `apps/web/package.json` and `apps/web/package-lock.json` exist.

### Creating Your First Codespace

1. Push the active branch (e.g., `chore/monorepo-foundation`) to `origin`.
2. On GitHub (`adityasahani001/Neo-nova`), click **Code -> Codespaces -> Create codespace on \<branch\>** (or click the **... -> New with options...** menu):
   - **Machine type:** `2-core` (4 GB / 8 GB RAM — recommended for quota efficiency)
   - **Region:** Automatic
   - **Editor:** VS Code for the Web
3. Wait for `postCreateCommand` to finish installing backend dependencies via `uv sync --locked`.

### Private Port Forwarding

- **Port `3000`:** `Next.js Frontend`
- **Port `8000`:** `FastAPI Backend`
- GitHub Codespaces defaults all forwarded ports to **`private`** visibility (accessible only to your authenticated GitHub session). Verify in the **PORTS** panel that neither port is ever switched to `public` during development, and never forward database or Redis ports.

### Codespaces Secrets, Compute & Storage Hygiene

- **Secrets Management:** Store development environment secrets in **GitHub Settings -> Codespaces -> User secrets** scoped strictly to `adityasahani001/Neo-nova` (or create an untracked `.env` inside the Codespace only). Never commit `.env` or store personal credentials on an employer workstation.
- **Compute & Storage Limits:** GitHub Pro (Student Pack) includes 180 core-hours/month (~90 hours on a 2-core machine) and 20 GB storage/month. Set the Codespaces **spending limit to \$0** in GitHub Billing settings.
- **Idle & Retention Hygiene:** Keep idle timeout at **15 minutes** and retention at **7 days**; explicitly **Stop** codespaces when ending a session and **Delete** old codespaces after merging PRs so stopped containers do not consume monthly storage.

## Local & Codespaces Setup Commands

### Backend (`apps/api`)

Inside Codespaces (automatically synced via `postCreateCommand`):

```bash
cd apps/api
uv sync --locked
uv run uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify liveness: `GET http://127.0.0.1:8000/api/v1/health`

```bash
cd apps/api
uv run ruff check .
uv run pytest
```

### Frontend (`apps/web`)

> **Status:** `apps/web` Next.js initialization is pending execution inside the GitHub Codespace (Node.js 22 LTS). Once initialized:

```bash
cd apps/web
npm ci
npm run lint
npm exec -- tsc --noEmit
npm run build
```

## Git Workflow (Antigravity <-> Codespaces)

1. Author or plan changes on a short-lived branch from `main` (`feat/*`, `fix/*`, `docs/*`, `chore/*`) using Conventional Commits.
2. Push branch to `origin`, then pull/open inside your Codespace for runtime testing (or pull changes back locally after testing in Codespaces).
3. Open a Pull Request targeting `main` so GitHub Actions CI (`secret-scan`, `backend`, `frontend`) executes and passes before merging.
4. Preserve `legacy/v1` and tag `v1.0.0` untouched.

## Documentation & Security

- **Planning:** [Product Requirements](docs/planning/PRODUCT_REQUIREMENTS.md) | [Tech Stack](docs/planning/TECH_STACK.md) | [Roadmap](docs/planning/DEVELOPMENT_ROADMAP.md) | [Cloud Strategy](docs/planning/CLOUD_STRATEGY.md)
- **Architecture:** [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) | [Database Schema](docs/architecture/DATABASE_SCHEMA.md) | [API Contracts](docs/architecture/API_CONTRACTS.md)
- **Security:** [Security Policy](SECURITY.md) | [Security Architecture](docs/security/SECURITY_ARCHITECTURE.md) | [Remediation Tracker](docs/security/SECURITY_REMEDIATION.md)
- **Legacy V1 Archive:** [`legacy/v1` branch](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) | [`v1.0.0` release](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0)
