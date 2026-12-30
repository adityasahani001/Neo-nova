# Technology Stack — NEO NOVA 2.0

One preferred technology is standardized per architectural responsibility to prevent tool sprawl.

## 1. Stack Summary (Implemented vs. Planned)

| Layer | Selected Technology | Role | Status / Phase |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript (`strict`), Tailwind CSS `4.3.5`, Lucide React | Responsive workspace, server/client boundaries, accessible UI primitives | **Implemented** (Phase 2.4) |
| **Safe Rendering** | `react-markdown`, `remark-gfm`, `rehype-sanitize` | XSS-safe Markdown & code rendering (raw HTML and remote images disabled) | **Implemented** (Phase 2.4) |
| **Backend API** | Python `3.12`, FastAPI, Pydantic v2, `pydantic-settings` | Async REST/SSE APIs, deterministic env loading, request sanitization | **Implemented** (Phase 2.3) |
| **Data Access** | Asynchronous SQLAlchemy `2.x`, `psycopg` (v3 async), Alembic | Non-blocking PostgreSQL queries & versioned schema migrations | **Implemented** (Phase 2.5) |
| **Primary Database** | PostgreSQL `16` (`pgvector` deferred to Phase 4) | Users, preferences, conversations, messages, model pricing, usage ledger, budgets | **Implemented** (Phase 2.5; Neon dev & CI `postgres:16`) |
| **Logging** | `structlog` | Structured JSON/console logs with `X-Request-ID` correlation & secret scrubbing | **Implemented** (Phase 2.3, hardened 2.5) |
| **Testing & Quality** | `pytest`, `pytest-asyncio`, `httpx`, `ruff`, ESLint `9`, `tsc`, Playwright (P6) | Unit, async API, PostgreSQL constraint integration tests, lint, typecheck, and E2E gates | **Implemented** (P2.2–2.5); Playwright **Planned** (P6) |
| **Package Managers** | `uv` (`pyproject.toml` + `uv.lock`), `npm` (`package.json` + `package-lock.json`) | Deterministic, reproducible dependency resolution (`uv sync --locked`, `npm ci`) | **Implemented** (Phase 2.2+) |
| **Security & Auth** | `pwdlib[argon2]`, `PyJWT` | Argon2id password hashing, short-lived JWT access tokens, hashed refresh rotation | **Planned** (Phase 2.6 — Next Milestone) |
| **LLM Gateway & Streaming** | LiteLLM + Server-Sent Events (SSE) | Unified Gemini, Groq, and multi-provider routing + fallback | **Planned** (Phase 3) |
| **Object Storage** | S3-compatible storage (Cloudflare R2 / Azure Blob) | Raw uploaded document storage outside PostgreSQL | **Planned** (Phase 4) |
| **Agent & Memory Engine** | LangGraph, Redis | Stateful cyclic workflows, distributed rate limiting & caching | **Planned** (Phase 5; Redis earlier if needed) |
| **MCP & Observability** | Official `mcp` Python SDK, OpenTelemetry, Langfuse, custom/RAG evals | External tool protocol, LLM tracing, RAG evaluation | **Planned** (Phase 5) |
| **CI/CD & Containers** | GitHub Actions, Docker, Docker Compose, GHCR, Gitleaks | Secret scanning, CI checks, portable container images | **CI Implemented** (Phase 2.2–2.5); Prod Containers **Planned** (Phase 6) |

## 2. Runtime & Dependency Policies

1. **Node.js LTS Standardization:**
   - Standardize development (`.nvmrc`, `.devcontainer/devcontainer.json`), GitHub Actions CI, and future production Docker images on **Node.js 22 LTS** (`>=22.0.0 <23.0.0` in `apps/web/package.json`).
2. **Python Version & Lockfiles:**
   - Standardize on **Python 3.12** (`requires-python = ">=3.12,<3.13"`).
   - Commit `apps/api/uv.lock` and `apps/web/package-lock.json`; install reproducibly with `uv sync --locked`, `uv run --locked`, and `npm ci`.
   - Legacy `requirements.txt` remains archived on `legacy/v1`.
3. **Async Database Driver Justification:**
   - Use **asynchronous SQLAlchemy 2.x with `psycopg` v3** so FastAPI handlers never block the event loop and stay compatible with future SSE streaming and LangGraph checkpointing.
4. **GitHub Codespaces & Native Authoring:**
   - GitHub Codespaces (`Ubuntu 24.04`) runs `Python 3.12`, `Node.js 22`, `uv`, and `npm` with private ports `3000` and `8000` when local workstations restrict unsigned binaries or lack Docker/WSL 2. See [Developer Setup & Troubleshooting](../guides/DEVELOPMENT_SETUP.md).
