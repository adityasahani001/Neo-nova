# Security Remediation — Historical vs. New Exposures

## 1. Historical vs. New Secret Exposure Boundary

| Category | Scope | Current Status | Verification Basis & Control Mechanism |
| :--- | :--- | :--- | :--- |
| **Historical Exposures (Legacy V1 Commits)** | Pre-`v1.0.0` commits on `script.js` (`2019c15`, `4b2e1db`, `92a2a85`) | **OWNER-CONFIRMED REMEDIATED (24 December 2026)** | Repository owner confirmed manual API key revocation, Programmable Search Engine review, and GCP billing review on **24 December 2026** *(external cloud consoles not independently inspected via repo tooling)*. Git history is **not** rewritten so `legacy/v1` and `v1.0.0` remain immutable. |
| **Current Working Tree & Active V2 Branches** | Active tracked files on `main` (through `70eca02`) and `docs/database-setup` | **CLEAN (Repo Scan + PR CI Gates)** | Server-only `pydantic-settings` / server-side Next.js route config, targeted `.gitignore` secret exclusions, and Gitleaks `secret-scan` running on PRs to `main` (`PR #2`–`PR #6`). |

## 2. Historical Findings Inventory (Preserved for Audit; No Secret Values Reproduced)

| Commit | Timestamp | File | Identifier | Classification | Historical Audit Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2019c15`, `4b2e1db` | `2025-04-11` | `script.js` | `API_KEY_GEMINI` | **Secret API Credential** (Gemini / Generative Language API) | **Owner-Confirmed Revoked (24 Dec 2026)** |
| `2019c15`, `4b2e1db` | `2025-04-11` | `script.js` | `API_KEY_GOOGLE` | **Secret API Credential** (Google Custom Search API) | **Owner-Confirmed Revoked (24 Dec 2026)** |
| `2019c15`, `4b2e1db`, `92a2a85` | `2025-04-11` – `2025-04-12` | `script.js` | `CX` | **Non-Secret Configuration Identifier** (Programmable Search Engine ID) | **Owner-Confirmed Reviewed (24 Dec 2026)** |

*Independently Verified Repository Evidence:* Static inspection across all repository commits confirms zero `.env` files, service account `.json` files, PEM private key blocks, or OpenAI API key tokens were ever committed, and `legacy/v1` / `v1.0.0` remain intact at `b4e6aa5`.

## 3. Remediation & Verification Record

| Evidence Type | Items Covered | Status |
| :--- | :--- | :--- |
| **Owner-Confirmed Actions (24 December 2026)** | 1. Deleted exposed Google Cloud & Custom Search API keys (`API_KEY_GOOGLE`).<br>2. Deleted exposed Gemini API key (`API_KEY_GEMINI`) in Google AI Studio.<br>3. Reviewed Programmable Search Engine (`CX`) configuration.<br>4. Completed Google Cloud billing and historical API usage review. | **Owner-Confirmed** *(not independently verifiable from local Git/workspace inspection)* |
| **Independently Verified Repo Controls** | Removal of V1 root runtime files from `main`, zero tracked `.env`/credential JSON files, targeted `.gitignore` secret exclusions, and server-only environment boundaries. | **Verified** |
| **Phases 2.2 – 2.5 Merges (`main`)** | Monorepo (`PR #2` `9dbb08c`), Core Backend (`PR #3` `093b09e`), Frontend (`PR #4` `2eb0734`), and PostgreSQL Database Foundation (`PR #5` `58781e4`, `PR #6` `70eca02`) merged into `main` with CI `secret-scan` active on PR workflows. | **Completed (Phases 2.2–2.5)** |
| **Future Phase 3 Requirement** | Issue fresh, API-restricted, quota-capped dev/prod credentials injected exclusively via server-side environment variables when AI providers are integrated. | **Future (Phase 3)** |
