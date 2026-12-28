# Security Architecture — NEO NOVA 2.0

## 1. Authentication & Session Lifecycle (Planned — Phase 2.6)

NEO NOVA 2.0 will use **self-managed FastAPI authentication** backed by PostgreSQL (`refresh_tokens` and `auth_action_tokens` tables added in Phase 2.6):

- **Password Hashing:** Argon2id (`pwdlib[argon2]`), minimum password policy enforced at Pydantic schema layer.
- **Access Tokens:** Short-lived stateless JWT (`15 minutes`, `HS256` or `EdDSA`) stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (staging/prod) cookie.
- **Refresh Tokens:** Cryptographically random opaque tokens stored as SHA-256 hashes in `refresh_tokens`, rotated on every `/api/v1/auth/refresh` call within a `token_family_id`.
- **Refresh Token Reuse Detection:** If a previously rotated/revoked refresh token (`revoked_at IS NOT NULL` or `replaced_by_id IS NOT NULL`) is replayed, FastAPI immediately revokes **every active token in that `token_family_id`** and returns `401`.
- **Email Verification & Password Recovery:** Public self-registration requires verified email (`email_verified_at` + one-time `auth_action_tokens`) and password reset flows before open signup is enabled.

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as FastAPI Auth
    participant DB as PostgreSQL (refresh_tokens)

    U->>A: POST /api/v1/auth/login (email, password)
    A->>DB: Verify Argon2id hash & email_verified_at
    A->>DB: Insert hashed Refresh Token R1 (family F1)
    A-->>U: Set HttpOnly Cookies (Access JWT 15m, Refresh R1, CSRF)

    U->>A: POST /api/v1/auth/refresh (Cookie R1 + X-CSRF-Token)
    A->>DB: Lookup SHA-256(R1)
    alt R1 is active & unexpired
        A->>DB: Mark R1 revoked (replaced_by=R2), insert R2 (family F1)
        A-->>U: Set new Access JWT + Refresh R2
    else R1 already rotated/revoked (REUSE DETECTED)
        A->>DB: Revoke all tokens in family F1
        A-->>U: 401 Unauthorized (Force re-login)
    end
```

### Stateless Access Token Trade-Off (Explicitly Documented)
Revoking a refresh token (`logout`, `reset-password`, or reuse detection) **does not automatically invalidate already-issued stateless JWT access tokens**; any active access JWT remains valid until its **15-minute TTL** expires. Mitigation: keep access TTL strictly `<=15 minutes` in Phase 2, and optionally add a Redis `jti` denylist in Phase 5 if immediate mid-window revocation is required.

## 2. Deployment Cookie, CSRF & CORS Architecture
- **Same-Site Deployment:** Serve web and API on same-site origins (`http://localhost:*` locally; `app.<domain>` + `api.<domain>` in production, or a same-origin Next.js proxy) so `SameSite=Lax` `HttpOnly` cookies work reliably without disabling cookie protections. *(Note: direct `api.<domain>` subdomain avoids serverless proxy buffering for Phase 3 SSE streams.)*
- **CSRF Protection:** All state-changing cookie-authenticated requests (`POST`, `PATCH`, `DELETE`) must pass a double-submit `X-CSRF-Token` header matching the readable CSRF cookie plus strict `Origin` validation.
- **CORS:** Exact allowlist (`allow_credentials=True`, never `*`).

## 3. Application & Infrastructure Security Controls

| Domain | Phase 2 Baseline Control | Verification Requirement |
| :--- | :--- | :--- |
| **Resource Ownership & Isolation** | `messages` and `usage_events` enforce composite FK `(conversation_id, user_id) -> conversations(id, user_id)` in Phase 2.5; Phase 2.6 endpoints filter all queries by `current_user.id` and return `404` on unauthorized reads/writes/deletes. | Postgres constraint integration tests (Phase 2.5) + cross-user API suite (Phase 2.6). |
| **Database Transport & Credentials (Phase 2.5)** | Separate runtime (`DATABASE_URL`) and direct migration (`MIGRATION_DATABASE_URL`) roles; `staging`/`production` enforce `sslmode=verify-full` and disallow insecure query overrides; SQLAlchemy `hide_parameters=True`; targeted log scrubbing of DB URLs and embedded PostgreSQL credentials. | Unit tests on TLS/URL validators, synthetic DSN redaction tests, and Alembic isolation checks. |
| **Auth Rate Limiting** | Endpoint throttling on `/login`, `/register`, `/refresh`, `/forgot-password`, `/reset-password` (in-memory/middleware in Phase 2, Redis-backed in Phase 3/5). | Automated test confirms `429` after threshold. |
| **Input & SQLi** | Strict Pydantic v2 schemas, max string bounds, parameterized SQLAlchemy 2 queries only. | Automated validation (`422`) and static lint checks. |
| **XSS Prevention** | React escaping + `react-markdown` with `rehype-sanitize` blocking raw HTML and `javascript:` URLs. | Component/unit test on malicious Markdown payloads. |
| **Secret & Lockfile Hygiene** | `.gitignore` excludes `.env*` (`!.env.example`) and targeted credential JSON patterns (not blanket `*.json`); `uv.lock` & `package-lock.json` pinned. | Gitleaks secret scan in GitHub Actions PR checks. |
| **Logging & Errors** | `structlog` drops `Authorization`, `Cookie`, and password fields; global error handler sanitizes `500` responses with `request_id` only. | Log/error inspection in integration tests. |
| **Future AI Controls (Phases 4–5)** | File MIME/magic-byte validation & size caps; delimited untrusted RAG chunks to mitigate prompt injection; bounded LangGraph step caps & allowlisted MCP tools. | Evaluated in Phases 4–6. |
