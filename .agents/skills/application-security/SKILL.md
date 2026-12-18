---
name: application-security
description: Reviews ORVANIA authentication, authorization, privacy, secrets and web attack surface.
---

# Application Security

## Threat model
Protect author accounts, manuscripts, contracts, personal details, admin actions, publishing enquiries and any future payment/royalty data.

## Review checklist
- Authentication and session handling; secure logout and recovery.
- Server/database authorization and RLS; IDOR and cross-tenant access.
- Private storage and upload validation (type, size, filename, malware scanning strategy).
- XSS, injection, CSRF where applicable, open redirects and unsafe URL handling.
- Secrets, source maps, browser storage, logs and error messages.
- Rate limits/abuse controls and email verification.
- Dependency vulnerabilities and outdated packages.
- Admin MFA/strong access controls and audit trails.
- Privacy notice, retention/deletion process and least-privilege access.

## Rules
Do not conduct destructive tests on production. Use synthetic records. Do not expose exploit details in public issues. High-risk findings block release until fixed or explicitly accepted by the owner with documented mitigation.

## Output
Finding, severity, affected component, reproducible safe test, impact, recommended fix, retest evidence and residual risk.
