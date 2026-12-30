# Cloud & Infrastructure Strategy — NEO NOVA 2.0

## 1. Environment Database & Hosting Progression

| Environment | Database Strategy | Compute Hosting | Notes |
| :--- | :--- | :--- | :--- |
| **Development (Codespaces & Local)** | **Dedicated development-only Neon PostgreSQL** (provisioned and validated for Phase 2.5) | GitHub Codespaces (`Ubuntu 24.04`, `uvicorn` + `npm run dev`) | Uses pooled `DATABASE_URL`, direct unpooled `MIGRATION_DATABASE_URL`, TLS `verify-full` + exported `PGSSLROOTCERT`, `DB_READY_TIMEOUT_SECONDS=15.0` (app default `2.0`), and persistent Codespaces config; migrated to `20261228_0001` with `alembic check` and `/api/v1/ready` HTTP `200` `"ok"`. Strictly development-only, not production hosting (see [Database Setup Guide](../guides/DATABASE_SETUP.md)). |
| **Testing (CI & Isolated Local)** | Ephemeral `postgres:16` service container in GitHub Actions (upgrading to `pgvector` in Phase 4) | GitHub Actions runners | Strictly separate `TEST_DATABASE_URL` targeting disposable `*_test` databases; never point tests at development or production data. |
| **Staging / Production (Future Phase 6)** | Separate dedicated managed PostgreSQL (`pgvector` enabled later) | Containerized cloud deployment (Azure Container Apps / Heroku / Vercel) | Not provisioned yet; strictly isolated production credentials, separate database projects/branches, and per-environment secrets upon Phase 6 deployment. |

## 2. GitHub Student Developer Pack & Free-Tier Evaluation

*Verified status via partner/documentation review (subject to individual account eligibility at provisioning time):*

| Service | Verified Status | Role in NEO NOVA 2.0 | Guardrails & Notes |
| :--- | :--- | :--- | :--- |
| **Microsoft Azure for Students** | Active Student Pack partner (\$100 credit + free core services, no card upfront for 18+) | Primary backend container host (`Azure Container Apps`) & optional Blob storage | Set budget alerts at 25%, 50%, 80%; scale-to-zero or single small replica (`0.5 vCPU / 1 GB`). |
| **Heroku** | Active Student Pack partner (\$13/mo credit for 24 months) | Alternative PaaS host for FastAPI + Heroku Key-Value Store | Exclude 3rd-party paid add-ons; keep DB on Neon free tier if needed to stay within \$13/mo. |
| **DigitalOcean** | **Phased out / Ended** in GitHub Student Pack | Not assumed as free credit | Use only if paid or existing legacy credit is verified. |
| **Namecheap** | Active Student Pack partner (1-yr `.me` domain + SSL) | Custom portfolio domain | Configure DNS & TLS via Cloudflare. |
| **Datadog** | Active Student Pack partner (Pro for 2 yrs, up to 10 hosts) | Optional host/APM monitoring in Phase 6 | Stay within included host/log quotas. |
| **GitHub Actions & GHCR** | Active Student Pack / public tier | CI validation & Docker image registry | Cache `uv` and `npm` dependencies to minimize minutes. |
| **Neon** | Public Free Tier (not in Student Pack) | Development & staging/low-traffic managed Postgres + `pgvector` | Monitor compute-hour and 0.5 GB storage limits; separate dev/prod projects or branches. |
| **Cloudflare** | Public Free Tier | DNS, TLS, edge WAF/rate limit, **R2** object storage (10 GB/mo free) | S3-compatible API avoids vendor lock-in. |
| **Vercel** | Public Hobby Tier (non-commercial) | Optional Next.js frontend hosting | Saves Azure student credit for backend/Redis compute. |

## 3. Recommended Primary Topology & Portability

```text
User ──► Cloudflare DNS/TLS ──► Vercel / Azure Container Apps (Next.js)
                                       │
                                       ▼
                         Azure Container Apps (FastAPI)
                           ├──► Neon PostgreSQL (+ pgvector)
                           ├──► Upstash Redis (Phase 5 / Rate Limit)
                           ├──► Cloudflare R2 (Phase 4 Documents)
                           └──► LiteLLM (Gemini / Groq) + Langfuse
```

- **Cost Controls:** Hard per-user rate limits, daily LLM token/request caps, default routing to low-cost Flash/Groq models, and cloud billing alerts before any paid deployment.
- **Post-Student Exit Plan:** Every tier uses standard protocols (Docker, PostgreSQL, Redis, S3). Migrating after student credits expire requires only updating `DATABASE_URL`, `REDIS_URL`, and `S3_ENDPOINT` on any standard VPS or container host.
