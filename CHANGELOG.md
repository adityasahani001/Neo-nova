# Changelog

All notable changes to **NEO NOVA** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — NEO NOVA 2.0 (`main`)

### Added
- Phase 2.4 frontend application foundation on `feat/frontend-foundation` *(source implemented; Codespaces lockfile sync, runtime/browser validation, and PR CI pending)*:
  - Modular App Router workspace layout under `src/app/(workspace)/` (`/` -> `/chat`, `/chat/[id]`, `/settings`, `loading.tsx`) with Next.js 16 async route parameters and clean unknown-thread fallback UI.
  - Responsive `WorkspaceShell` featuring collapsible desktop sidebar, native HTML `<dialog>` mobile navigation drawer (Escape handling, focus restoration, background scroll lock, safe-area insets, conditional drawer mounting), short-height sidebar scrollability, `useId()`-scoped `SidebarHistory` search, `WorkspaceHeader`, and `ModuleNav` (active `NOVA Chat` + 7 clearly badged `Planned` modules).
  - Warm workspace design system refinements in `globals.css`: non-circular `--font-sans`/`--font-mono` token mapping, verified Espresso Dark & Warm Ivory Light interactive contrast, zero blue/cyan/indigo/violet/purple UI accents, temporary warm geometric `BrandMark`, and unmodified legacy `neo-nova-logo.jpg`.
  - Safe Markdown rendering stack (`react-markdown@10.1.0`, `remark-gfm@4.0.1`, `rehype-sanitize@6.0.0`) disabling raw HTML and images, rejecting protocol-relative/backslash/control-char URL bypasses while restricting protocols (`http:`, `https:`, `mailto:`), enclosing wide GFM tables, and providing inert `CodeBlock` syntax containers with copy success/failure feedback.
  - Chat workspace UI (`WelcomeScreen`, non-auto-submitting `SuggestedPromptCards`, explicitly tagged `Preview Data` threads, WAI-ARIA keyboard-navigable `ModelSelector`, wrap-safe `MessageItem` with copy failure feedback, `MessageLoadingState`, `WorkspaceErrorBanner`, `EmptyConversationState`, and IME-safe multiline `ChatComposer` preserving local drafts without simulating AI completions).
  - Focused lightweight state contexts (`ThemeProvider` with zero-FOUC init and `useSyncExternalStore`, single shared `HealthProvider`, and `WorkspacePreferencesProvider` storing non-sensitive UI preferences only).

## [0.3.0-phase2.3] — PR #3 (`093b09e`)

### Added
- Phase 2.3 core backend foundation merged into `main` via PR #3 (`093b09e`):
  - Modular `neonova_api` layout (`core/`, `api/v1/`, `schemas/`), `create_app()` factory, and FastAPI `lifespan` state management.
  - Centralized `pydantic-settings` configuration with deterministic `.env` paths, `CORS_ORIGINS` parsing, wildcard-with-credentials rejection, and production docs/OpenAPI hiding.
  - Pure ASGI `RequestContextMiddleware` (`X-Request-ID` validation/propagation, duration tracking, ASGI `StreamingResponse` body pass-through without buffering, security headers, contextvar cleanup; incremental network streaming verification deferred until SSE integration).
  - Idempotent `structlog` structured logging preserving external/Pytest handlers, disabling raw `uvicorn.access` logs, and applying recursive redaction for configured sensitive keys and `Bearer` tokens.
  - Standardized sanitized error envelope (`404`, `405` preserving `Allow`, `429` preserving `Retry-After`, `401` preserving `WWW-Authenticate`, `422` without raw input or validator secret leakage, `500` without tracebacks and with consistent CORS policy) and genuine `GET /api/v1/ready` readiness endpoint.
  - Isolated async test suite using `pytest-asyncio`, `tests.helpers`, and `httpx.AsyncClient` (`ASGITransport`), eliminating `StarletteDeprecationWarning`.
  - Synchronized `uv.lock` with `structlog` 25.5.0 and `pytest-asyncio` 1.5.0.
  - Verified 29 automated tests passing and Ruff linting passing in Codespaces.
  - Verified live health, readiness, security headers, request tracking, and Next.js backend connectivity.
  - Suppressed routine HTTPX URL logging and sanitized Uvicorn exception records while preserving exception types and operational diagnostics.
  - Verified live exception responses and logs using synthetic sensitive values.
- Phase 2.2 merged into `main` via PR #2 (`9dbb08c`) with all four GitHub Actions CI checks (`secret-scan`, `detect`, `backend`, `frontend`) passing.

### Security
- Recorded owner-confirmed historical security remediation completed on **24 December 2026** (revocation of exposed legacy V1 `API_KEY_GEMINI` and `API_KEY_GOOGLE` keys from `2019c15`/`4b2e1db`, review of Programmable Search Engine `CX`, and Google Cloud billing/usage review), while preserving historical audit records and separating owner-confirmed cloud actions from independently verified V2 repository controls.

## [0.2.0-phase2.2] — PR #2 (`9dbb08c`)

### Added
- Phase 2.1 planning, architecture, database schema, API contracts, cloud strategy, and security documentation (`docs/planning/*`, `docs/architecture/*`, `docs/security/*`, `SECURITY.md`, `CHANGELOG.md`).
- Phase 2.2 monorepo foundation: `.gitattributes`, `.nvmrc` (Node.js 22 LTS), `.env.example`, and `.github/workflows/ci.yml` (Gitleaks secret scan + backend/frontend CI).
- GitHub Codespaces / DevContainer configuration (`.devcontainer/devcontainer.json`) with Ubuntu 24.04, Python 3.12, Node.js 22 LTS, `uv`, `npm`, conditional dependency initialization, and private port forwarding (`3000`, `8000`).
- Initial FastAPI backend foundation (`apps/api`) with `pyproject.toml`, `uv.lock`, `/api/v1/health` liveness endpoint, Ruff config, and Pytest smoke test.
- Next.js App Router frontend foundation (`apps/web`) with strict TypeScript, Tailwind CSS v4 warm UI design system, ESLint 9 flat config, migrated logo (`apps/web/public/images/neo-nova-logo.jpg`), same-origin `/api/health` proxy, typed health client, and `apps/web/package-lock.json`.

### Changed
- Replaced blanket `*.json` exclusion in `.gitignore` with targeted credential/secret exclusions and `next-env.d.ts`.

### Removed
- Removed all obsolete V1 root files (`app.py`, `requirements.txt`, `index.html`, `script.js`, `style.css`, `N.jpg`, `assets/`, `docs/*.pdf`, `docs/*.pptx`) from `main`; preserved permanently in `legacy/v1` and tag `v1.0.0`.

## [1.0.0] — Preserved on `legacy/v1` and Tag `v1.0.0`

### Preserved
- Original academic Flask + Dialogflow v2 + Gemini 2.0 Flash + Google Custom Search chatbot implementation (`app.py`, `index.html`, `style.css`, `script.js`, `requirements.txt`) and academic project documentation (`docs/*.pdf`, `docs/*.pptx`).
