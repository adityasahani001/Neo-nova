<div align="center">
  <img src="apps/web/public/images/neo-nova-logo.jpg" alt="NEO NOVA logo" width="110" />
  <h1>NEO NOVA 2.0</h1>
  <p><strong>Agentic AI &amp; Knowledge Intelligence Platform</strong></p>
  <p><em>Reason. Retrieve. Remember. Act.</em></p>
  <p>
    <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
    <img src="https://img.shields.io/badge/FastAPI-Modular_Monolith-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Next.js-16_App_Router-191817?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/PostgreSQL-16_Async-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
    <img src="https://img.shields.io/badge/Node.js-22_LTS-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22 LTS" />
  </p>
  <p>
    <a href="#project-overview">Overview</a> •
    <a href="#system-architecture">Architecture</a> •
    <a href="#technology-stack">Tech Stack</a> •
    <a href="#quick-start">Quick Start</a> •
    <a href="#documentation-navigation">Docs</a> •
    <a href="#project-roadmap">Roadmap</a>
  </p>
</div>

---

## Project Overview

**NEO NOVA 2.0** is a structured, production-oriented rebuild of the original NEO NOVA `v1.0.0` academic chatbot into a general-purpose **Agentic AI and Knowledge Intelligence Platform**. Rather than patching the legacy Flask prototype, V2 adopts a **modular monolith** architecture—pairing a **Next.js App Router** frontend (`apps/web`) with an asynchronous **FastAPI** and **PostgreSQL 16** backend (`apps/api`).

The original academic `v1.0.0` project remains preserved untouched on the [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) branch and [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0) release tag.

### Implemented Foundation vs. Planned Platform

| Capability Scope | Status | Summary |
| :--- | :--- | :--- |
| **Core Backend & Observability (Phase 2.3)** | Implemented | `create_app()` factory, deterministic `pydantic-settings`, pure ASGI `RequestContextMiddleware` (`X-Request-ID`, security headers), sanitized error envelopes, `structlog` credential redaction, `/api/v1/health`, and `/api/v1/ready`. |
| **Frontend Workspace Shell (Phase 2.4)** | Implemented | Next.js App Router UI (`/chat`, `/chat/[id]` preview fixtures, `/usage` foundation, `/settings` General & Diagnostics), warm multi-tone dark/light theme, safe Markdown rendering, and same-origin `/api/health` proxy. |
| **PostgreSQL Database Foundation (Phase 2.5)** | Completed & Validated | Async SQLAlchemy 2.x + `psycopg` v3 + Alembic migrations (`20261228_0001`), 7 core/usage ledger tables, monetary precision & ownership integrity, `alembic check` parity, CI `postgres:16` tests, and **development-only** Neon TLS `verify-full` connectivity (`/api/v1/ready` `200 ok`). |
| **Auth, Users & Persistence APIs (Phase 2.6)** | **Next Milestone** | Argon2id password hashing, JWT + rotating hashed refresh tokens, CSRF checks, `/api/v1/auth/*`, `/api/v1/users/me/*`, `/api/v1/conversations/*`, and cross-user isolation tests. |
| **AI, RAG, Agents & Prod Cloud (Phases 3–6)** | Planned | LiteLLM multi-provider streaming (`NOVA Chat`/`Playground`), `pgvector` hybrid RAG (`NOVA Knowledge`), LangGraph agents/memory/MCP (`NOVA Agents`/`Research`/`Memory`/`Connect`), and containerized production hosting. |

## Current Development Status

- **Completed Baseline:** **Phase 2.5 — PostgreSQL Database Foundation** (PR #5 `58781e4`, CI stabilization PR #6 `70eca02`, and Neon **development-only** validation at revision `20261228_0001`, passing `alembic check`, and live `/api/v1/ready` HTTP `200` `"ok"`).
- **Historical Security Remediation:** Owner-confirmed on **24 December 2026** for legacy V1 credentials (`2019c15`/`4b2e1db`), with full audit trail in [Security Remediation Tracker](docs/security/SECURITY_REMEDIATION.md).
- **Active Next Milestone:** **Phase 2.6 — Authentication & User Management**.
- **Current Known Limitations:**
  - Authentication, conversation persistence endpoints, and live LLM responses are not yet active (typing prompts in `/chat` displays a draft-preserving preview notice).
  - Full post-refinement Phase 2.4 manual browser verification across all interactive flows remains unconfirmed until full runtime soak.

## System Architecture

NEO NOVA 2.0 keeps browser traffic decoupled from backend internals via a same-origin Next.js proxy and enforces clear ASGI middleware, validation, and TLS database boundaries inside FastAPI.

```mermaid
flowchart LR
    Browser["Browser Client\n(Next.js UI :3000)"] -->|"GET /api/health"| Proxy["Next.js Route Handler\n/api/health (4s timeout)"]
    Proxy -->|"GET /api/v1/health"| ASGI["FastAPI ASGI Stack (:8000)\nRequestContextMiddleware + CORS + Handlers"]
    Client["Operators / Health Probes"] -->|"GET /api/v1/health\nGET /api/v1/ready"| ASGI
    ASGI -->|"DB-free"| Health["/api/v1/health\n(Liveness)"]
    ASGI -->|"AsyncEngine (SELECT 1)"| Ready["/api/v1/ready\n(Readiness)"]
    Ready -->|"Pooled DATABASE_URL\n(verify-full + PGSSLROOTCERT)"| NeonDev[("Neon PostgreSQL 16\n(Development Only)")]
    Alembic["Alembic CLI\n(Explicit DDL)"] -->|"Direct MIGRATION_DATABASE_URL\n(NullPool + verify-full)"| NeonDev
```

For backend lifespan, request sequences, database connectivity architecture, and the planned target platform diagram (Phases 2.6–5), see [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md).

## Technology Stack

Technologies are chosen to prevent tool sprawl and support async streaming and strict type/schema safety:

| Layer | Technologies | Selection Rationale |
| :--- | :--- | :--- |
| **Frontend** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind CSS `4.3.5`, Lucide React | Server/client route boundaries, accessible responsive UI primitives, warm custom token system, and XSS-safe Markdown (`react-markdown`, `remark-gfm`, `rehype-sanitize`). |
| **Backend** | Python `3.12`, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `structlog` | High-concurrency async ASGI execution compatible with future SSE streaming, deterministic env loading, and structured JSON logs with credential scrubbing. |
| **Database** | PostgreSQL `16`, SQLAlchemy `2.x` (async), `psycopg` v3, Alembic | Non-blocking event-loop DB I/O, exact `Decimal`/`NUMERIC` usage ledger accounting, composite ownership FKs, and versioned SQL migrations. |
| **Dev & CI** | GitHub Codespaces (`Ubuntu 24.04`), `uv` (`uv.lock`), `npm` (`package-lock.json`), GitHub Actions, Gitleaks, Ruff, Pytest, ESLint, `tsc` | Reproducible locked builds across Ubuntu Codespaces and CI, automated secret scanning, and isolated `postgres:16` integration testing. |
| **Future AI (Phases 3–5)** | LiteLLM, `pgvector`, Redis, S3/R2, LangGraph, MCP SDK, Langfuse / OpenTelemetry | Planned incrementally as later phases activate without rewriting core backend boundaries. |

## Quick Start

> For step-by-step instructions, GitHub Codespaces workflow, and full troubleshooting (including `PGSSLROOTCERT` export, Neon wake-up timeouts, and port conflicts), see the **[Developer Setup Guide](docs/guides/DEVELOPMENT_SETUP.md)** and **[Database Setup Guide](docs/guides/DATABASE_SETUP.md)**.

### 1. Prerequisites & Checkout
- **Runtimes:** Python `3.12`, Node.js `22` LTS, `uv`, and `npm` (pre-configured in `.devcontainer/devcontainer.json` for GitHub Codespaces).
- Copy the environment template from your repository root and configure untracked secrets locally or in Codespaces:

```bash
cp .env.example .env
# In Linux / Codespaces, export PGSSLROOTCERT so psycopg sees the CA bundle:
export PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt
```

### 2. Start Backend (`apps/api` — Terminal 1)

```bash
cd apps/api
env -u VIRTUAL_ENV uv sync --locked
env -u VIRTUAL_ENV uv run --locked alembic upgrade head
env -u VIRTUAL_ENV uv run --locked alembic check
env -u VIRTUAL_ENV uv run --locked uvicorn neonova_api.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Start Frontend (`apps/web` — Terminal 2)

```bash
cd apps/web
npm ci
npm run dev
```

### 4. Verify Endpoints (Terminal 3)

```bash
curl -i http://127.0.0.1:8000/api/v1/health   # HTTP 200 {"status": "ok", ...}
curl -i http://127.0.0.1:8000/api/v1/ready    # HTTP 200 {"status": "ready", ...}
curl -i http://127.0.0.1:3000/api/health      # HTTP 200 {"status": "connected", ...}
```

## Documentation Navigation

Browse the full documentation hub at **[docs/README.md](docs/README.md)**:

| Category | Documents |
| :--- | :--- |
| **Developer & Ops Guides** | [Developer Setup & Troubleshooting](docs/guides/DEVELOPMENT_SETUP.md) • [Database Setup & Operations](docs/guides/DATABASE_SETUP.md) |
| **Architecture & Specs** | [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) • [Database Schema](docs/architecture/DATABASE_SCHEMA.md) • [API Contracts](docs/architecture/API_CONTRACTS.md) |
| **Security & Governance** | [Security Policy](SECURITY.md) • [Security Architecture](docs/security/SECURITY_ARCHITECTURE.md) • [Remediation Tracker](docs/security/SECURITY_REMEDIATION.md) |
| **Planning & History** | [Development Roadmap](docs/planning/DEVELOPMENT_ROADMAP.md) • [Product Requirements](docs/planning/PRODUCT_REQUIREMENTS.md) • [Tech Stack](docs/planning/TECH_STACK.md) • [Cloud Strategy](docs/planning/CLOUD_STRATEGY.md) • [Changelog](CHANGELOG.md) |

## Project Roadmap

Development follows a **deliverable-based six-phase lifecycle** on `main` (without fixed calendar deadlines):

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | Project Planning, Technical Audit & Historical Security Remediation | **Completed** *(24 Dec 2026 owner-confirmed)* |
| **Phase 2.1 – 2.2** | Architecture Specs & Monorepo Foundation (`PR #2` `9dbb08c`) | **Completed** |
| **Phase 2.3** | Core FastAPI Backend Foundation (`PR #3` `093b09e`) | **Completed** |
| **Phase 2.4** | Next.js Frontend Workspace & Usage/Settings UI (`PR #4` `2eb0734`) | **Completed** *(CI passed; full manual browser soak unconfirmed)* |
| **Phase 2.5** | PostgreSQL 16 Database Foundation, Alembic & Neon Dev (`PR #5` `58781e4`, `PR #6` `70eca02`) | **Completed & Validated** |
| **Phase 2.6** | Authentication, Session Lifecycle & User-Scoped Persistence | **Next Milestone** |
| **Phase 3** | Conversational AI, Multi-LLM Gateway & SSE Streaming (`NOVA Chat`, `Playground`) | Planned |
| **Phase 4** | Hybrid RAG & Knowledge Bases (`NOVA Knowledge`, `pgvector`, S3/R2) | Planned |
| **Phase 5** | Agentic Workflows, Persistent Memory, MCP & Analytics (`NOVA Agents`, `Research`, `Memory`, `Connect`) | Planned |
| **Phase 6** | E2E Testing, Cost Optimization & Production Cloud Deployment (`v2.0.0`) | Planned |

## Additional Information

- **Contributing:** Follow GitHub Flow (`feat/*`, `fix/*`, `docs/*`, `chore/*` branches from `main`) and Conventional Commits; review [Developer Setup & Troubleshooting](docs/guides/DEVELOPMENT_SETUP.md) before opening a Pull Request.
- **Security Reporting:** Report vulnerabilities privately following [SECURITY.md](SECURITY.md); never open public issues containing secrets or exploit details.
- **Preserved Legacy V1:** Inspect the archived academic Flask application (`v1.0.0`) on [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) or tag [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0).
- **Licensing:** No open-source license file (`LICENSE`) has been selected or added to this repository yet; all rights remain reserved until an explicit license is chosen by the repository owner.
