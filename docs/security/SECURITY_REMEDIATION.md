# Security Remediation — Historical vs. New Exposures

## 1. Historical vs. New Secret Exposure Boundary

| Category | Scope | Current Status | Control Mechanism |
| :--- | :--- | :--- | :--- |
| **Historical Exposures (Legacy V1 Commits)** | Pre-`v1.0.0` commits on `script.js` (`2019c15`, `4b2e1db`, `92a2a85`) | **PENDING OWNER CONFIRMATION** | Manual revocation/rotation in GCP & Google AI Studio + billing audit. Git history is **not** rewritten to preserve `legacy/v1` and `v1.0.0`. |
| **Current `HEAD` & Active V2 Branches** | Active tracked files on `main` and `chore/monorepo-foundation` (after `b4e6aa5`) | **VERIFIED CLEAN** | Server-only `pydantic-settings` / server-side Next.js route env config, targeted `.gitignore` secret exclusions, and Gitleaks CI scanning on PRs and pushes to `main`. |

## 2. Historical Findings Inventory (No Secret Values Reproduced)

| Commit | Timestamp | File | Identifier | Classification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2019c15`, `4b2e1db` | `2025-04-11` | `script.js` | `API_KEY_GEMINI` | **Secret API Credential** (Gemini / Generative Language API) | **PENDING REVOCATION** |
| `2019c15`, `4b2e1db` | `2025-04-11` | `script.js` | `API_KEY_GOOGLE` | **Secret API Credential** (Google Custom Search API) | **PENDING REVOCATION** |
| `2019c15`, `4b2e1db`, `92a2a85` | `2025-04-11` – `2025-04-12` | `script.js` | `CX` | **Non-Secret Configuration Identifier** (Programmable Search Engine ID) | **PENDING REVIEW** |

*Verified Absence:* Zero `.env` files, service account `.json` files, PEM private key blocks, or OpenAI API key tokens were ever committed across all 153 repository commits.

## 3. Owner Manual Remediation Checklist

> **Gate:** New live AI API credentials must **not** be provisioned for Phase 3 until items 1–4 are confirmed complete by the repository owner.

1. **[PENDING] Revoke Google Cloud & Custom Search API Keys:** Delete all API keys created on or before `2025-04-11` in **Google Cloud Console -> APIs & Services -> Credentials**; remove any unused `v1.0.0` Dialogflow service account keys.
2. **[PENDING] Revoke Gemini API Key:** Delete exposed keys in **Google AI Studio -> API Keys** (`aistudio.google.com`).
3. **[PENDING] Review Programmable Search Engine (`CX`):** Confirm in Programmable Search Engine Console that the search engine configuration was not altered; optionally recreate when search tooling is reintroduced in Phase 5.
4. **[PENDING] Audit Usage & Billing:** Review GCP Billing Reports and API metrics from `2025-04-11` to present for anomalous traffic or charges; enable billing budget alerts.
5. **[FUTURE — Phase 3] Issue Restricted Credentials:** Create separate dev/prod keys restricted strictly to the required API, capped by per-minute/daily quotas, and injected only via server-side environment variables.
