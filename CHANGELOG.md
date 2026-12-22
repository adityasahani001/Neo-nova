# Changelog

All notable changes to **NEO NOVA** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — NEO NOVA 2.0 (`main`)

### Added
- Phase 2.1 planning, architecture, database schema, API contracts, cloud strategy, and security documentation (`docs/planning/*`, `docs/architecture/*`, `docs/security/*`, `SECURITY.md`, `CHANGELOG.md`).
- Phase 2.2 monorepo foundation: `.gitattributes`, `.nvmrc` (Node.js 22 LTS), `.env.example`, and `.github/workflows/ci.yml` (Gitleaks secret scan + conditional backend/frontend CI).
- GitHub Codespaces / DevContainer configuration (`.devcontainer/devcontainer.json`) with Ubuntu 24.04, Python 3.12, Node.js 22 LTS, `uv`, `npm`, conditional dependency initialization, and private port forwarding (`3000`, `8000`).
- Minimal FastAPI backend foundation (`apps/api`) with `pyproject.toml`, `uv.lock`, Pydantic Settings config, `/api/v1/health` liveness endpoint, Ruff config, and Pytest smoke test.
- Migrated brand logo to `apps/web/public/images/neo-nova-logo.jpg`.

### Changed
- Replaced blanket `*.json` exclusion in `.gitignore` with targeted credential/secret exclusions, allowing `package-lock.json`, `tsconfig.json`, `.devcontainer/devcontainer.json`, and config JSON files to be tracked safely.
- Updated `README.md` with GitHub Codespaces workflow, DevContainer setup, Antigravity-to-Codespaces Git workflow, six-phase roadmap, and legacy `v1.0.0` references.

### Removed
- Removed legacy backend runtime files (`app.py`, `requirements.txt`) and legacy binary artifacts (`assets/Neo Nova – AI Assistant Chat Interface.png`, `docs/Neo-Nova-The-Futuristic-AI-Chatbot .pptx`, `docs/PROJECT NEO NOVA REPORT.pdf`) from the V2 branch; preserved permanently in `legacy/v1` and tag `v1.0.0`.
- *Deferred:* Legacy frontend runtime files (`index.html`, `style.css`, `script.js`, and root `N.jpg`) remain temporarily until Next.js (`apps/web`) is initialized inside the Codespace under Node.js 22 LTS.

### Security
- Documented pending manual revocation of historical v1 API keys (`2019c15`, `4b2e1db`, `92a2a85`) and separated historical remediation from v2 preventive controls.

## [1.0.0] — Preserved on `legacy/v1` and Tag `v1.0.0`

### Preserved
- Original academic Flask + Dialogflow v2 + Gemini 2.0 Flash + Google Custom Search chatbot implementation (`app.py`, `index.html`, `style.css`, `script.js`, `requirements.txt`) and academic project documentation (`docs/*.pdf`, `docs/*.pptx`).
