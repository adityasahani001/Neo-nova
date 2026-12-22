# Product Requirements Document â€” NEO NOVA 2.0

**Tagline:** *Reason. Retrieve. Remember. Act.*
**Target Release:** `v2.0.0` (built on `main`; academic `v1.0.0` preserved on `legacy/v1` and tag `v1.0.0`)

## 1. Product Vision & Long-Term Workspace Modules

NEO NOVA 2.0 transforms the v1.0.0 academic chatbot into a production-oriented **Agentic AI and Knowledge Intelligence Platform** structured as a modular monolith:

| Module | Purpose | Target Phase |
| :--- | :--- | :--- |
| **NOVA Chat** | Workspace shell, persistent threads, multi-LLM streaming chat | Phase 2 (shell/persistence), Phase 3 (live AI) |
| **NOVA Playground** | Model selection, prompt experimentation, routing controls | Phase 3 |
| **NOVA Knowledge** | Document ingestion, personal knowledge bases, hybrid RAG & citations | Phase 4 |
| **NOVA Research** | Real-time web research and multi-source synthesis | Phase 5 |
| **NOVA Agents** | Stateful LangGraph workflows and structured tool execution | Phase 5 |
| **NOVA Memory** | Persistent cross-thread user context and summarization | Phase 5 |
| **NOVA Connect** | Model Context Protocol (MCP) external tool integrations | Phase 5 |
| **NOVA Analytics** | Token consumption, latency, cost tracking, and AI evaluation | Phase 5 |

## 2. Functional Requirements

Priorities: **P0** (mandatory for initial v2.0 release), **P1** (high-priority enhancement), **P2** (optional / post-core).

| ID | Requirement | Priority | Phase | Measurable Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Secure user authentication & session lifecycle | **P0** | Phase 2 | Argon2id hashing, short-lived JWT access + rotating hashed refresh tokens in `HttpOnly`/`Secure` cookies, CSRF check, auth rate limits, and email verification + password recovery enforced before public signup opens. |
| **FR-02** | Responsive AI workspace UI | **P0** | Phase 2 | Desktop + mobile layout (`>=375px`), dark/light theme, collapsible thread sidebar, accessible keyboard navigation, sanitized Markdown rendering. |
| **FR-03** | Persistent conversation & message management | **P0** | Phase 2 | Create, list, rename, soft-delete conversations and persist messages in PostgreSQL; reload restores full thread history. |
| **FR-04** | User preferences management | **P0** | Phase 2 | Authenticated users read/update theme and UI settings via `/api/v1/users/me/preferences`. |
| **FR-05** | Multi-LLM integration & intelligent routing | **P0** | Phase 3 | LiteLLM gateway supporting `>=2` providers (e.g., Gemini, Groq), manual model picker + `Auto` routing with automatic fallback on `429`/`5xx`. |
| **FR-06** | Real-time streaming responses | **P0** | Phase 3 | SSE endpoint streams incremental tokens to UI with clean abort handling. |
| **FR-07** | Document upload & knowledge bases | **P0** | Phase 4 | Upload validated files (PDF/TXT/MD) into user-owned collections stored in S3-compatible storage and indexed into `pgvector`. |
| **FR-08** | Baseline & hybrid RAG with citations | **P0/P1** | Phase 4 | Vector similarity (`pgvector`) in P0 + `tsvector` RRF hybrid search & reranking in P1; answers include source document/chunk citations. |
| **FR-09** | Agentic workflows & web research | **P1** | Phase 5 | Bounded LangGraph state machine routes between direct chat, RAG, and real-time web research/tool calling (`max_steps <= 4`). |
| **FR-10** | Persistent cross-thread memory | **P1** | Phase 5 | Rolling conversation summary + long-term memory records scoped to `user_id`. |
| **FR-11** | Redis caching & distributed rate limiting | **P0/P1** | Phase 5 (or P3) | Redis-backed sliding-window throttling returning HTTP `429` and embedding/response caching. |
| **FR-12** | Token/cost analytics & AI evaluation | **P1** | Phase 5 | Per-turn token/latency/cost logs, Langfuse/OpenTelemetry traces, and golden-dataset RAG evaluation checks. |
| **FR-13** | MCP external tool integrations | **P2** | Phase 5 | Allowlisted read/query MCP tool connectors executed with strict timeouts. |
| **FR-14** | Multimodal intelligence | **P2** | Phase 5 | Optional image input routed to vision-capable models with strict MIME/size checks. |

## 3. Non-Functional Requirements

| ID | Requirement | Priority | Measurable Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Security & user-level data isolation | **P0** | Zero committed secrets; automated tests confirm cross-user conversation/message access returns `404`; parameterized queries and XSS sanitization enforced. |
| **NFR-02** | Maintainability & reproducible builds | **P0** | Modular monolith boundaries; `uv.lock` and `package-lock.json` committed; `ruff`, `eslint`, `tsc --noEmit`, and `pytest` pass in CI. |
| **NFR-03** | Reliability & probe separation | **P0** | Liveness (`/api/v1/health`) succeeds without DB dependency; readiness (`/api/v1/ready`) returns `503` when DB is unavailable; external AI calls use bounded timeouts and fallbacks. |
| **NFR-04** | Infrastructure portability | **P0** | Standard FastAPI/Next.js apps runnable natively via `uv`/`npm` locally (Docker optional in dev) and containerized via Docker for CI/cloud deployment. |
| **NFR-05** | Scalability & latency | **P1** | Stateless async API workers backed by PostgreSQL and Redis; non-LLM API routes P95 `<200ms`. |
| **NFR-06** | Structured observability | **P0** | JSON structured logs with `X-Request-ID` correlation, secret/token redaction, and sanitized client error envelopes. |
