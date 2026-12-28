# API Contracts — NEO NOVA 2.0 (`/api/v1`)

All endpoints accept and return `application/json`. Errors use a sanitized envelope:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Conversation not found.",
    "request_id": "7f3c9b2e1a444d5c9a1234567890abcd"
  }
}
```

Validation errors (`422`) include a sanitized `details` array (`loc`, `msg`, `type`) without raw input values. All responses include `X-Request-ID` and baseline security headers.

State-changing cookie-authenticated routes (`POST`, `PATCH`, `DELETE`) require CSRF validation (`X-CSRF-Token` header matching double-submit cookie + allowed `Origin`).

## 1. Health & Readiness

| Method | Path | Purpose | Auth | Response | Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | **Liveness** — operates with **no external dependencies** | None | `{ "status": "ok", "service": "neonova-api", "version": "2.0.0-dev" }` | `200` |
| `GET` | `/api/v1/ready` | **Readiness** — verifies configuration, lifecycle, and bounded DB `SELECT 1` connectivity (does not verify Alembic migration completeness) | None | `{ "status": "ready", "service": "neonova-api", "version": "2.0.0-dev", "checks": { "configuration": "ok", "lifecycle": "ok", "database": "ok" \| "not_configured" } }` (`dev`/`test` allow `not_configured` unless `DB_REQUIRED=true`; `staging`/`production` require `"ok"`) or `503` `not_ready` | `200`, `503` |

## 2. Authentication & Session Lifecycle (Planned — Phase 2.6)

| Method | Path | Purpose | Auth | Request Schema | Response Schema | Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Create account (requires email verification before public open signup) | None (Rate-limited) | `{ email, full_name, password }` | `UserRead` (+ verification flow) | `201`, `409`, `422`, `429` |
| `POST` | `/api/v1/auth/verify-email` | Verify account email with one-time token | None (Rate-limited) | `{ token }` | `{ "status": "verified" }` | `200`, `400`, `429` |
| `POST` | `/api/v1/auth/login` | Authenticate credentials; sets `HttpOnly` access, refresh, and CSRF cookies | None (Rate-limited) | `{ email, password }` | `UserRead` | `200`, `401`, `403` (unverified), `422`, `429` |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token (`token_family_id` reuse detection) & reissue access JWT | Refresh Cookie + CSRF | — | `{ "status": "refreshed" }` | `200`, `401`, `429` |
| `POST` | `/api/v1/auth/logout` | Revoke active refresh family & clear auth cookies | Cookie + CSRF | — | `{ "status": "logged_out" }` | `200` |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset token (always returns generic `202`) | None (Rate-limited) | `{ email }` | `{ "status": "accepted" }` | `202`, `422`, `429` |
| `POST` | `/api/v1/auth/reset-password` | Reset password & revoke all active refresh tokens | None (Rate-limited) | `{ token, new_password }` | `{ "status": "password_reset" }` | `200`, `400`, `422`, `429` |

## 3. Users & Preferences (Planned — Phase 2.6)

| Method | Path | Purpose | Auth & Ownership | Request Schema | Response Schema | Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users/me` | Current user profile | Required (Self) | — | `{ id, email, full_name, email_verified_at, created_at }` | `200`, `401` |
| `GET` | `/api/v1/users/me/preferences` | Current user settings | Required (Self) | — | `{ theme, default_model, ui_settings, updated_at }` | `200`, `401` |
| `PATCH` | `/api/v1/users/me/preferences` | Update theme/settings | Required (Self) + CSRF | `{ theme?, default_model?, ui_settings? }` | `UserPreferenceRead` | `200`, `401`, `422` |

## 4. Conversations & Messages (Planned — Phase 2.6 Routes over Phase 2.5 Schema)

Every resource endpoint enforces `user_id == current_user.id` and returns `404` when a record does not exist or belongs to another user.

| Method | Path | Purpose | Auth & Ownership | Request Schema | Response Schema | Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/conversations` | Create conversation | Required (Owner) + CSRF | `{ title? }` | `ConversationRead` | `201`, `401`, `422` |
| `GET` | `/api/v1/conversations` | List user's active conversations | Required (Owner) | Query: `limit` (`<=100`), `offset`, `archived` | `{ items: ConversationRead[], total }` | `200`, `401` |
| `GET` | `/api/v1/conversations/{id}` | Get conversation metadata | Required (Owner) | — | `ConversationRead` | `200`, `401`, `404` |
| `PATCH` | `/api/v1/conversations/{id}` | Rename or archive conversation | Required (Owner) + CSRF | `{ title?, is_archived? }` | `ConversationRead` | `200`, `401`, `404`, `422` |
| `DELETE` | `/api/v1/conversations/{id}` | Soft-delete conversation | Required (Owner) + CSRF | — | `204 No Content` | `204`, `401`, `404` |
| `GET` | `/api/v1/conversations/{id}/messages` | List messages ordered chronologically | Required (Owner) | Query: `limit` (`<=100`), `offset` | `{ items: MessageRead[], total }` | `200`, `401`, `404` |
| `POST` | `/api/v1/conversations/{id}/messages` | Persist message (Phase 2 persistence before Phase 3 AI) | Required (Owner) + CSRF | `{ content, role?: "user", message_metadata? }` | `MessageRead` | `201`, `401`, `404`, `422` |

## 5. Reserved Future Namespaces (Not Implemented in Phase 2)

- `/api/v1/chat/*` — Phase 3 SSE streaming completions (`NOVA Chat` / `NOVA Playground`)
- `/api/v1/knowledge/*` — Phase 4 knowledge collections, uploads & RAG (`NOVA Knowledge`)
- `/api/v1/agents/*` — Phase 5 LangGraph workflows & web research (`NOVA Agents` / `Research`)
- `/api/v1/memory/*` — Phase 5 cross-thread memory (`NOVA Memory`)
- `/api/v1/connect/*` — Phase 5 MCP integrations (`NOVA Connect`)
- `/api/v1/analytics/*` — Phase 5 usage, cost & evaluation metrics (`NOVA Analytics`)
