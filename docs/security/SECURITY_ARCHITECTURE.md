# Security Architecture — NEO NOVA 2.0

This document defines the security boundaries, currently enforced **Phase 2.2–2.5 controls**, historical credential remediation status, and planned **Phase 2.6–5 security architecture** for **NEO NOVA 2.0**.

> **Current Security Posture Scope:** Through Phase 2.5, security controls are verified via automated static checks, unit tests, PostgreSQL constraint tests, and Gitleaks CI secret scanning. Authentication/RBAC endpoints are not yet active (scheduled for **Phase 2.6**), and the platform has not yet undergone external penetration testing or formal compliance certification.

---

## 1. Trust Boundaries (Current vs. Planned)

```mermaid
flowchart LR
    subgraph Untrusted["Zone 0 — Untrusted Internet / Browser"]
        Client["Browser Client\n(React / Next.js UI)"]
    end

    subgraph WebDMZ["Zone 1 — Frontend Server (:3000)"]
        NextProxy["Next.js /api/health Proxy\n(Server-only BACKEND_API_BASE_URL, 4s timeout)"]
    end

    subgraph APIGate["Zone 2 — FastAPI ASGI Boundary (:8000)"]
        Middleware["RequestContextMiddleware + CORSMiddleware\n(X-Request-ID regex, Security Headers, Allowlist)"]
        AuthGate["[Phase 2.6 Planned]\nJWT + Refresh Rotation + CSRF + Rate Limits"]
        LogRedact["structlog Redactor + UvicornExceptionFilter\n(Drops Secrets, Headers, Raw Tracebacks)"]
    end

    subgraph DBZone["Zone 3 — Data & Secret Boundaries"]
        PG[("PostgreSQL 16 (Neon Dev / CI)\nTLS verify-full + Exported PGSSLROOTCERT\nComposite Ownership FKs & NUMERIC Checks")]
        FutureAI[("[Phases 3-5 Planned]\nLiteLLM, Redis, S3/R2, MCP")]
    end

    Client -->|"Same-Origin /api/health"| NextProxy
    NextProxy -->|"Validated HTTP /api/v1/health"| Middleware
    Client -.->|"Direct /api/v1 (Same-Site P2.6+)"| AuthGate
    Middleware --> LogRedact
    Middleware -->|"Pooled DATABASE_URL / Direct MIGRATION_DATABASE_URL"| PG
    AuthGate -.->|"Scoped user_id Queries"| PG
    APIGate -.->|"Server-Side API Keys Only"| FutureAI
```

---

## 2. Implemented Security Controls (Phases 2.2–2.5)

### Secret Management & Environment Isolation
- **No Committed Secrets:** `.gitignore` ignores `.env*` (preserving `.env.example` only) and targeted credential patterns (`*credentials*.json`, `*service-account*.json`, key/PEM files) without blanket `*.json` ignores. Every PR to `main` runs Gitleaks (`secret-scan`) across the workspace and V2 commit delta (`b4e6aa5..HEAD`).
- **Deterministic Backend Env Loading:** `Settings` (`core/config.py`) resolves `OS env > <repo-root>/.env > apps/api/.env > defaults` without exposing environment keys to clients. Frontend server-only overrides (`BACKEND_API_BASE_URL`) reside strictly in `apps/web/.env.local` (never `NEXT_PUBLIC_*`).
- **Environment Separation:** Development Neon PostgreSQL (`APP_ENV=development`), disposable CI `postgres:16` (`APP_ENV=test` guarded in `tests/integration/conftest.py`), and future Phase 6 staging/production environments use isolated credentials and connections.

### Transport Security (`verify-full` TLS & CORS)
- **Database TLS Enforcement:** In `staging`/`production`, `Settings` mandates `DB_SSL_MODE` of `verify-full` or `verify-ca` (defaulting to `verify-full`) and rejects insecure `sslmode` query parameters (`disable`, `allow`, `prefer`) on both `DATABASE_URL` and `MIGRATION_DATABASE_URL`. In Codespaces Neon development, `DB_SSL_MODE=verify-full` pairs with an explicitly exported `PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt`.
- **CORS Policies:** `CORSMiddleware` enforces an explicit `CORS_ORIGINS` allowlist (`allow_credentials=True` rejects `"*"` at startup via `Settings`), exposes only `X-Request-ID`, and mirrors allowlist checks cleanly onto `500` responses (`unhandled_exception_handler`).

### HTTP Security Headers, Logging & Error Sanitization
- **Security Headers:** `RequestContextMiddleware` attaches `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Cache-Control: no-store` (`/api/*`) across success, `4xx`, `500`, and preflight responses.
- **Structured Logging & Redaction (`core/logging.py`):**
  - Disables Uvicorn's raw `uvicorn.access` logger so query-string secrets and credentials are not logged.
  - Filters `uvicorn`, `uvicorn.error`, and `uvicorn.asgi` via `UvicornExceptionFilter`, stripping raw tracebacks and exception messages while keeping exception class names for diagnostics.
  - Applies `redact_sensitive_processor` recursively across dicts/lists and inline `postgres://` / `Bearer` strings for configured sensitive keys (`authorization`, `cookie`, `password`, `token`, `database_url`, etc.), alongside SQLAlchemy `hide_parameters=True`.
- **Sanitized Error Responses:** `422` errors strip raw input values and custom validator messages; `500` errors return only `INTERNAL_SERVER_ERROR` and `request_id`; generic HTTP exceptions map to fixed public-safe messages while preserving required headers (`Allow`, `WWW-Authenticate`, `Retry-After`).

### Database Ownership & Monetary Integrity
- **Database-Enforced Isolation:** `messages` and `usage_events` enforce composite foreign keys `(conversation_id, user_id) -> conversations(id, user_id)`, `usage_events` enforces `conv_requires_user`, and PostgreSQL `CHECK` constraints reject negative, `NaN`, and `Infinity` monetary values even on raw SQL inserts.
- **Frontend XSS Hardening:** Markdown rendering disables raw HTML and remote Markdown `<img>` tags, allowing only `http:`, `https:`, and `mailto:` links via `rehype-sanitize`.

### Historical V1 Credential Remediation
Legacy V1 Google credentials committed prior to `v1.0.0` (`2019c15`, `4b2e1db`, `92a2a85`) remain preserved in immutable Git history (`legacy/v1` / `v1.0.0`). Repository owner confirmed manual API key revocation, Programmable Search `CX` review, and GCP billing/usage audit on **24 December 2026**. See [Security Remediation Tracker](./SECURITY_REMEDIATION.md) for the complete audit inventory.

---

## 3. Planned Authentication & Session Lifecycle (Phase 2.6)

Phase 2.6 will introduce **self-managed FastAPI authentication** over the Phase 2.5 `users` schema (`refresh_tokens` and `auth_action_tokens` tables added in Phase 2.6):

- **Password Hashing:** Argon2id (`pwdlib[argon2]`).
- **Access & Refresh Tokens:** Short-lived stateless JWT (`<= 15 minutes`) in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie paired with cryptographically random opaque refresh tokens stored as SHA-256 hashes (`token_family_id` rotation and immediate full-family revocation upon token reuse).
- **Email Verification & Recovery:** Verified email (`email_verified_at`) and one-time `auth_action_tokens` required prior to open public registration.
- **CSRF & Authorization:** Double-submit `X-CSRF-Token` validation + `Origin` checks on cookie-authenticated `POST`/`PATCH`/`DELETE` routes; strict `user_id == current_user.id` filtering returning `404` on unauthorized access; `role == 'admin'` gating for platform-wide usage aggregates.
- **Auth Rate Limiting:** Throttling (`429`) on `/login`, `/register`, `/refresh`, `/forgot-password`, and `/reset-password`.

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as FastAPI Auth (Phase 2.6)
    participant DB as PostgreSQL (refresh_tokens)

    U->>A: POST /api/v1/auth/login (email, password)
    A->>DB: Verify Argon2id hash & email_verified_at
    A->>DB: Insert hashed Refresh Token R1 (family F1)
    A-->>U: Set HttpOnly Cookies (Access JWT 15m, Refresh R1, CSRF)

    U->>A: POST /api/v1/auth/refresh (Cookie R1 + X-CSRF-Token)
    A->>DB: Lookup SHA-256(R1)
    alt R1 active & unexpired
        A->>DB: Mark R1 revoked (replaced_by=R2), insert R2 (family F1)
        A-->>U: Set new Access JWT + Refresh R2
    else R1 already rotated/revoked (REUSE DETECTED)
        A->>DB: Revoke entire family F1
        A-->>U: 401 Unauthorized
    end
```

### Stateless Access Token Trade-Off
Revoking refresh tokens on logout, password reset, or reuse detection **does not immediately invalidate already-issued stateless JWT access tokens**; active access JWTs expire naturally at their **15-minute TTL**. Phase 5 can add a Redis `jti` denylist if immediate mid-window access revocation becomes necessary.

---

## 4. Planned AI & Infrastructure Controls (Phases 3–5)

- **Phase 3 (Multi-LLM):** Server-only API-restricted provider credentials, bounded provider timeouts, circuit-breaking fallbacks, and user-level rate limits.
- **Phase 4 (RAG):** File MIME/magic-byte validation, max file size caps, isolated S3/R2 object keys, and prompt-injection delimiters around untrusted retrieved chunks.
- **Phase 5 (Agents & MCP):** Bounded LangGraph step limits (`max_steps <= 4`), token/cost budget caps, allowlisted read/query MCP tools, and secret-free `event_metadata` / telemetry policies.
