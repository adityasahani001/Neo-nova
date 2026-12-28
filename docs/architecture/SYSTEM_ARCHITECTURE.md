# System Architecture — NEO NOVA 2.0

## 1. High-Level Architecture (Phase 2 vs. Future Phases)

NEO NOVA 2.0 uses a **modular monolith** backend (`apps/api`) paired with a **Next.js App Router** frontend (`apps/web`). Solid lines represent **Phase 2** components; dashed lines represent **Phases 3–5** modules.

```mermaid
flowchart TB
    Browser["Client Browser (Desktop / Mobile)"]

    subgraph Web["apps/web — Next.js App Router (Node.js LTS)"]
        Pages["Server/Client Pages: Auth, Workspace, Settings (Phase 2)"]
        Proxy["Same-Origin /api Proxy or Same-Site Subdomain Boundary"]
        StreamUI["SSE Stream & Citation Renderer (Phase 3–4)"]
    end

    subgraph API["apps/api — FastAPI Modular Monolith (Python 3.12)"]
        Middleware["CORS, X-Request-ID, structlog, Error Sanitizer (Phase 2)"]
        P2Modules["Phase 2 Modules: health, auth, users, conversations"]
        FutureMods["Future Modules: chat, knowledge, research, agents, memory, connect, analytics"]
    end

    subgraph Data["Data & Storage"]
        PG[("PostgreSQL 16 (Phase 2 Core Schema)")]
        PGVec[("pgvector + tsvector (Phase 4)")]
        Redis[("Redis: Rate Limit & Cache (Phase 3/5)")]
        S3[("S3-Compatible Object Storage (Phase 4)")]
    end

    subgraph AI["External AI & Observability (Phase 3–5)"]
        LiteLLM["LiteLLM Gateway: Gemini, Groq (Phase 3)"]
        LangGraph["LangGraph + Web Search + MCP (Phase 5)"]
        Telemetry["OpenTelemetry + Langfuse + Evals (Phase 5)"]
    end

    Browser -->|"HTTPS"| Pages
    Pages -->|"JSON + HttpOnly Cookies + CSRF"| Proxy
    Proxy -->|"REST /api/v1"| Middleware
    StreamUI -.->|"HTTPS SSE"| Middleware
    Middleware --> P2Modules
    Middleware -.-> FutureMods
    P2Modules -->|"Async SQLAlchemy 2 + psycopg"| PG
    FutureMods -.-> PGVec
    FutureMods -.-> Redis
    FutureMods -.-> S3
    FutureMods -.-> LiteLLM
    FutureMods -.-> LangGraph
    FutureMods -.-> Telemetry
```

## 2. Monorepo & Component Boundaries

```text
Neo-nova/
├── .github/workflows/       # Incremental GitHub Actions (CI expands per stage)
├── apps/
│   ├── api/                 # FastAPI backend (src/neonova_api/{main.py,core/,api/,modules/}, alembic/, tests/)
│   └── web/                 # Next.js frontend (src/{app/,components/,lib/,types/}, public/)
├── docs/                    # planning/, architecture/, security/
├── .env.example             # Non-secret environment contract
├── .gitignore               # Targeted secret exclusions (replacing v1 *.json rule)
├── README.md
├── SECURITY.md
└── CHANGELOG.md
```

*Note: Future folders (`infra/`, `evaluations/`, `tests/` E2E) are added when their respective phases begin—avoiding empty placeholder directories.*

### V1 File Disposition on `main` (Preserved in `legacy/v1` & `v1.0.0`)
- **Retire from `main` in Phase 2.2 (once replacement foundation starts):** `app.py`, `requirements.txt`, `index.html`, `script.js`, `style.css`.
- **Migrate in Phase 2.2:** `N.jpg` -> `apps/web/public/images/neo-nova-logo.jpg`.
- **Retain solely in `legacy/v1` & `v1.0.0`:** Academic PDF report, 15.4 MB PPTX presentation, and v1 screenshot (`README.md` will link directly to `legacy/v1` and `v1.0.0`).

## 3. Backend Modular Monolith (`apps/api`)
- **Entry & Lifespan (`main.py`):** Configures `structlog`, pure ASGI `RequestContextMiddleware` (`X-Request-ID`, security headers), strict CORS allowlist, centralized sanitized error handlers, and async SQLAlchemy `Engine` initialization & disposal when `DATABASE_URL` is configured.
- **Core (`core/`):** `config.py` (`pydantic-settings` including Postgres normalization, pool bounds, TLS `verify-full` guards, and direct migration URL resolution), `logging.py` (`structlog` + targeted DB DSN credential scrubbing), `middleware.py`, `exceptions.py`. *(Auth `security.py` arrives in Phase 2.6.)*
- **Database & Models (`db/`, `models/`, `alembic/`):** Phase 2.5 introduces `db/base.py` (naming conventions, `TimestampMixin`), `db/monetary.py` (`Decimal` validation), `db/session.py` (`create_db_engine`, `create_session_factory`, bounded `SELECT 1` readiness probe), `db/dependencies.py` (`get_db`), `db/pricing.py` (transactional pricing versioning), seven core/ledger ORM models (`users`, `user_preferences`, `conversations`, `messages`, `model_pricing`, `usage_events`, `budgets`), and credential-free async Alembic migrations.
- **API Endpoints (`api/v1/`):** `health` (`/health` DB-free liveness, `/ready` connectivity probe). Auth, user preferences, and conversation CRUD routes arrive in Phase 2.6; future AI modules (`chat`, `knowledge`, `agents`, `memory`, `connect`, `usage`) plug into `modules/` / `api/v1/` cleanly.

## 4. Frontend App Router (`apps/web`)
- **Server vs. Client Boundaries:** Root layout, route entry pages (`/`, `/chat`, `/chat/[id]`, `/usage`, `/settings`), and the `/api/health` route handler execute on the server; interactive workspace shell (`WorkspaceShell`, collapsible desktop sidebar, native `<dialog>` mobile drawer), theme switcher (`ThemeProvider`), centralized health state (`HealthProvider`), in-memory draft protection (`ChatDraftProvider`), safe Markdown copy blocks, and multiline `ChatComposer` run as Client Components.
- **Routes:**
  - **Phase 2.4 Active Workspace:** `/` (redirects to `/chat`), `/chat` (centered minimalist welcome screen & draft composer), `/chat/[id]` (preview fixture viewer & unknown-thread fallback), `/usage` (**Usage & Costs** frontend foundation with honest empty/unavailable metrics, breakdown taxonomy, and budget overview), and `/settings` (two accessible tabs: **General** for theme/model defaults, and **Diagnostics** for live backend health & Preview Fixtures links). Non-chat NOVA modules (`NOVA Knowledge`, `Research`, `Agents`, `Connect`, `Playground`) remain registered internally and stay hidden from workspace navigation until enabled; `NOVA Analytics` consolidates into `/usage`.
  - **Phase 2.6 Auth Routes (Planned):** `(auth)/login`, `(auth)/register`, `(auth)/verify-email`, `(auth)/reset-password`.
- **Same-Origin / Same-Site Deployment Boundary:**
  - **Local Dev & Standard Web:** Current Phase 2.4 backend liveness checks route exclusively through Next.js `/api/health` -> FastAPI `/api/v1/health` using server-only `BACKEND_API_BASE_URL` (4s server / 8s browser timeout, single shared `HealthProvider` consumed in **Settings → Diagnostics**). Phase 2.5 adds PostgreSQL persistence (including usage event, pricing, and budget tables) and Phase 2.6 introduces authenticated cookie flows via a same-origin proxy or same-site origins with explicit CORS (`allow_credentials=True`) and user-scoped vs. admin-only usage access controls.
  - **Production (especially Phase 3 SSE):** Deploy frontend and API on **same-site subdomains** (`app.<domain>` and `api.<domain>`) with `HttpOnly; Secure; SameSite=Lax; Domain=.<domain>` cookies and explicit `X-CSRF-Token` validation, avoiding serverless proxy buffering on SSE streams while keeping cookies same-site.
- **Safe Rendering:** All assistant/preview Markdown renders via `react-markdown` + `remark-gfm` + `rehype-sanitize` with raw HTML and Markdown `<img>` tags disabled, link schemes restricted to `http:`, `https:`, and `mailto:`, and horizontal scrolling contained inside code blocks and GFM tables (never `dangerouslySetInnerHTML` or `innerHTML`).
