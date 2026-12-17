# ORVANIA PUBLISHING — Current-State Audit & Safe Integration Plan

**Audit date:** 17 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Default branch inspected:** `main`  
**Audit branch:** `orvania/phase-0-platform-audit`

## 1. Verified current baseline

The current `main` branch is a static GitHub Pages website with a small Supabase-backed catalogue/admin layer.

| Area | Current state on `main` | Gap before launch-ready |
|---|---|---|
| Public homepage | Present in `index.html`; responsive editorial layout, book cards, language toggle and enquiry mailto flow | Verify all links, catalogue rendering, privacy copy, mobile accessibility and enquiry delivery |
| Publishing services | Present in `publishing-services.html` | Pricing/packages, service scope, legal terms and fulfilment status need completion |
| Supabase public catalogue | Browser uses URL + publishable key; homepage reads published books and public authors | Validate live RLS against a disposable project; prevent duplicate sample/live cards |
| Admin portal | `admin.html`; Auth sign-in and CRUD for books/authors | Verify latest login/action fixes, role boundaries, password recovery/MFA and audit trail |
| Author portal | Not present on `main` | Secure author-account mapping, account lifecycle and RLS are still in open PRs |
| Manuscript workspace | Not present on `main` | Storage, quarantine, file validation, versioning and processing remain staged PR work |
| Public author enquiries | Homepage prepares a local email draft | Secure backend intake and Admin inbox are open PR work; not connected/deployed |
| Payments and orders | Not implemented on `main` | Needs order lifecycle, gateway verification, refunds, tax and reconciliation |
| Royalties | Not implemented on `main` | Needs contract-aware ledger, import/reconciliation, statement audit and approval |
| Reader portal/digital library | Not implemented on `main` | Requires digital rights/licensing and fulfilment before enabling |
| AI services | Not implemented as production services on `main` | Requires server-side provider integration, quotas, cost controls and human approval |

## 2. Security and preservation observations

- The browser configuration contains a Supabase project URL and publishable key. These are intended for browser use; never add service-role or secret keys to frontend files.
- The current admin and public catalogue depend on Supabase RLS. Frontend checks are not a substitute for database policies.
- The production Supabase project must not be used for experimental RLS/storage testing or disposable fixtures.
- No Supabase SQL was run, no hosted data was changed and no production deployment was performed during this audit.
- No manuscript upload, payment, royalty or digital-library capability should be advertised as operational until its backend, security tests and fulfilment process are verified.

## 3. Open pull-request landscape

The repository contains a large set of open, interdependent PRs. The following were inspected as a representative integration sample:

| PR | Scope | Base | Observed check state / integration note |
|---|---|---|---|
| #1 | English-only public-site baseline | `main` | GitHub currently reports non-mergeable; resolve before using as a dependency |
| #10 | Author portal architecture plan | `main` | Review plan against current product/security requirements |
| #11 | Author sign-in foundation | PR #1 branch | Depends on Phase 1 baseline; do not merge independently of its base |
| #14 | Manuscript workspace UI shell | Manuscript storage foundation branch | UI controls intentionally disabled; dependent stack |
| #38 | Admin-only catalogue DELETE RLS | `main` | PostgreSQL RLS check reported success; SQL remains unapplied to hosted projects |
| #47 | Admin duplicate-action/login-state fix | `main` | Desktop/mobile Playwright checks reported success; review patch before integration |
| #49 | Public catalogue duplicate prevention | `main` | Desktop/mobile Playwright checks reported success; overlaps test/config files with #47 |
| #41–#42 | Secure enquiry backend and Admin inbox | Stacked on Phase 2 migration branch | Not deployed; hosted disposable validation and privacy review required |
| #51 | Security-definer search-path hardening | Phase 2 migration branch | Must be included before any dependent author-account migration is released |

Check results above are observations of the exact PR head commits returned by GitHub at audit time. They are not a claim that the changes have been merged, deployed or validated against the production Supabase project.

## 4. Recommended integration order

1. **Resolve Phase 1 baseline:** review PR #1's mergeability and CI; keep public-site behaviour backward-compatible.
2. **Integrate isolated direct-to-main fixes:** review #47 and #49 together because both modify shared Playwright configuration/workflow files. Re-run the complete suite after integration.
3. **Review database permission hardening:** review #38 SQL and its regression tests. Keep migration unapplied until the owner approves the exact target and rollback plan.
4. **Complete planning and release controls:** reconcile the issue register, page-functionality inventory, access matrix and QA release gate into one authoritative backlog.
5. **Author portal:** review #10/#11 and the dependent account-mapping/RLS changes. Do not expose author data until cross-author tests pass.
6. **Manuscript workflow:** review the full dependency chain #12–#33 in order. Keep upload disabled until private Storage, quarantine, worker identity, metadata integrity and hosted disposable tests pass.
7. **Enquiry workflow:** review #41–#48 in order. Connect the public form only after backend abuse controls, Admin inbox permissions, privacy/retention and disposable integration checks pass.
8. **Business modules:** implement orders/pricing first, then payment ledger and royalty reconciliation; require provider confirmation and human approval for sensitive financial actions.
9. **Reader and AI expansion:** only after rights, licensing, data isolation, provider costs, quotas and support processes are defined.

## 5. Release gates

A feature is not "complete" merely because its page exists. Each release must have:

- A real backend contract and explicit data ownership model.
- RLS and storage policies tested with anonymous, Author A, Author B, Editor and Admin roles where applicable.
- Positive, negative and cross-tenant tests.
- Desktop and mobile UI regression checks.
- Loading, empty, success and error states.
- Accessibility and basic performance checks.
- Privacy, retention and legal review for personal/manuscript/financial data.
- Exact test evidence, changed-file list, migration/deployment steps and rollback notes.
- Owner approval before merge to `main`, hosted migration or production deployment.

## 6. Scope discipline

The platform will be delivered in working releases, not by creating hundreds of AI agents or enabling every integration at once. Shared services (identity, permissions, audit, job queue, notifications, billing and observability) should be built once and reused by departments.

**Immediate next engineering task:** review the direct-to-main PR patches (#47 and #49) for overlapping changes, then prepare one small integration PR with the combined regression suite. No merge or production release is authorised by this audit document.
