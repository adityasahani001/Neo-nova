# Changelog

All notable changes to **NEO NOVA** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — NEO NOVA 2.0 (`main`)

### Added
- Phase 2.3 core backend foundation on `feat/backend-foundation` *(Codespaces runtime validation completed; PR and CI pending)*:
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
