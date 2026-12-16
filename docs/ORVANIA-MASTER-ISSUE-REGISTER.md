# ORVANIA PUBLISHING — Master Audit Issue Register

**Audit baseline:** 16 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Website:** https://orvaniaglobal.com/  
**Status:** Initial source/repository audit; hosted production verification is not complete.

This register separates observed source/repository facts from unverified hosted behaviour. Severity is a release-priority assessment, not a claim of exploitability. A green CI result applies only to the exact commit and test scope recorded.

## Severity definitions

- **P0 — Critical release blocker:** credible risk of cross-user exposure, unauthorized destructive action, secret compromise, data loss, or unsafe manuscript access.
- **P1 — High:** important workflow/security gap that blocks the relevant feature or release milestone.
- **P2 — Medium:** incomplete regression coverage, operational weakness, or significant usability defect.
- **P3 — Low:** cosmetic or non-blocking improvement.

## Prioritized issues

| ID | Priority | Area | Finding and evidence | Current state | Required resolution / acceptance evidence |
|---|---|---|---|---|---|
| ORV-SEC-001 | P0 | Catalogue authorization | The current baseline schema uses `is_orvania_admin()` for Authors/Books DELETE, which permits both `admin` and `editor`. The Admin-only correction is proposed in Draft PR #38; it is not integrated into production. | Open; fix proposed | Independently review the migration and restrictive policies; run fresh-install and upgrade tests; prove Editor DELETE denied and Admin DELETE allowed for both tables, including broad permissive-policy regression; obtain owner approval before applying. |
| ORV-SEC-002 | P0 | Hosted security verification | Repository roadmap records hosted Supabase Auth/JWT, RLS, Storage and SDK denial behaviour as unverified. Isolated PostgreSQL tests do not prove hosted gateway behaviour. | Blocked by disposable environment | Use a dedicated disposable hosted Supabase project and synthetic accounts; verify anonymous/authenticated/Editor/Admin permissions, JWT identity and HTTP denial semantics; retain exact run evidence; never test against production. |
| ORV-FILE-001 | P0 | Manuscript security | No production-ready quarantine-first upload lifecycle is verified. Repository setup documentation says manuscript upload is not included; prototype/specification PRs are not deployed. | Keep upload disabled | Implement private quarantine, server-authorized upload sessions, content/signature validation, malware scanning, isolated parsing, worker-only promotion, ready-only downloads, retention, audit and recovery. Prove cross-author isolation and failure/replay tests in disposable hosted environment before enabling. |
| ORV-SEC-003 | P1 | Auth lifecycle | Current admin setup documentation lists password-reset UI, MFA and staff invitation as not included. Session expiry/revocation and recovery behaviour have not been hosted-verified in this audit. | Not implemented / unverified | Define account lifecycle; implement secure recovery and invitation flows; decide MFA policy; test expiry, revocation, invalid credentials and account suspension without weakening Supabase Auth. |
| ORV-FUNC-001 | P1 | Public catalogue | `ADMIN-SETUP.md` states the homepage book cards are not connected to the Supabase catalogue; Admin CRUD manages records separately. | Known limitation | Implement a safe public read integration using published books and visible authors only; add loading/empty/error states; verify RLS and desktop/mobile rendering. |
| ORV-FUNC-002 | P1 | Public enquiry | `ADMIN-SETUP.md` states the existing enquiry form opens an email draft and does not store submissions. Secure intake backend work exists only in Draft PRs and is not deployed/connected. | Not live | Complete backend security and disposable hosted validation; verify trusted client identity/rate limit, consent, validation, privacy/retention and Admin handling; only then connect the public form. |
| ORV-SEC-004 | P1 | Secrets and configuration | The browser config contains a Supabase publishable key. This key is intended for browser use and is not itself a secret; safety depends on strict RLS and server-side isolation of service-role credentials. No service-role key was observed in the inspected config. | No secret identified in inspected file; broader scan pending | Scan full repository history/current files and build output for secrets; confirm service-role/provider credentials exist only in protected server-side environments; rotate immediately if any real secret is found. |
| ORV-OPS-001 | P1 | Backup and recovery | Backup/restore and production rollback evidence were not established by this source audit. | Unverified | Document retention and backup settings; perform a restore rehearsal in a disposable environment; require verified backup and rollback plan before production schema changes. |
| ORV-TEST-001 | P2 | Admin UI regression | PR #47 exact head `94eca84e0089f6085a7f8df4d3c664840ca96454` completed Playwright CI successfully: 26/26 tests across Chromium desktop and mobile. Tests use isolated mocked Supabase data; login test verifies panel transitions but does not assert credential input values are cleared. | CI passed for scoped mock tests; coverage gap remains | Add explicit assertions that email/password inputs are empty after successful sign-in and logout, and test failed sign-in/autofill behaviour. Do not treat mock tests as hosted Auth evidence. |
| ORV-TEST-002 | P2 | Functional coverage | Current Admin Playwright suite covers selected Books/Authors CRUD paths using a mock adapter, not live database operations. Full form validation, error paths, concurrent edits and server-side role enforcement are not proven by these tests. | Partial mock coverage | Add negative/error/idempotency tests; retain mocked suite; separately run disposable hosted integration tests for actual RLS and database operations. |
| ORV-UX-001 | P2 | Responsive/accessibility | Existing CI includes desktop and Pixel 7 browser profiles, but this audit has not established full keyboard, screen-reader, WCAG 2.2 AA, or broad viewport coverage on the live domain. | Partially tested | Add automated accessibility checks and manual keyboard/screen-reader review; test 320, 375, 768, 1024 and 1440 px; verify focus, labels, contrast and reflow. |
| ORV-OBS-001 | P2 | Audit/monitoring | Repository setup documentation lists audit history as not included in the current Admin portal. | Not implemented | Define privacy-safe security/audit event model, retention, access controls and redaction; record privileged changes and failed access attempts without logging secrets or raw sensitive content. |

## Verified evidence at this baseline

- PR #47 is Draft/open and unmerged. Exact head: `94eca84e0089f6085a7f8df4d3c664840ca96454`.
- GitHub Actions run #49719230163 completed successfully on that exact head. Playwright reported **26 passed** across Chromium desktop and mobile. The suite uses mocked Supabase data.
- The inspected `supabase-schema.sql` baseline permits Admin/Editor catalogue writes, including DELETE, through the shared role predicate. PR #38 proposes an Admin-only DELETE correction and remains Draft.
- The inspected `ADMIN-SETUP.md` documents the homepage catalogue sync, manuscript upload, password reset UI, MFA, audit history and staff invitation as absent from the current first-stage portal.
- The public Supabase browser configuration uses a publishable key. It must be protected by RLS; it is not a service-role credential.
- The repository's existing roadmap records hosted disposable Supabase verification and production release as blocked.

## Audit boundaries and next actions

1. Continue read-only inspection of all routes, scripts, forms, workflows, migrations, policies and dependencies.
2. Refresh every PR head/base relationship and exact-head CI result before relying on its evidence.
3. Verify the live domain and hosted Supabase only through safe read-only checks or an explicitly approved disposable environment.
4. Do not apply migrations, alter production records, create buckets, enable uploads, merge PRs or deploy without explicit owner approval.
5. Update each issue with owner, exact evidence, linked change, test result and closure date. An issue is closed only after the acceptance evidence exists.

**Release recommendation:** BLOCK production release until all P0 items are resolved and verified, P1 release-critical workflows are complete, independent QA records PASS, and the owner explicitly approves deployment.
