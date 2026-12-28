# Development Roadmap — NEO NOVA 2.0

Development follows a **deliverable-based, six-phase lifecycle** using **GitHub Flow** (`main` integration branch; `legacy/v1` and `v1.0.0` preserved immutable). No fixed calendar dates are assigned; each phase advances only when its exit criteria pass.

```mermaid
flowchart LR
    P1["Phase 1: Planning & Security Audit"] --> P2["Phase 2: Architecture & Core Foundation"]
    P2 --> P3["Phase 3: Conversational AI & Multi-LLM"]
    P3 --> P4["Phase 4: RAG & Knowledge Intelligence"]
    P4 --> P5["Phase 5: Agentic AI, Memory & MCP"]
    P5 --> P6["Phase 6: Testing, Optimization & Launch"]
```

## Phase Breakdown

### Phase 1: Project Planning, Research & Security Audit
- **Deliverables:** Technical audit, repository restructuring (`main` + `legacy/v1`), manual credential remediation guide.
- **Exit Criteria:** `legacy/v1` & `v1.0.0` preserved; owner confirms historical key revocation prior to Phase 3 live AI keys.

### Phase 2: System Architecture & Core Application Foundation
- **Sub-Stages:**
  - **2.1 Architecture & Standards (`docs/phase-2-architecture`):** Finalize planning, architecture, schema, API, and security docs.
  - **2.2 Monorepo Foundation (`chore/monorepo-foundation`):** Fix `.gitignore` (`*.json` rule), retire v1 runtime files from `main`, migrate `N.jpg`, scaffold `apps/api` & `apps/web`, add `.env.example` and starter CI (Gitleaks + lint).
  - **2.3 Backend Foundation (`feat/backend-foundation`):** FastAPI app factory, `pydantic-settings`, `structlog`, `X-Request-ID`, error handlers, DB-independent `/api/v1/health`, `/api/v1/ready`, and initial `pytest` suite + CI.
  - **2.4 Frontend Foundation (`feat/frontend-foundation` — Merged PR #4 `2eb0734`):** Next.js App Router workspace shell, multi-tone dark/light theme, simplified sidebar (`Workspace -> Chat`, `/usage` Usage & Costs dashboard foundation, `/settings` General & Diagnostics), centered welcome composer, safe Markdown, typed `/api/health` client, and automated CI checks (`eslint`, `tsc`, `npm run build`).
  - **2.5 Database Integration (`feat/database-foundation`):** Async SQLAlchemy 2 + Psycopg 3 + Alembic async migrations, PostgreSQL 16 schema (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), bounded `/api/v1/ready` `SELECT 1` connectivity check, and isolated CI `postgres:16` service tests.
  - **2.6 Authentication & Core Integration (`feat/authentication`, `chore/ci-foundation`):** `refresh_tokens` / `auth_action_tokens` migration, Argon2id + JWT + rotating refresh tokens + CSRF + ownership checks, `(auth)` frontend routes, user-level usage isolation and administrator-only cost visibility, end-to-end persistence verification, automated cross-user isolation tests, Docker build checks in CI, and updated `README.md`.
- **Exit Criteria:** FastAPI and Next.js run and communicate; migrations work; cross-user isolation tests pass; CI is green; zero credentials committed.

### Phase 3: Conversational AI & Multi-LLM Integration (`NOVA Chat`, `NOVA Playground`)
- **Deliverables:** LiteLLM gateway (Gemini + Groq + fallback), SSE streaming `/api/v1/chat/*`, intelligent/manual model routing, auth & chat endpoint rate limiting, LLM token/latency/retry/fallback and cost telemetry feeding `/usage`.
- **Dependencies:** Phase 2 complete + rotated, API-restricted provider credentials.
- **Exit Criteria:** Streaming responses render safely in UI; provider failover on `429`/`5xx` passes automated tests.

### Phase 4: RAG & Knowledge Intelligence (`NOVA Knowledge`)
- **Deliverables:** S3-compatible document storage, async ingestion/chunking pipeline, `pgvector` embeddings + `tsvector` hybrid retrieval (RRF) + reranking, inline citation UI, RAG expenditure tracking (embeddings & reranking), retrieval baseline evaluation.
- **Dependencies:** Phase 3 complete + `pgvector` enabled.
- **Exit Criteria:** Users upload documents into isolated KBs and receive citation-grounded answers with no cross-user chunk leakage.

### Phase 5: Agentic AI, Memory & Advanced Integrations (`NOVA Agents`, `Research`, `Memory`, `Connect`, `Usage & Costs`)
- **Deliverables:** Bounded LangGraph orchestrator, web research tool, Redis caching & distributed rate limits, cross-thread persistent memory (surfaced via Settings), Langfuse/OpenTelemetry tracing, agent budgets, threshold enforcement & advanced monitoring in `/usage`, golden-dataset AI evals, optional P2 MCP & multimodal image input.
- **Dependencies:** Phase 4 complete + Redis provisioned.
- **Exit Criteria:** Agent tool routing stays within step/cost bounds; evaluation metrics meet baseline thresholds.

### Phase 6: Testing, Optimization & Production Deployment
- **Deliverables:** Playwright E2E suite, security/load testing, estimated vs. provider-billed reconciliation and production cost optimization, production GHCR images, cloud provisioning, custom domain + HTTPS, release `v2.0.0`.
- **Dependencies:** Phase 5 complete.
- **Exit Criteria:** All P0/P1 regression, security, and staging soak checks pass on production-like infrastructure.
