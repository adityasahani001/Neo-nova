# Changelog

All notable changes to **NEO NOVA** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — NEO NOVA 2.0 (`main`)

### Added
- Phase 2 planning, architecture, database schema, API contracts, cloud strategy, and security documentation (`docs/planning/*`, `docs/architecture/*`, `docs/security/*`, `SECURITY.md`, `CHANGELOG.md`).
- Defined six-phase deliverable-based engineering lifecycle, modular monolith blueprint (`FastAPI` + `Next.js` + `PostgreSQL`/`pgvector`), and self-managed Argon2id/JWT/rotating-refresh authentication architecture.

### Security
- Documented pending manual revocation of historical v1 API keys (`2019c15`, `4b2e1db`, `92a2a85`) and separated historical remediation from v2 preventive controls.

## [1.0.0] — Preserved on `legacy/v1` and Tag `v1.0.0`

### Preserved
- Original academic Flask + Dialogflow v2 + Gemini 2.0 Flash + Google Custom Search chatbot implementation (`app.py`, `index.html`, `style.css`, `script.js`, `requirements.txt`) and academic project documentation (`docs/*.pdf`, `docs/*.pptx`).
