# API Contracts — NEO NOVA 2.0 (`/api/v1`)

This specification documents the implemented HTTP contracts in **Phase 2.5** alongside planned routes for **Phase 2.6** and **Phases 3–5**. Implemented behaviors are verified directly against `apps/api/src/neonova_api/` and `apps/web/src/app/api/health/route.ts`.

---

## 1. Versioning, Headers & Error Envelope

- **Versioning:** Backend REST routes are mounted exclusively under `/api/v1`. There is no application root `/` endpoint on FastAPI (requests to `/` return standardized `404 NOT_FOUND`); OpenAPI/Swagger UI (`/docs`, `/redoc`, `/openapi.json`) is enabled in non-production environments unless `DOCS_ENABLED=false` and disabled by default when `APP_ENV=production`.
- **Request Correlation (`X-Request-ID`):** `RequestContextMiddleware` accepts caller-supplied `X-Request-ID` headers matching `^[A-Za-z0-9._-]{1,64}$`; otherwise it generates a fresh 32-character UUID hex string. The resolved `X-Request-ID` appears in response headers, `structlog` entries, and any JSON error envelope.
- **Baseline Response Headers:** Every HTTP response—including `404`, `405`, `422`, `500`, `503`, and CORS preflights—receives:
  - `X-Request-ID`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Cache-Control: no-store` (for `/api/*` paths)
- **CORS:** Allowlisted origins via `CORS_ORIGINS` (`Access-Control-Expose-Headers: X-Request-ID`), mirrored cleanly onto HTTP `500` responses by `unhandled_exception_handler`.

### Standardized Error Envelope

Defined in `apps/api/src/neonova_api/schemas/errors.py` and `core/exceptions.py`:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "The requested resource was not found.",
    "request_id": "7f3c9b2e1a444d5c9a1234567890abcd"
  }
}
```

Validation errors (`HTTP 422`) return `code: "VALIDATION_ERROR"` with sanitized `details` (`loc`, `msg`, `type`)—never echoing raw submitted payloads or custom validator secret text:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "request_id": "7f3c9b2e1a444d5c9a1234567890abcd",
    "details": [
      {
        "loc": "body.example_field",
        "msg": "Invalid value.",
        "type": "value_error"
      }
    ]
  }
}
```

Common HTTP status codes mapped in `core/exceptions.py`: `400 BAD_REQUEST`, `401 UNAUTHORIZED` (preserving `WWW-Authenticate`), `403 FORBIDDEN`, `404 NOT_FOUND`, `405 METHOD_NOT_ALLOWED` (preserving `Allow`), `409 CONFLICT`, `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED` (preserving `Retry-After`), `500 INTERNAL_SERVER_ERROR`, `502 BAD_GATEWAY`, `503 SERVICE_UNAVAILABLE`.

---

## 2. Implemented Endpoints (Operational in Phase 2.5)

### Liveness vs. Readiness Overview

| Aspect | `GET /api/v1/health` (Liveness) | `GET /api/v1/ready` (Readiness) |
| :--- | :--- | :--- |
| **Purpose** | Confirms FastAPI process and routing are alive | Confirms configuration, `lifespan`, and DB connectivity |
| **Database Dependency** | **None** (succeeds without `DATABASE_URL`) | Runs bounded `SELECT 1` when `DATABASE_URL` is configured |
| **Status Codes** | `200` | `200` (`ready`), `503` (`not_ready`) |
| **Migration Check** | No | No (`SELECT 1` checks connectivity only; run `alembic check` for schema parity) |

### `GET /api/v1/health` (Backend Liveness)

- **Auth:** None
- **Request:**
  ```bash
  curl -i http://127.0.0.1:8000/api/v1/health
  ```
- **Response (`200 OK`):**
  ```json
  {
    "status": "ok",
    "service": "neonova-api",
    "version": "2.0.0-dev"
  }
  ```

### `GET /api/v1/ready` (Backend Readiness)

- **Auth:** None
- **Request:**
  ```bash
  curl -i http://127.0.0.1:8000/api/v1/ready
  ```
- **Response (`200 OK` — Database Connected):**
  ```json
  {
    "status": "ready",
    "service": "neonova-api",
    "version": "2.0.0-dev",
    "checks": {
      "configuration": "ok",
      "lifecycle": "ok",
      "database": "ok"
    }
  }
  ```
- **Response (`200 OK` — Optional DB-Free Mode in `development` / `test` when `DATABASE_URL` is unset and `DB_REQUIRED=false`):**
  ```json
  {
    "status": "ready",
    "service": "neonova-api",
    "version": "2.0.0-dev",
    "checks": {
      "configuration": "ok",
      "lifecycle": "ok",
      "database": "not_configured"
    }
  }
  ```
- **Response (`503 Service Unavailable` — Required DB Missing, Unreachable, or Timeout):**
  ```json
  {
    "status": "not_ready",
    "service": "neonova-api",
    "version": "2.0.0-dev",
    "checks": {
      "configuration": "ok",
      "lifecycle": "ok",
      "database": "not_ready"
    }
  }
  ```

### `GET /api/health` (Frontend Same-Origin Proxy — `apps/web`)

Implemented in `apps/web/src/app/api/health/route.ts` (`force-dynamic`, `4s` upstream timeout against `BACKEND_API_BASE_URL/api/v1/health`, `no-store` cache headers):

- **Response (`200 OK`):**
  ```json
  {
    "status": "connected",
    "checkedAt": "2026-12-30T12:00:00.000Z",
    "backend": {
      "status": "ok",
      "service": "neonova-api",
      "version": "2.0.0-dev"
    }
  }
  ```
- **Response (`503 Service Unavailable`):**
  ```json
  {
    "status": "unavailable",
    "checkedAt": "2026-12-30T12:00:00.000Z",
    "message": "Backend service is currently unreachable."
  }
  ```

---

## 3. Planned Endpoints (Not Implemented — Phase 2.6)

The following routes will be introduced in **Phase 2.6 — Authentication & User Management** and are **not operational** in Phase 2.5. State-changing cookie-authenticated routes (`POST`, `PATCH`, `DELETE`) will require double-submit `X-CSRF-Token` validation and allowed `Origin` checks.

### Authentication & Session Lifecycle (`/api/v1/auth/*`)

| Method | Path | Purpose | Auth | Request Schema | Response Schema | Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Create account (requires verified email) | None (Rate-limited) | `{ email, display_name, password }` | `UserRead` | `201`, `409`, `422`, `429` |
| `POST` | `/api/v1/auth/verify-email` | Verify email via one-time token | None (Rate-limited) | `{ token }` | `{ "status": "verified" }` | `200`, `400`, `429` |
| `POST` | `/api/v1/auth/login` | Issue `HttpOnly` access JWT, refresh, and CSRF cookies | None (Rate-limited) | `{ email, password }` | `UserRead` | `200`, `401`, `403`, `422`, `429` |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token & reissue access JWT | Refresh Cookie + CSRF | — | `{ "status": "refreshed" }` | `200`, `401`, `429` |
| `POST` | `/api/v1/auth/logout` | Revoke active refresh family & clear cookies | Cookie + CSRF | — | `{ "status": "logged_out" }` | `200` |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset token (generic `202`) | None (Rate-limited) | `{ email }` | `{ "status": "accepted" }` | `202`, `422`, `429` |
| `POST` | `/api/v1/auth/reset-password` | Reset password & revoke refresh tokens | None (Rate-limited) | `{ token, new_password }` | `{ "status": "password_reset" }` | `200`, `400`, `422`, `429` |

### Users & Preferences (`/api/v1/users/*`)

| Method | Path | Purpose | Auth & Ownership | Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users/me` | Current user profile | Required (Self) | `200`, `401` |
| `GET` | `/api/v1/users/me/preferences` | Current user preferences | Required (Self) | `200`, `401` |
| `PATCH` | `/api/v1/users/me/preferences` | Update theme/default model/UI preferences | Required (Self) + CSRF | `200`, `401`, `422` |

### Conversations & Messages (`/api/v1/conversations/*`)

Every resource endpoint will enforce `user_id == current_user.id` and return `404 NOT_FOUND` if a record does not exist or belongs to another user:

| Method | Path | Purpose | Auth & Ownership | Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/conversations` | Create conversation | Required (Owner) + CSRF | `201`, `401`, `422` |
| `GET` | `/api/v1/conversations` | List user's active conversations | Required (Owner) | `200`, `401` |
| `GET` | `/api/v1/conversations/{id}` | Get conversation metadata | Required (Owner) | `200`, `401`, `404` |
| `PATCH` | `/api/v1/conversations/{id}` | Rename or archive conversation | Required (Owner) + CSRF | `200`, `401`, `404`, `422` |
| `DELETE` | `/api/v1/conversations/{id}` | Soft-delete conversation | Required (Owner) + CSRF | `204`, `401`, `404` |
| `GET` | `/api/v1/conversations/{id}/messages` | List messages ordered by `sequence_number` | Required (Owner) | `200`, `401`, `404` |
| `POST` | `/api/v1/conversations/{id}/messages` | Persist message | Required (Owner) + CSRF | `201`, `401`, `404`, `422` |

## 4. Reserved Future Namespaces (Phases 3–5 — Not Implemented)

- `/api/v1/chat/*` — Phase 3 SSE streaming completions (`NOVA Chat` / `NOVA Playground`)
- `/api/v1/knowledge/*` — Phase 4 knowledge bases, uploads & RAG (`NOVA Knowledge`)
- `/api/v1/agents/*` — Phase 5 LangGraph workflows & web research (`NOVA Agents` / `Research`)
- `/api/v1/memory/*` — Phase 5 cross-thread memory (`NOVA Memory`)
- `/api/v1/connect/*` — Phase 5 MCP integrations (`NOVA Connect`)
- `/api/v1/analytics/*` — Phase 5 usage, cost & evaluation metrics (`NOVA Analytics` / `/usage`)
