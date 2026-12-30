<div align="center">
  <img src="apps/web/public/images/neo-nova-logo.jpg" alt="NEO NOVA logo" width="112" />
  <h1>NEO NOVA 2.0</h1>
  <p><strong>Agentic AI &amp; Knowledge Intelligence Platform</strong></p>
  <p><em>Reason. Retrieve. Remember. Act.</em></p>
  <p>
    A production-oriented modular monolith evolving from an academic chatbot into a secure, cloud-deployed AI workspace built with Next.js, FastAPI, and async PostgreSQL.
  </p>
  <p>
    <img src="https://img.shields.io/badge/Phase_2.5-Completed-A3B899?style=flat-square&labelColor=26211F" alt="Phase 2.5 Completed" />
    <img src="https://img.shields.io/badge/Next-Phase_2.6_Auth-F2B8C6?style=flat-square&labelColor=26211F" alt="Next Milestone Phase 2.6 Auth" />
    <img src="https://img.shields.io/badge/Python-3.12-E8C77B?style=flat-square&labelColor=26211F" alt="Python 3.12" />
    <img src="https://img.shields.io/badge/FastAPI-ASGI-A3B899?style=flat-square&labelColor=26211F" alt="FastAPI ASGI" />
    <img src="https://img.shields.io/badge/Next.js-16_App_Router-FAF7F2?style=flat-square&labelColor=26211F" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/PostgreSQL-16_Async-F2B8C6?style=flat-square&labelColor=26211F" alt="PostgreSQL 16" />
    <img src="https://img.shields.io/badge/Node.js-22_LTS-E8C77B?style=flat-square&labelColor=26211F" alt="Node.js 22 LTS" />
  </p>
</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Platform Capabilities](#platform-capabilities)
- [Current Development Status](#current-development-status)
- [System Architecture](#system-architecture)
- [Target AI Platform Architecture](#target-ai-platform-architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [Development Roadmap](#development-roadmap)
- [Documentation Navigation](#documentation-navigation)
- [Security and Responsible AI](#security-and-responsible-ai)
- [Author and Acknowledgements](#author-and-acknowledgements)

---

## Project Overview

**NEO NOVA 2.0** is the clean architectural rebuild of the original NEO NOVA `v1.0.0` academic chatbot into an **Agentic AI and Knowledge Intelligence Platform** engineered for security, observability, and incremental scalability.

Rather than modifying the legacy Flask prototype in place, NEO NOVA 2.0 adopts a **modular monolith** architecture:

- **Preserved Origin (`v1.0.0`):** The original academic Flask, Dialogflow v2, Gemini, and Custom Search project remains archived untouched on [`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) and tag [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0).
- **Clean Rebuild on `main`:** V2 separates a warm, accessible **Next.js App Router** frontend (`apps/web`) from an asynchronous **FastAPI + PostgreSQL 16** backend (`apps/api`) with strict server-only credential boundaries, pure ASGI observability, and transactional database integrity.
- **Explicit Implementation Boundaries:** Core platform infrastructure, UI shell, database schemas, migrations, and readiness probes are **implemented and validated** through Phase 2.5, while authentication, live LLM streaming, RAG, persistent memory, and agentic tools are clearly staged for Phases 2.6 through 6.

## Platform Capabilities

| Module / Capability | State | Current Behavior & Future Scope |
| :--- | :--- | :--- |
| **Core Backend & Probes** | **Implemented** (Phase 2.3–2.5) | FastAPI `create_app()` factory, deterministic `.env` config, pure ASGI `RequestContextMiddleware` (`X-Request-ID`, security headers), `structlog` DSN/token redaction, sanitized errors, DB-free `/api/v1/health`, and DB-aware `/api/v1/ready`. |
| **AI Workspace UI** | **Implemented** (Phase 2.4 Preview) | Responsive Next.js 16 shell (`/chat`, `/chat/[id]` preview fixtures, `/usage` foundation, `/settings` General & Diagnostics), warm Charcoal/Pink/Gold dark & light themes, XSS-safe Markdown rendering, and same-origin `/api/health` proxy. *(No live AI or auth endpoints yet; prompt submission keeps local drafts with a preview notice.)* |
| **PostgreSQL & Ledger Core** | **Implemented** (Phase 2.5) | Async SQLAlchemy 2 + `psycopg` v3 + Alembic (`20261228_0001`), 7 ORM entities (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), composite ownership FKs, exact `Decimal` / `NUMERIC` checks, and `pg_advisory_xact_lock` pricing versioning. |
| **Auth & Persistence APIs** | **Next Milestone** (Phase 2.6) | Argon2id password hashing, short-lived JWT + rotating hashed refresh tokens, CSRF protection, `/api/v1/auth/*`, `/api/v1/users/me/*`, `/api/v1/conversations/*`, and cross-user isolation tests. |
| **NOVA Chat & Playground** | **Planned** (Phase 3) | LiteLLM multi-provider gateway (Gemini, Groq, fallback routing), SSE token streaming, and live cost/latency telemetry. |
| **NOVA Knowledge** | **Planned** (Phase 4) | S3/R2 document ingestion, `pgvector` + `tsvector` hybrid RAG (RRF), reranking, and inline citations. |
| **NOVA Agents, Research, Memory & Connect** | **Planned** (Phase 5) | Bounded LangGraph orchestration, web synthesis, cross-thread memory, Redis rate limiting, MCP tools, Langfuse tracing, and `/usage` budget enforcement. |

## Current Development Status

| Milestone | Status | Verified Evidence & Boundaries |
| :--- | :--- | :--- |
| **Phase 1 — Audit & Security Remediation** | **Completed** | Repo restructured (`main` + `legacy/v1` / `v1.0.0`); legacy V1 credential revocation, Search `CX`, and GCP billing reviews **owner-confirmed 24 December 2026** ([Remediation Tracker](docs/security/SECURITY_REMEDIATION.md)). |
| **Phases 2.1 – 2.3 — Docs, Monorepo & Core API** | **Completed** | Architecture specs, `.gitignore` secret rules, DevContainer, FastAPI foundation, and CI merged (`PR #2` `9dbb08c`, `PR #3` `093b09e`). |
| **Phase 2.4 — Frontend Workspace** | **Completed** | Workspace shell, `/usage`, `/settings`, and automated frontend CI checks merged (`PR #4` `2eb0734`). *(Full post-refinement manual browser validation remains unconfirmed until full runtime soak.)* |
| **Phase 2.5 — PostgreSQL Database Foundation** | **Completed & Validated** | Async DB foundation merged via `PR #5` (`58781e4`) and CI stabilization merged via `PR #6` (`70eca02`, `postgres:16` service container). **Development-only** Neon PostgreSQL validated with pooled `DATABASE_URL`, direct `MIGRATION_DATABASE_URL`, TLS `verify-full` + exported `PGSSLROOTCERT`, `DB_READY_TIMEOUT_SECONDS=15.0` (app default `2.0`), migration `20261228_0001`, passing `alembic check`, and fresh `/api/v1/ready` HTTP `200` (`"database": "ok"`). |
| **Phase 2.6 — Auth & User Management** | **Next Milestone** | Auth token migrations, session lifecycle, CSRF protection, and user-owned CRUD endpoints. |

## System Architecture

NEO NOVA 2.0 isolates browser traffic from backend internals using a server-side Next.js proxy and separates pooled async application queries from direct unpooled Alembic DDL migrations.

![NEO NOVA 2.0 Current Implemented System Architecture](docs/assets/diagrams/current-architecture.svg)

### Current Backend Request Lifecycle

Every request traverses Starlette's outer `RequestContextMiddleware` before `CORSMiddleware` and FastAPI routing, ensuring `X-Request-ID`, security headers, timing logs, and error sanitization apply consistently—even on `404`, `422`, `500`, and `503` responses:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': '#191817', 'primaryColor': '#332B28', 'primaryTextColor': '#FAF7F2', 'primaryBorderColor': '#433A35', 'lineColor': '#A69B92', 'actorBkg': '#332B28', 'actorBorder': '#A3B899', 'actorTextColor': '#FAF7F2', 'noteBkgColor': '#26211F', 'noteBorderColor': '#E8C77B', 'noteTextColor': '#FAF7F2'}}}%%
sequenceDiagram
    participant Caller as Client / Next.js Proxy
    participant ReqMW as RequestContextMiddleware
    participant CORS as CORSMiddleware
    participant App as FastAPI Router & Handlers
    participant PG as PostgreSQL 16 (Neon Dev / CI)

    Caller->>ReqMW: HTTP Request (optional X-Request-ID)
    ReqMW->>ReqMW: Validate X-Request-ID regex or generate UUID hex
    ReqMW->>CORS: Bind structlog contextvars + start timer
    CORS->>App: Enforce CORS_ORIGINS allowlist
    alt GET /api/v1/health
        App-->>CORS: 200 OK (DB-independent liveness)
    else GET /api/v1/ready
        App->>PG: SELECT 1 (bounded by DB_READY_TIMEOUT_SECONDS)
        alt Connected within timeout (or DB optional in dev/test)
            PG-->>App: 1
            App-->>CORS: 200 Ready (database: ok or not_configured)
        else Unreachable, TimeoutError, or Required DB Missing
            App-->>CORS: 503 Not Ready (database: not_ready)
        end
    else Unhandled / Validation Error
        App-->>CORS: Sanitized ErrorResponse + mirrored 500 CORS
    end
    CORS-->>ReqMW: Response
    ReqMW-->>Caller: Inject X-Request-ID, Security Headers, Cache-Control: no-store
    ReqMW->>ReqMW: Emit redacted request log & clear contextvars
```

For full `lifespan` startup/disposal and DB connectivity diagrams, see [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) and [API Contracts](docs/architecture/API_CONTRACTS.md).

## Target AI Platform Architecture

NEO NOVA 2.0 expands incrementally inside the existing modular monolith boundaries—moving from **Implemented (Phase 2.5)** through **Auth & User Isolation (Phase 2.6)** to **Multi-LLM, RAG, Agents & Observability (Phases 3–5)**:

![NEO NOVA 2.0 Target Agentic AI Platform Architecture](docs/assets/diagrams/target-architecture.svg)

## Technology Stack

Every dependency serves a concrete architectural constraint (async non-blocking I/O, exact decimal accounting, XSS safety, or reproducible locked environments):

| Layer | Technologies | Technical Rationale |
| :--- | :--- | :--- |
| **Frontend** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind CSS `4.3.5`, Lucide React | Clear server/client boundaries, same-origin API proxy, accessible responsive primitives, custom warm design tokens, and safe Markdown (`react-markdown`, `remark-gfm`, `rehype-sanitize` disabling raw HTML/images). |
| **Backend** | Python `3.12`, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `structlog` | Async ASGI execution compatible with future SSE streaming, deterministic `.env` precedence (`OS > root > apps/api > defaults`), strict schema validation, and recursive secret/DSN redaction. |
| **Database** | PostgreSQL `16`, SQLAlchemy `2.x` (async), `psycopg` v3, Alembic | Non-blocking queries, `Decimal`/`NUMERIC` cost precision, composite ownership foreign keys, advisory locking for historical pricing, explicit unpooled migrations, and clean Phase 4 `pgvector` upgrade path. |
| **Dev, CI & Security** | GitHub Codespaces (`Ubuntu 24.04`), `uv` (`uv.lock`), `npm` (`package-lock.json`), GitHub Actions, Gitleaks, Ruff, Pytest, ESLint, `tsc` | Reproducible locked builds across Codespaces and CI, automated Gitleaks secret scanning, TLS `verify-full` guards, and isolated `postgres:16` CI integration suites. |
| **Planned AI (Phases 3–5)** | LiteLLM, `pgvector`, Redis, S3 / Cloudflare R2, LangGraph, MCP SDK, Langfuse / OpenTelemetry | Multi-provider LLM failover, hybrid retrieval, stateful bounded agents, distributed throttling, and eval observability introduced cleanly in later phases. |

## Repository Structure

```text
Neo-nova/
├── .devcontainer/devcontainer.json             # Ubuntu 24.04 + Python 3.12 + Node 22 LTS + uv + npm
├── .github/workflows/ci.yml                    # Gitleaks secret scan + backend (postgres:16) & frontend CI
├── .env.example                                # Non-secret environment template
├── apps/
│   ├── api/                                    # FastAPI modular monolith & async PostgreSQL layer
│   │   ├── alembic/                            # Async Alembic runner & 20261228_0001 initial schema
│   │   ├── src/neonova_api/
│   │   │   ├── api/v1/                         # Versioned router (/health, /ready)
│   │   │   ├── core/                           # config.py, logging.py, middleware.py, exceptions.py
│   │   │   ├── db/                             # base.py, session.py, dependencies.py, monetary.py, pricing.py
│   │   │   ├── models/                         # user.py, conversation.py, usage.py (7 ORM entities)
│   │   │   ├── schemas/                        # health.py, errors.py
│   │   │   └── main.py                         # create_app() factory & lifespan lifecycle
│   │   ├── tests/                              # DB-free unit suite + isolated Postgres integration suite
│   │   ├── pyproject.toml
│   │   └── uv.lock
│   └── web/                                    # Next.js 16 App Router workspace
│       ├── public/images/neo-nova-logo.jpg     # Preserved brand logo asset
│       ├── src/
│       │   ├── app/                            # /(workspace)/{chat,settings,usage}, /api/health, globals.css
│       │   ├── components/                     # branding/, chat/, layout/, settings/, status/, usage/, ui/
│       │   ├── context/                        # Theme, Health, WorkspacePreferences, ChatDraft providers
│       │   ├── lib/                            # api/health.ts, data/ fixtures & modules, utils.ts
│       │   └── types/                          # chat.ts, health.ts, usage.ts, workspace.ts
│       ├── package.json
│       └── package-lock.json
├── docs/
│   ├── README.md                               # Central documentation hub
│   ├── assets/diagrams/                        # GitHub-compatible warm-themed architecture SVGs
│   ├── guides/                                 # DEVELOPMENT_SETUP.md, DATABASE_SETUP.md
│   ├── architecture/                           # SYSTEM_ARCHITECTURE.md, DATABASE_SCHEMA.md, API_CONTRACTS.md
│   ├── planning/                               # DEVELOPMENT_ROADMAP.md, PRODUCT_REQUIREMENTS.md, TECH_STACK.md, CLOUD_STRATEGY.md
│   └── security/                               # SECURITY_ARCHITECTURE.md, SECURITY_REMEDIATION.md
├── CHANGELOG.md                                # Verified milestone history
├── README.md                                   # Project landing page
└── SECURITY.md                                 # Vulnerability reporting policy
```

## Quick Start

> For workspace discovery (`git rev-parse --show-toplevel`), Codespaces details, Neon dev variables, and the 8-scenario troubleshooting matrix, follow the **[Developer Setup Guide](docs/guides/DEVELOPMENT_SETUP.md)** and **[Database Setup Guide](docs/guides/DATABASE_SETUP.md)**.

### 1. Prerequisites & Environment

- **Required Runtimes:** Python `3.12`, Node.js `22` LTS, `uv`, and `npm` (pre-installed in GitHub Codespaces via `.devcontainer/devcontainer.json`).
- **Configure Environment:** Copy `.env.example` to `.env` (never commit real secrets). When connecting to TLS-verified PostgreSQL (`DB_SSL_MODE=verify-full`), export `PGSSLROOTCERT` in your shell/Codespaces environment because `psycopg` reads it from OS env rather than `.env`:

```bash
cp .env.example .env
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

## Development Roadmap

NEO NOVA 2.0 follows a **deliverable-based six-phase lifecycle** on `main` (each stage merges only after tests and CI gates pass):

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': '#191817', 'primaryTextColor': '#FAF7F2', 'lineColor': '#A69B92'}}}%%
flowchart LR
    P1["Phase 1: Planning & Audit<br/>(Completed)"]:::done --> P2["Phase 2.1 - 2.5: Core & DB<br/>(Completed)"]:::done
    P2 --> P26["Phase 2.6: Auth & Isolation<br/>(Next Milestone)"]:::next
    P26 --> P3["Phase 3: Multi-LLM & SSE<br/>(Planned)"]:::planned
    P3 --> P4["Phase 4: RAG & Knowledge<br/>(Planned)"]:::planned
    P4 --> P5["Phase 5: Agents, Memory & MCP<br/>(Planned)"]:::planned
    P5 --> P6["Phase 6: E2E & Prod Launch<br/>(Planned)"]:::planned

    classDef done fill:#26211F,stroke:#A3B899,stroke-width:2px,color:#FAF7F2
    classDef next fill:#392C2E,stroke:#F2B8C6,stroke-width:2.5px,color:#FAF7F2
    classDef planned fill:#332B28,stroke:#E8C77B,stroke-width:1.5px,stroke-dasharray:5 3,color:#FAF7F2
```

| Phase | Deliverables | Status |
| :--- | :--- | :--- |
| **Phase 1** | Technical Audit, Repo Restructuring (`main` + `legacy/v1`), Remediation (`24 Dec 2026` owner-confirmed) | **Completed** |
| **Phases 2.1 – 2.3** | System Architecture Docs, Monorepo Foundation (`PR #2`), FastAPI Core API (`PR #3`) | **Completed** |
| **Phase 2.4** | Next.js 16 Warm UI Shell, `/usage`, `/settings`, Same-Origin Proxy (`PR #4`) | **Completed** *(Full manual browser soak unconfirmed)* |
| **Phase 2.5** | PostgreSQL 16 Schema (`20261228_0001`), Async DB, Neon Dev + CI (`PR #5`, `PR #6`) | **Completed & Validated** |
| **Phase 2.6** | Auth (`Argon2id`, JWT + Rotating Refresh Tokens), CSRF, User-Scoped CRUD & Isolation Tests | **Next Milestone** |
| **Phases 3 – 6** | Multi-LLM Streaming -> Hybrid RAG (`pgvector`) -> LangGraph Agents/MCP -> E2E & Cloud Launch (`v2.0.0`) | **Planned** |

See [Development Roadmap](docs/planning/DEVELOPMENT_ROADMAP.md) and [Changelog](CHANGELOG.md) for complete phase exit criteria and PR references.

## Documentation Navigation

Explore the full documentation hub at **[docs/README.md](docs/README.md)**:

| Area | Guide / Specification | Focus |
| :--- | :--- | :--- |
| **Setup & Ops** | [Developer Setup & Troubleshooting](docs/guides/DEVELOPMENT_SETUP.md) | Checkout, Codespaces, locked installs, tests, GitHub Flow, 8 troubleshooting cases |
| **Database Ops** | [Database Setup & Operations](docs/guides/DATABASE_SETUP.md) | Neon dev setup, pooled vs. direct URLs, `PGSSLROOTCERT`, `DB_READY_TIMEOUT_SECONDS=15.0`, Alembic |
| **Architecture** | [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) | Modular monolith boundaries, 5 Mermaid lifecycle/connectivity/target diagrams |
| **Data Model** | [Database Schema](docs/architecture/DATABASE_SCHEMA.md) | 7-entity ER diagram, monetary `Decimal`/`NUMERIC` guards, composite FKs |
| **API Specs** | [API Contracts](docs/architecture/API_CONTRACTS.md) | Live `/health`, `/ready`, `/api/health` contracts, error envelopes, planned P2.6+ routes |
| **Security** | [Security Architecture](docs/security/SECURITY_ARCHITECTURE.md) • [Remediation](docs/security/SECURITY_REMEDIATION.md) • [Policy](SECURITY.md) | Trust boundaries, TLS, redaction, V1 remediation record, disclosure process |
| **Planning** | [Roadmap](docs/planning/DEVELOPMENT_ROADMAP.md) • [Requirements](docs/planning/PRODUCT_REQUIREMENTS.md) • [Tech Stack](docs/planning/TECH_STACK.md) • [Cloud Strategy](docs/planning/CLOUD_STRATEGY.md) | Deliverable lifecycle, FR/NFR matrix, stack choices, dev/CI/prod separation |

## Security and Responsible AI

- **Implemented Controls (Phases 2.2–2.5):** Targeted `.gitignore` credential exclusions paired with Gitleaks PR scanning (`secret-scan`), `verify-full` PostgreSQL TLS enforcement in protected environments, pure ASGI security response headers (`nosniff`, `DENY`, `no-store`), strict `CORS_ORIGINS` allowlists with `500` parity, recursive `structlog` DSN/token scrubbing, `UvicornExceptionFilter` traceback suppression, XSS-safe Markdown sanitization, and composite database ownership foreign keys.
- **Planned Safeguards (Phases 2.6–5):** Rotating hashed refresh tokens with reuse detection, cross-user `404` authorization tests, prompt-injection delimiting around untrusted RAG chunks, bounded LangGraph step/budget caps, and secret-free usage telemetry (`event_metadata`).
- **Disclosure & Scope:** Automated tests and CI secret scanning verify implemented controls, while full penetration testing and authentication endpoints remain ahead in Phases 2.6 and 6. Report vulnerabilities privately via [SECURITY.md](SECURITY.md).

## Author and Acknowledgements

- **Creator & Maintainer:** **Aditya Sahani** ([`@adityasahani001`](https://github.com/adityasahani001))
- **Origin Baseline:** Built atop the lessons and preserved foundation of NEO NOVA `v1.0.0` ([`legacy/v1`](https://github.com/adityasahani001/Neo-nova/tree/legacy/v1) / tag [`v1.0.0`](https://github.com/adityasahani001/Neo-nova/releases/tag/v1.0.0)).
- **License Status:** No open-source license file (`LICENSE`) is currently present in this repository; all rights remain reserved until an explicit license is added by the repository owner.
