# ORVANIA PUBLISHING — QA, Accessibility and DevSecOps Strategy

**Status:** Release assurance plan; a test listed here is not considered passed until an exact run/report exists.

## Quality objectives
- Protect existing public site, sign-in and catalogue workflows.
- Prevent cross-author access and unauthorised Admin/Editor operations.
- Keep manuscripts private and prevent unsafe processing.
- Ensure all visible controls have real behaviour and understandable states.
- Prevent cost, payment, royalty and AI quota errors.
- Make releases reproducible, reversible and evidence-based.

## Test layers
| Layer | Tools / environment | Required evidence |
|---|---|---|
| Static | syntax checks, lint, type/schema validation, secret scanning | CI logs, no leaked credentials |
| Unit | Node test runner / Playwright component-level checks | edge cases, deterministic fixtures |
| Integration | Disposable PostgreSQL, mock provider, local storage adapter | migrations, RLS, transaction and adapter behaviour |
| E2E | Playwright Chromium desktop + mobile emulation | route, form, auth and user journey results |
| Accessibility | axe/Playwright checks + keyboard/manual review | WCAG issue list and remediation |
| Performance | Lighthouse/Web Vitals, bounded load tests | LCP/INP/CLS and API latency evidence |
| Security | RLS, Storage, role, worker, secret and dependency checks | explicit allow/deny matrix |
| Hosted staging | dedicated disposable Supabase project | Auth/JWT/Storage/RLS/SDK evidence; never production |

## Minimum regression matrix
- Public pages: navigation, all links, canonical URLs, SEO metadata, responsive overflow.
- Buttons/forms: valid/invalid/duplicate submissions, error/retry, disabled/unavailable, keyboard.
- Sign-in: valid, invalid, expired session, password recovery, role routing, inactive mapping.
- Author isolation: Author A/B read/write/update/delete/download tests for every tenant table and object.
- Admin/Editor: explicit read/insert/update/delete matrix; broad permissive policy bypass tests.
- Storage: private bucket, pre-existing public bucket corrected, anonymous/authenticated denial, exact legacy object known to exist, no 404 false-positive, no network/5xx false-positive.
- Manuscript: file type/size/signature mismatch, malformed archive, decompression bomb, malware test fixture, duplicate, expiry, replay, retry, orphan cleanup, quarantine cannot be downloaded.
- Worker: principal identity, job-type capability, competing claim, lease expiry, fencing generation, revoke, one-object capability.
- AI: prompt injection, schema invalid, timeout, rate limit, retry, cancellation, quota reservation/release, no double charge, original file unchanged.
- Publishing: print formula, rounding, tax assumptions, quote expiry, proof approval, payment idempotency, refunds and royalty reconciliation.
- Privacy: consent, account export/deletion, retention expiry, log redaction and least-privilege support access.

## Release gates
**P0 — Must pass:** authentication, RLS/tenant isolation, Storage privacy, destructive role boundaries, migration order, payment/royalty integrity, no secrets, no data loss.  
**P1 — Must pass before public feature release:** critical journey E2E, accessibility blockers, responsive layout, error handling, form success/failure, security headers.  
**P2 — Monitor and improve:** performance budgets, analytics quality, non-critical visual regressions and operational dashboards.

## CI design
- Run deterministic tests on every PR.
- Use separate disposable PostgreSQL service database per job.
- Never connect standard PR CI to hosted Supabase or use production secrets.
- Keep live Supabase validation manually triggered, protected environment, explicit disposable confirmation, and dedicated test accounts.
- Pin major action versions or immutable SHAs according to repository policy.
- Upload test reports and retain exact commit/run identifiers.
- Cancel stale duplicate runs only where safe; do not cancel migration/security validation mid-run without recording it.

## Defect severity
- **P0 Critical:** cross-tenant data exposure, auth bypass, public manuscript, secret leakage, data loss, financial corruption. Block release immediately.
- **P1 High:** major journey unusable, wrong pricing/royalty, destructive action mismatch, broken enquiry.
- **P2 Medium:** non-critical UX, accessibility issue with workaround, intermittent non-sensitive failure.
- **P3 Low:** cosmetic inconsistency or minor content issue.

Every defect report includes exact commit, environment, steps, expected/actual, logs/screenshots, data impact and regression test.

## Current evidence policy
Record exact commit and workflow run. A test that is skipped, mocked, not executed or run on another SHA is not evidence for the current head. PostgreSQL fixture success does not prove hosted Supabase behaviour. Live domain appearance does not prove every button or form works.

## Release checklist
- [ ] All P0 defects closed with exact-head evidence.
- [ ] Migration fresh-install and upgrade path tested.
- [ ] RLS and Storage isolation matrix passed.
- [ ] No service-role/provider secrets in browser or repository.
- [ ] Playwright desktop/mobile and accessibility checks passed.
- [ ] Enquiry/payment/royalty flows have real backend and reconciliation.
- [ ] Staging smoke test completed.
- [ ] Backup and restore evidence available before production schema changes.
- [ ] Rollback/forward-fix plan approved.
- [ ] Independent QA PASS and explicit owner release approval.
