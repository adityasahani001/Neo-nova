# Technology Stack — NEO NOVA 2.0

One preferred technology is standardized per architectural responsibility to prevent tool sprawl.

## 1. Approved Stack Summary

| Layer | Selected Technology | Role | Adoption Phase |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript (`strict`), Tailwind CSS, shadcn/ui, Lucide React | Responsive workspace, SSR/client boundaries, accessible UI primitives | Phase 2 |
| **Safe Rendering** | `react-markdown`, `remark-gfm`, `rehype-sanitize` | XSS-safe Markdown & code rendering (replaces `innerHTML` regex parser) | Phase 2 |
| **Backend API** | Python 3.12, FastAPI, Pydantic v2, `pydantic-settings` | Async REST/SSE APIs, typed validation, startup env verification | Phase 2 |
| **Data Access** | Asynchronous SQLAlchemy 2.x, `psycopg` (v3 async), Alembic | Non-blocking PostgreSQL queries & versioned schema migrations | Phase 2 |
| **Primary Database** | PostgreSQL 16+ (`pgvector` extension enabled for Phase 4) | Users, auth tokens, conversations, messages, future vectors & FTS | Phase 2 (core), Phase 4 (`pgvector`) |
| **Security & Auth** | `pwdlib[argon2]`, `PyJWT` | Argon2id password hashing, short-lived JWT access tokens, hashed refresh rotation | Phase 2 |
| **Logging** | `structlog` | Structured JSON logs with `X-Request-ID` correlation | Phase 2 |
| **Testing & Quality** | `pytest`, `pytest-asyncio`, `httpx`, `ruff`, ESLint, `tsc`, Playwright (P6) | Unit, async API, cross-user authz, lint, typecheck, and E2E gates | Phase 2 (core), Phase 6 (E2E) |
| **Package Managers** | `uv` (`pyproject.toml` + `uv.lock`), `npm` (`package.json` + `package-lock.json`) | Deterministic, reproducible dependency resolution | Phase 2 |
| **LLM Gateway & Streaming** | LiteLLM + Server-Sent Events (SSE) | Unified Gemini, Groq, and multi-provider routing + fallback | Phase 3 |
| **Object Storage** | S3-compatible storage (Cloudflare R2 / Azure Blob) | Raw uploaded document storage outside PostgreSQL | Phase 4 |
| **Agent & Memory Engine** | LangGraph, Redis | Stateful cyclic workflows, distributed rate limiting & caching | Phase 5 (Redis earlier if needed) |
| **MCP & Observability** | Official `mcp` Python SDK, OpenTelemetry, Langfuse, Ragas/custom eval | External tool protocol, LLM tracing, RAG evaluation | Phase 5 |
| **CI/CD & Containers** | GitHub Actions, Docker, Docker Compose, GHCR, Gitleaks | Incremental CI checks, secret scanning, portable container images | Phase 2 (CI), Phase 6 (Prod) |

## 2. Runtime & Dependency Policies

1. **Node.js LTS Standardization:**
   - Standardize local development, GitHub Actions CI, and production Docker images on a **supported Node.js LTS release (Node 22 LTS)** via `.nvmrc` / `package.json` `engines` and `node:22-alpine`.
   - *Local Environment Note:* The current Windows workstation runs `Node v26.13.1`; before Phase 2.4 package installation, align or verify Next.js/native build compatibility against the standardized LTS baseline.
2. **Python Version & Lockfiles:**
   - Standardize on **Python 3.12** (`requires-python = ">=3.12,<3.13"`).
   - Commit `apps/api/uv.lock` and `apps/web/package-lock.json`; CI must install exclusively with `uv sync --frozen` and `npm ci`.
   - Legacy `requirements.txt` is retired with `legacy/v1`.
3. **Async Database Driver Justification:**
   - Use **asynchronous SQLAlchemy 2.x with `psycopg` v3** so FastAPI request handlers never block the event loop and remain directly compatible with Phase 3–5 SSE streaming and LangGraph PostgreSQL checkpointing.
4. **Native Local Dev Without Docker:**
   - Docker and Docker Compose remain **optional for initial native local development** (run `uv run uvicorn` and `npm run dev` directly) while WSL 2 / Docker Desktop availability is unresolved; Dockerfiles are still validated in GitHub Actions CI.
