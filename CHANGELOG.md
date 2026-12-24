# Changelog

All notable changes to **NEO NOVA** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — NEO NOVA 2.0 (`main`)

### Added
- Phase 2.1 planning, architecture, database schema, API contracts, cloud strategy, and security documentation (`docs/planning/*`, `docs/architecture/*`, `docs/security/*`, `SECURITY.md`, `CHANGELOG.md`).
- Phase 2.2 monorepo foundation: `.gitattributes`, `.nvmrc` (Node.js 22 LTS), `.env.example`, and `.github/workflows/ci.yml` (Gitleaks secret scan + backend/frontend CI).
- GitHub Codespaces / DevContainer configuration (`.devcontainer/devcontainer.json`) with Ubuntu 24.04, Python 3.12, Node.js 22 LTS, `uv`, `npm`, conditional dependency initialization, and private port forwarding (`3000`, `8000`).
- FastAPI backend foundation (`apps/api`) with `pyproject.toml`, `uv.lock`, Pydantic Settings config, `/api/v1/health` liveness endpoint, Ruff config, and Pytest smoke test.
- Next.js App Router frontend foundation (`apps/web`) with strict TypeScript, Tailwind CSS v4 warm UI design system (Espresso Dark default + Warm Ivory light token foundation), ESLint 9 flat config, brand header using migrated logo (`apps/web/public/images/neo-nova-logo.jpg`), same-origin `/api/health` proxy route handler, typed health client with 8-second timeout/abort handling, backend failure detection and API recovery UI, and reproducible `apps/web/package-lock.json`.
- Validated ESLint (`react-hooks/set-state-in-effect` lifecycle refactor separating initial mount check from user-triggered refresh), TypeScript typecheck, Next.js production build, and development/production-mode full-stack API integration in GitHub Codespaces.

### Changed
- Replaced blanket `*.json` exclusion in `.gitignore` with targeted credential/secret exclusions and added `next-env.d.ts` ignore entry, allowing `package-lock.json`, `tsconfig.json`, `.devcontainer/devcontainer.json`, and config JSON files to be tracked safely.
- Reconciled `.env.example` to replace `NEXT_PUBLIC_API_BASE_URL` with server-only `BACKEND_API_BASE_URL` for the Next.js same-origin proxy route and documented `pydantic-settings` `.env` precedence.
- Updated `README.md` for verified Phase 2.2 foundation status, `npm ci` workflow, `package-lock.json`/`AGENTS.md` structure, GitHub Codespaces dev/testing scope, and preserved `legacy/v1` / `v1.0.0` access instructions.

### Removed
- Removed legacy backend runtime files (`app.py`, `requirements.txt`), legacy binary artifacts (`assets/Neo Nova – AI Assistant Chat Interface.png`, `docs/Neo-Nova-The-Futuristic-AI-Chatbot .pptx`, `docs/PROJECT NEO NOVA REPORT.pdf`), and remaining V1 root frontend files (`index.html`, `script.js`, `style.css`, `N.jpg`) from the V2 branch; preserved permanently in `legacy/v1` and tag `v1.0.0`.

### Security
- Recorded owner-confirmed historical security remediation completed on **24 December 2026** (revocation of exposed legacy V1 `API_KEY_GEMINI` and `API_KEY_GOOGLE` keys from `2019c15`/`4b2e1db`, review of Programmable Search Engine `CX`, and Google Cloud billing/usage review), while preserving historical audit records and separating owner-confirmed cloud actions from independently verified V2 repository controls *(GitHub Actions CI run and merge to `main` remain pending)*.

## [1.0.0] — Preserved on `legacy/v1` and Tag `v1.0.0`

### Preserved
- Original academic Flask + Dialogflow v2 + Gemini 2.0 Flash + Google Custom Search chatbot implementation (`app.py`, `index.html`, `style.css`, `script.js`, `requirements.txt`) and academic project documentation (`docs/*.pdf`, `docs/*.pptx`).
