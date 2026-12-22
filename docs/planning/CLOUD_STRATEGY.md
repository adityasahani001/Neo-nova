# Cloud & Infrastructure Strategy — NEO NOVA 2.0

## 1. Environment Database & Hosting Progression

| Environment | Database Strategy | Compute Hosting | Notes |
| :--- | :--- | :--- | :--- |
| **Local Development** | **Dedicated development-only Neon PostgreSQL** (preferred while local Docker & WSL 2 remain unavailable) | Native `uv run uvicorn` + `npm run dev` | Subject to account availability, free-tier limits, and owner approval before provisioning. Docker Compose remains ready for CI and future local container use. |
| **Testing (CI & Local)** | Ephemeral PostgreSQL service container in GitHub Actions (`pgvector/pgvector:pg16`) or isolated test DB | GitHub Actions runners | Strictly separate `DATABASE_URL`; never point tests at development or production data. |
| **Staging / Production** | Dedicated managed PostgreSQL (`pgvector` enabled) | Containerized cloud deployment (Azure Container Apps / Heroku / Vercel) | Strictly isolated credentials and secrets per GitHub Environment. |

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
