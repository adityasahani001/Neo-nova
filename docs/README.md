# NEO NOVA 2.0 Documentation Index

Welcome to the central documentation hub for **NEO NOVA 2.0** (*Agentic AI & Knowledge Intelligence Platform*). All documentation tracks the actual codebase implementation on `main` and explicitly separates **implemented Phase 2.5 capabilities** from **planned Phase 2.6–6 features**.

## Quick Navigation by Audience

| Guide / Document | Audience | Purpose |
| :--- | :--- | :--- |
| [Project Overview (`README.md`)](../README.md) | Everyone | High-level product vision, milestone status, current architecture, tech stack, and quick start |
| [Developer Setup & Troubleshooting](./guides/DEVELOPMENT_SETUP.md) | Contributors & Developers | Workspace setup, Codespaces, locked dependencies (`uv`/`npm`), tests, GitHub Flow, and troubleshooting |
| [Database Setup & Operations](./guides/DATABASE_SETUP.md) | Backend & DevOps Engineers | Neon dev setup, pooled vs. direct URLs, `verify-full` TLS, `PGSSLROOTCERT`, Alembic migrations, and readiness |
| [System Architecture](./architecture/SYSTEM_ARCHITECTURE.md) | Architects & Engineers | Modular monolith boundaries, ASGI request flow, lifespan, database connectivity, and target architecture |
| [Database Schema](./architecture/DATABASE_SCHEMA.md) | Data & Backend Engineers | PostgreSQL 16 ER diagram, 7 implemented entities, monetary precision, ownership FKs, and migration policy |
| [API Contracts](./architecture/API_CONTRACTS.md) | Full-Stack Engineers | Implemented `/api/v1/health`, `/api/v1/ready`, `/api/health` proxy, error envelopes, and planned Phase 2.6 routes |
| [Security Architecture](./security/SECURITY_ARCHITECTURE.md) | Security & Platform Engineers | Trust boundaries, TLS, CORS, ASGI headers, log redaction, DB ownership checks, and planned auth |
| [Security Remediation Tracker](./security/SECURITY_REMEDIATION.md) | Maintainers & Auditors | Preserved historical V1 credential audit and owner-confirmed remediation record |
| [Security Policy (`SECURITY.md`)](../SECURITY.md) | Maintainers & Reporters | Supported versions and private vulnerability reporting process |

## Planning & Project History

| Document | Scope |
| :--- | :--- |
| [Development Roadmap](./planning/DEVELOPMENT_ROADMAP.md) | Deliverable-based six-phase lifecycle (`Phase 1` through `Phase 6`), marking Phase 2.5 completed and Phase 2.6 next |
| [Product Requirements](./planning/PRODUCT_REQUIREMENTS.md) | Prioritized functional (`FR-01`–`FR-14`) and non-functional (`NFR-01`–`NFR-06`) platform requirements |
| [Technology Stack](./planning/TECH_STACK.md) | Approved stack selections, architectural rationale, runtime versions, and lockfile policies |
| [Cloud & Infrastructure Strategy](./planning/CLOUD_STRATEGY.md) | Dev/CI/Prod hosting separation, GitHub Student Developer Pack evaluation, and exit-portability plan |
| [Current Architecture Diagram (SVG)](./assets/diagrams/current-architecture.svg) | Warm-themed SVG visualization of the implemented Phase 2.5 architecture |
| [Target Architecture Diagram (SVG)](./assets/diagrams/target-architecture.svg) | Warm-themed SVG visualization distinguishing Phase 2.5, Phase 2.6, and Phases 3–5 |
| [Changelog (`CHANGELOG.md`)](../CHANGELOG.md) | Verified milestone history across `legacy/v1` (`v1.0.0`) and NEO NOVA 2.0 phases |

## Recommended Reading Order

1. Start with [README.md](../README.md) for product context and current milestone status.
2. Follow [Developer Setup & Troubleshooting](./guides/DEVELOPMENT_SETUP.md) and [Database Setup & Operations](./guides/DATABASE_SETUP.md) to run and test the workspace.
3. Review [System Architecture](./architecture/SYSTEM_ARCHITECTURE.md), [Database Schema](./architecture/DATABASE_SCHEMA.md), and [API Contracts](./architecture/API_CONTRACTS.md) before modifying backend or frontend code.
4. Check [Security Architecture](./security/SECURITY_ARCHITECTURE.md) and [Development Roadmap](./planning/DEVELOPMENT_ROADMAP.md) when planning **Phase 2.6 — Authentication & User Management** and subsequent phases.

## Documentation Standards

- **Source-of-Truth Alignment:** All schemas, environment variables, HTTP status codes, and file paths are verified directly against `apps/api/`, `apps/web/`, and `.github/workflows/ci.yml`.
- **No Unverified Claims:** Implemented components and future roadmap features are separated clearly; no credentials, live database endpoints, or unexecuted runtime claims are published.
- **Editable Diagrams:** Architecture, sequence, lifecycle, trust-boundary, and ER diagrams are maintained in native Mermaid syntax and self-contained SVGs under `docs/assets/diagrams/`.
