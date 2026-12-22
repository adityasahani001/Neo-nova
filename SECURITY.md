# Security Policy

## Supported Versions

| Version / Branch | Status | Support Scope |
| :--- | :--- | :--- |
| **`2.0.0-dev` (`main`)** | Active Development | Full security fixes, dependency updates, and CI secret scanning. |
| **`1.0.0` (`legacy/v1` / tag `v1.0.0`)** | Archived Academic Prototype | Unsupported / frozen historical reference. Do not deploy `v1.0.0` to production. |

## Reporting a Vulnerability

If you discover a security vulnerability in NEO NOVA:

1. **Do not** open a public GitHub issue containing exploit details, credentials, or sensitive payloads.
2. Report privately to the maintainer via the contact email listed in `README.md` or GitHub Private Vulnerability Reporting (if enabled on the repository).
3. Include affected endpoint/file paths, reproduction steps, and potential impact.

## Security Commitments (v2.0+)

- All secrets are injected via environment variables and never committed to source control.
- Pull requests to `main` undergo automated secret scanning (Gitleaks), dependency audits, and cross-user authorization testing.
