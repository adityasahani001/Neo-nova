# System Architecture — NEO NOVA 2.0

This document describes the architecture of **NEO NOVA 2.0** as implemented through **Phase 2.5**, clearly separated from upcoming **Phase 2.6** and **Phases 3–5** capabilities. All implemented flows map directly to `apps/api/` and `apps/web/`.

## 1. Architectural Principles & Modular Monolith Design

- **Modular Monolith First:** Backend capabilities reside in one deployable FastAPI service (`apps/api`) with strict internal module boundaries (`core/`, `api/v1/`, `db/`, `models/`, `schemas/`, and future `modules/`). This avoids premature microservice network overhead while keeping domain boundaries clean for future extraction if required.
- **Explicit Boundaries Over Implicit Magic:** Migrations never auto-execute on application startup (`alembic upgrade head` is explicit); database readiness (`SELECT 1`) stays independent of liveness (`/api/v1/health`); and browser clients never hold database URLs or future LLM provider credentials.
- **Fail-Safe Defaults:** Protected environments (`staging`, `production`) enforce database readiness, require explicit `MIGRATION_DATABASE_URL`, reject insecure TLS modes, hide OpenAPI `/docs` unless explicitly enabled, and reject wildcard `*` CORS origins when credentials are enabled.
- **Async Non-Blocking I/O:** Both FastAPI handlers (`uvicorn` + pure ASGI middleware) and database access (`SQLAlchemy 2.x` async + `psycopg` v3) execute asynchronously so future Phase 3–5 SSE streaming and LangGraph workflows do not block worker threads.

## 2. Current System Architecture (Implemented — Phases 2.2–2.5)

Only components implemented and present in the repository today are shown below:

```mermaid
flowchart TB
    Browser["Browser Client\n(Next.js UI, Dark/Light Warm Theme)"]

    subgraph Web["apps/web — Next.js 16 App Router (:3000)"]
        Routes["App Router Pages\n/ -> /chat, /chat/[id] (preview), /usage, /settings"]
        Providers["Client Contexts\nThemeProvider, HealthProvider, ChatDraftProvider, WorkspacePrefs"]
        HealthProxy["Server Route Handler\nGET /api/health (4s timeout, no-store)"]
    end

    subgraph API["apps/api — FastAPI Modular Monolith (:8000)"]
        Middleware["ASGI Pipeline\nRequestContextMiddleware (X-Request-ID, Security Headers) -> CORSMiddleware"]
        Handlers["Global Exception Handlers\nAppError, HTTPException, 422 Validation, 500 Sanitizer"]
        Config["Pydantic Settings + Structlog\nDeterministic .env Precedence & Redaction"]
        HealthEP["GET /api/v1/health\n(DB-Independent Liveness)"]
        ReadyEP["GET /api/v1/ready\n(Config + Lifespan + SELECT 1 Probe)"]
        DBLayer["Async DB Layer\ncreate_db_engine, AsyncSession (expire_on_commit=False), 7 ORM Models"]
    end

    subgraph Data["PostgreSQL 16 Storage"]
        NeonRuntime[("Neon PostgreSQL 16 (Dev)\nPooled Runtime (DATABASE_URL)")]
        Alembic["Alembic CLI (20261228_0001)\nDirect Unpooled MIGRATION_DATABASE_URL"]
        CI_PG[("CI postgres:16 Service\nEphemeral neonova_test")]
    end

    Browser -->|"HTTP"| Routes
    Routes --> Providers
    Providers -->|"Same-Origin GET /api/health (8s client timeout)"| HealthProxy
    HealthProxy -->|"GET /api/v1/health"| Middleware
    Middleware --> HealthEP
    Middleware --> ReadyEP
    Middleware --> Handlers
    Config --> Middleware
    ReadyEP -->|"SELECT 1 (DB_READY_TIMEOUT_SECONDS)"| DBLayer
    DBLayer -->|"verify-full + PGSSLROOTCERT\nprepare_threshold=None"| NeonRuntime
    Alembic -->|"NullPool DDL"| NeonRuntime
    DBLayer -.->|"Automated CI Suite"| CI_PG
```

## 3. Frontend-to-Backend Request Sequence

Browser health diagnostics route exclusively through Next.js `/api/health` (`apps/web/src/app/api/health/route.ts`) rather than calling FastAPI directly from client JavaScript, keeping `BACKEND_API_BASE_URL` strictly server-side:

```mermaid
sequenceDiagram
    participant UI as Browser (HealthProvider)
    participant Next as Next.js (/api/health)
    participant MW as FastAPI RequestContextMiddleware
    participant EP as /api/v1/health or /api/v1/ready
    participant PG as PostgreSQL 16

    UI->>Next: GET /api/health (8s browser AbortController)
    Next->>MW: GET /api/v1/health (4s AbortSignal.timeout, Accept: application/json)
    MW->>MW: Validate/generate X-Request-ID & bind structlog contextvars
    MW->>EP: Route request
    EP-->>MW: 200 OK {"status":"ok","service":"neonova-api","version":"2.0.0-dev"}
    MW-->>Next: 200 OK + X-Request-ID + Security Headers + Cache-Control: no-store
    Next->>Next: Validate schema via isBackendHealthPayload()
    Next-->>UI: 200 {"status":"connected","backend":{...}} (or 503 unavailable)

    Note over MW,PG: Direct Operator / Probe Readiness Flow
    MW->>EP: GET /api/v1/ready
    EP->>PG: asyncio.wait_for(SELECT 1, timeout=DB_READY_TIMEOUT_SECONDS)
    alt Query succeeds within timeout
        PG-->>EP: 1
        EP-->>MW: 200 {"status":"ready","checks":{"configuration":"ok","lifecycle":"ok","database":"ok"}}
    else TimeoutError / SQLAlchemyError / Missing Required DB
        EP-->>MW: 503 {"status":"not_ready","checks":{...,"database":"not_ready"}}
    end
```

## 4. Backend Application Lifecycle

FastAPI initializes configuration, logging, database engines, and graceful shutdown cleanup through `create_app()` and `lifespan` in `apps/api/src/neonova_api/main.py`:

```mermaid
flowchart TD
    Start(["create_app(settings)"]) --> LogInit["configure_logging(log_level, app_env)\n(idempotent structlog + UvicornExceptionFilter)"]
    LogInit --> AppBuild["Instantiate FastAPI\n(/docs hidden if APP_ENV=production)"]
    AppBuild --> Register["Register exception handlers & ASGI middleware\n(CORSMiddleware inside RequestContextMiddleware)"]
    Register --> LifespanStart["Enter lifespan() startup"]
    LifespanStart --> CheckDB{"DATABASE_URL\nconfigured?"}
    CheckDB -- "Yes" --> EngineInit["create_db_engine(settings)\ncreate_session_factory(engine)"]
    CheckDB -- "No" --> NoEngine["db_engine = None\n(Allowed in dev/test; ready checks DB_REQUIRED)"]
    EngineInit --> MarkReady["app.state.is_ready = True\nLog application_startup"]
    NoEngine --> MarkReady
    MarkReady --> Serving(["Serving Requests"])
    Serving --> Shutdown["Enter lifespan() shutdown"]
    Shutdown --> MarkDown["app.state.is_ready = False"]
    MarkDown --> Dispose{"db_engine\nexists?"}
    Dispose -- "Yes" --> DoDispose["await engine.dispose()\nClear state references"]
    Dispose -- "No" --> LogStop["Log application_shutdown"]
    DoDispose --> LogStop
```

## 5. Database Connectivity Architecture

Database connections are separated by workload (`apps/api/src/neonova_api/db/session.py` and `apps/api/alembic/env.py`):

```mermaid
flowchart LR
    Config["Settings (core/config.py)\nnormalize_postgres_url() & TLS Guards"] --> RuntimePath
    Config --> MigrationPath
    Config --> TestPath

    subgraph RuntimePath["FastAPI Async Runtime"]
        Engine["create_db_engine()\npool_pre_ping=True, hide_parameters=True,\nstatement_timeout=db_statement_timeout_ms"]
        PoolCheck{"Host contains\n-pooler. or\nDB_USE_POOLER?"}
        Engine --> PoolCheck
        PoolCheck -- "Yes (Neon Pooler)" --> DisPrep["prepare_threshold=None\n(psycopg transaction-pooler safe)"]
        PoolCheck -- "No (Direct)" --> DirectOpts["Standard psycopg connect_args"]
        DisPrep --> Session["AsyncSession (expire_on_commit=False)\nget_db() auto-rollback on error"]
    end

    subgraph MigrationPath["Alembic Migrations (20261228_0001)"]
        ResolveMig["resolve_migration_url()\nBlocks pooled fallback"] --> NullPool["AsyncEngine (NullPool, hide_parameters=True)"]
        NullPool --> AlembicOnline["run_async_migrations() / injected Connection"]
    end

    subgraph TestPath["CI Integration Suite"]
        Guard["conftest.py Guardrails\nDB_INTEGRATION_TESTS=true\nLocal/CI host & *_test DB only"] --> InjConn["run_alembic_command()\nasync conn.run_sync()"]
    end
```

## 6. Component Responsibilities

### Frontend (`apps/web`)
- **Server vs. Client Boundaries:** Route entries (`/`, `/chat`, `/chat/[id]`, `/usage`, `/settings`), metadata layout, and `GET /api/health` execute server-side. Interactive shell state (`WorkspaceShell`, collapsible desktop sidebar, `<dialog>` mobile drawer), theme state (`ThemeProvider`), health polling (`HealthProvider`), local draft retention (`ChatDraftProvider`), and prompt composition execute in Client Components.
- **Safe Rendering & Warm Design System:** Preview assistant Markdown uses `react-markdown` + `remark-gfm` + `rehype-sanitize`, disabling raw HTML and remote Markdown images and restricting link protocols to `http:`, `https:`, and `mailto:`. Multi-tone espresso/ivory/pastel-pink/muted-gold tokens are centralized in `apps/web/src/app/globals.css`.

### Backend (`apps/api`)
- **Configuration (`core/config.py`):** Merges process environment > `<repo-root>/.env` > `apps/api/.env` > defaults deterministically independent of current working directory. Normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://` without modifying percent-encoded credentials.
- **Middleware (`core/middleware.py`):** Pure ASGI `RequestContextMiddleware` runs outermost (`CORSMiddleware` registered inside it via Starlette reverse wrapping order), validating `X-Request-ID` (`^[A-Za-z0-9._-]{1,64}$`), measuring duration, attaching security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, plus `Cache-Control: no-store` on `/api/*`), and clearing `structlog.contextvars` cleanly after every request. Notably, because it operates as pure ASGI middleware rather than `BaseHTTPMiddleware`, it does not buffer response bodies (compatibility verified statically; live incremental SSE network streaming will be verified in Phase 3).
- **Logging & Exceptions (`core/logging.py`, `core/exceptions.py`):** `structlog` uses `ConsoleRenderer` in `development` and `JSONRenderer` otherwise, applying recursive redaction on sensitive keys (`authorization`, `cookie`, `password`, `token`, DSN passwords, etc.) and attaching `UvicornExceptionFilter` to strip raw tracebacks from `uvicorn.*` error logs while suppressing `uvicorn.access`. `unhandled_exception_handler` mirrors CORS policy on HTTP `500` responses (since `ServerErrorMiddleware` sits outside `CORSMiddleware`) and returns sanitized JSON envelopes containing `request_id`.

## 7. Target Platform Architecture (Planned — Phases 2.6 & 3–5)

Dashed nodes below represent **planned future phases**, not currently deployed runtime services:

```mermaid
flowchart TB
    Browser["Browser Client"] -->|"HTTPS"| Next["apps/web (Next.js App Router)\nChat, Knowledge, Research, Usage, Auth Pages"]
    Next -->|"REST + Cookies + CSRF"| FastAPI["apps/api (FastAPI Modular Monolith)\nauth, users, conversations (P2.6)\nchat, knowledge, agents, memory, connect, analytics (P3-5)"]
    Browser -.->|"Phase 3 SSE (Same-Site api.domain)"| FastAPI

    FastAPI --> PG[("PostgreSQL 16 + pgvector (P4)\nCore + Auth (P2.6) + Vectors/FTS (P4)")]
    FastAPI -.->|"P3/P5"| Redis[("Redis\nDistributed Rate Limit & Cache")]
    FastAPI -.->|"P4"| ObjectStore[("S3 / Cloudflare R2\nUploaded Documents")]
    FastAPI -.->|"P3"| LiteLLM["LiteLLM Gateway\n(Gemini, Groq + Fallback)"]
    FastAPI -.->|"P5"| LangGraph["LangGraph Orchestrator\nWeb Research + MCP + Memory"]
    FastAPI -.->|"P5"| Observability["OpenTelemetry + Langfuse\nTraces & AI Evals"]
```
