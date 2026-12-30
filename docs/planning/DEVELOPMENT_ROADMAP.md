# Development Roadmap — NEO NOVA 2.0

Development follows a **deliverable-based, six-phase lifecycle** using **GitHub Flow** (`main` integration branch; original `v1.0.0` preserved immutable on `legacy/v1` and tag `v1.0.0`). No fixed calendar dates are assigned; each stage advances only after its exit criteria and CI gates pass.

```mermaid
flowchart LR
    P1["Phase 1: Planning & Audit\n(Completed)"] --> P2["Phase 2.1-2.5: Core Foundation & DB\n(Completed)"]
    P2 --> P26["Phase 2.6: Auth & User Isolation\n(Next Milestone)"]
    P26 --> P3["Phase 3: Multi-LLM & SSE\n(Planned)"]
    P3 --> P4["Phase 4: RAG & Knowledge\n(Planned)"]
    P4 --> P5["Phase 5: Agents, Memory & MCP\n(Planned)"]
    P5 --> P6["Phase 6: E2E & Prod Launch\n(Planned)"]
```

## Milestone Status Overview

| Phase / Stage | Status | Baseline / Reference |
| :--- | :--- | :--- |
| **Phase 1 — Planning, Research & Security Audit** | **Completed** | Technical audit, `main` + `legacy/v1` restructuring, and owner-confirmed legacy V1 remediation (`24 Dec 2026`). |
| **Phase 2.1 — System Architecture** | **Completed** | Approved planning, architecture, schema, API, and security documentation (`PR #2` `9dbb08c`). |
| **Phase 2.2 — Monorepo Foundation** | **Completed** | `.gitignore` secret hygiene, V1 runtime retirement from `main`, logo preservation, `apps/api` & `apps/web` scaffolds, DevContainer, and starter CI (`PR #2` `9dbb08c`). |
| **Phase 2.3 — Backend Foundation** | **Completed** | FastAPI `create_app()`, `pydantic-settings`, `structlog` redaction, pure ASGI `RequestContextMiddleware`, sanitized errors, `/api/v1/health`, `/api/v1/ready` (`PR #3` `093b09e`). |
| **Phase 2.4 — Frontend Foundation** | **Completed** *(Full manual browser soak unconfirmed)* | Next.js 16 workspace shell, warm dark/light theme, `/chat`, `/usage` foundation, `/settings` (General & Diagnostics), safe Markdown, `/api/health` proxy, and automated CI checks (`PR #4` `2eb0734`). |
| **Phase 2.5 — PostgreSQL Database Foundation** | **Completed & Validated** | Async SQLAlchemy 2 + `psycopg` v3 + Alembic (`20261228_0001`), 7 core & usage ledger tables, CI `postgres:16` tests (`PR #5` `58781e4`, `PR #6` `70eca02`), Neon dev DB with pooled runtime + direct migration + TLS `verify-full` + exported `PGSSLROOTCERT`, passing `alembic check`, and `/api/v1/ready` HTTP `200` `"ok"`. |
| **Phase 2.6 — Authentication & User Management** | **Next Milestone** | Auth tokens migration, Argon2id, JWT + rotating refresh tokens, CSRF, user-scoped CRUD APIs, `(auth)` UI routes, and cross-user isolation tests. |
| **Phase 3 — Conversational AI & Multi-LLM** | **Planned** | LiteLLM gateway, SSE streaming, routing/fallback, and live LLM cost telemetry. |
| **Phase 4 — RAG & Knowledge Intelligence** | **Planned** | S3/R2 document uploads, `pgvector` embeddings, hybrid retrieval + reranking, citations. |
| **Phase 5 — Agentic AI, Memory & MCP** | **Planned** | Bounded LangGraph workflows, Redis rate limits/cache, persistent memory, MCP tools, evals. |
| **Phase 6 — Testing, Optimization & Deployment** | **Planned** | Playwright E2E, load/security testing, cost reconciliation, production cloud hosting (`v2.0.0`). |

## Detailed Phase Breakdown

### Phase 1: Project Planning, Research & Security Audit *(Completed)*
- **Deliverables:** Technical audit, repository restructuring (`main` + `legacy/v1`), manual credential remediation guide, and owner confirmation of historical key revocation (`24 December 2026`).

### Phase 2: System Architecture & Core Application Foundation
- **2.1 Architecture & Standards (`docs/phase-2-architecture` — Completed):** Finalized planning, architecture, schema, API, and security baselines.
- **2.2 Monorepo Foundation (`chore/monorepo-foundation` — Completed, PR #2 `9dbb08c`):** Fixed `.gitignore` (`*.json` rule), retired v1 runtime files from `main`, preserved `N.jpg` at `apps/web/public/images/neo-nova-logo.jpg`, scaffolded `apps/api` & `apps/web`, added `.env.example`, DevContainer, and starter CI (Gitleaks + lint).
- **2.3 Backend Foundation (`feat/backend-foundation` — Completed, PR #3 `093b09e`):** Implemented FastAPI app factory, deterministic `pydantic-settings`, `structlog`, `X-Request-ID`, sanitized error handlers, DB-independent `/api/v1/health`, `/api/v1/ready`, and async Pytest suite.
- **2.4 Frontend Foundation (`feat/frontend-foundation` — Completed, PR #4 `2eb0734`):** Built Next.js App Router workspace shell, multi-tone dark/light theme, simplified sidebar (`Workspace -> Chat`, `/usage` foundation, `/settings` General & Diagnostics), centered welcome composer, safe Markdown, `/api/health` proxy, and automated CI checks (`eslint`, `tsc`, `npm run build`). *Known limitation: full post-refinement manual browser validation remains unconfirmed until full runtime soak.*
- **2.5 PostgreSQL Database Foundation (`feat/database-foundation`, `fix/database-ci` — Completed, PR #5 `58781e4` & PR #6 `70eca02`):** Implemented async SQLAlchemy 2 + `psycopg` v3 + Alembic migrations (`20261228_0001`), PostgreSQL 16 schema (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), bounded `/api/v1/ready` connectivity check, and CI `postgres:16` integration workflow; validated **development-only** Neon provisioning (`DATABASE_URL` pooled + `MIGRATION_DATABASE_URL` direct + TLS `verify-full` + exported `PGSSLROOTCERT` + `DB_READY_TIMEOUT_SECONDS=15.0` vs. `2.0` default), passing `alembic check`, and live `/api/v1/ready` HTTP `200` `"ok"`.
- **2.6 Authentication & User Management (*Next Milestone* — `feat/authentication`, `chore/ci-foundation`):** Add `refresh_tokens` / `auth_action_tokens` migration, Argon2id + JWT + rotating hashed refresh tokens + CSRF + ownership checks, `(auth)` frontend routes, user-level usage isolation and administrator-only cost visibility, end-to-end persistence verification, automated cross-user isolation tests, Docker build checks in CI, and synchronized documentation.
- **Phase 2 Exit Criteria:** FastAPI and Next.js integrate cleanly with PostgreSQL; authentication and migrations pass; cross-user isolation tests pass; CI is green; zero credentials committed.

### Phase 3: Conversational AI & Multi-LLM Integration (`NOVA Chat`, `NOVA Playground`)
- **Deliverables:** LiteLLM gateway (Gemini + Groq + fallback), SSE streaming `/api/v1/chat/*`, intelligent/manual model routing, auth & chat rate limiting, and LLM token/latency/retry/fallback cost telemetry feeding `/usage`.
- **Dependencies:** Phase 2 complete + rotated, API-restricted provider credentials.
- **Exit Criteria:** Streaming responses render safely in UI; provider failover on `429`/`5xx` passes automated tests.

### Phase 4: RAG & Knowledge Intelligence (`NOVA Knowledge`)
- **Deliverables:** S3-compatible document storage, async ingestion/chunking pipeline, `pgvector` embeddings + `tsvector` hybrid retrieval (RRF) + reranking, inline citation UI, RAG expenditure tracking (embeddings & reranking), and retrieval baseline evaluation.
- **Dependencies:** Phase 3 complete + `pgvector` enabled.
- **Exit Criteria:** Users upload documents into isolated KBs and receive citation-grounded answers with zero cross-user chunk leakage.

### Phase 5: Agentic AI, Memory & Advanced Integrations (`NOVA Agents`, `Research`, `Memory`, `Connect`, `Usage & Costs`)
- **Deliverables:** Bounded LangGraph orchestrator, web research tool, Redis caching & distributed rate limits, cross-thread persistent memory (surfaced via Settings), Langfuse/OpenTelemetry tracing, agent budgets, threshold enforcement & advanced monitoring in `/usage`, golden-dataset AI evals, optional P2 MCP & multimodal image input.
- **Dependencies:** Phase 4 complete + Redis provisioned.
- **Exit Criteria:** Agent tool routing stays within step/cost bounds; evaluation metrics meet baseline thresholds.

### Phase 6: Testing, Optimization & Production Deployment
- **Deliverables:** Playwright E2E suite, security/load testing, estimated vs. provider-billed reconciliation and production cost optimization, production GHCR images, separate production cloud & database provisioning, custom domain + HTTPS, and official release `v2.0.0`.
- **Dependencies:** Phase 5 complete.
- **Exit Criteria:** All P0/P1 regression, security, and staging soak checks pass on production-like infrastructure.
