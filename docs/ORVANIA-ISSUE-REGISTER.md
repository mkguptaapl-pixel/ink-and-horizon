# ORVANIA — Master Issue Register

Last reviewed: 16 December 2026  
Repository: `mkguptaapl-pixel/ink-and-horizon`

This register separates confirmed defects from pending implementation, external prerequisites, and owner-controlled release gates. A green CI run is evidence only for the exact commit and test scope shown; it is not production approval.

## Release blockers (resolve before any production release)

| ID | Priority | Area | Finding / acceptance criteria | Current status |
|---|---|---|---|---|
| B-01 | P0 | Migration-chain RLS test | Full PostgreSQL migration-chain test exposed an unset session variable and then a permission-grant mismatch when a fixed UUID was inserted into a column that intentionally disallows client-supplied IDs. The fixture now uses the DB-generated UUID, binds it to a valid session setting, and reads it consistently inside PL/pgSQL. | Fixes committed; exact-head full chain/RLS CI #278 pending. |
| B-02 | P0 | Live Storage denial harness | A transport error, 5xx, 404/missing object, or unexpected success must never count as a successful authorization denial. Require a real HTTP 400/403 response for upload and legacy-object download; add regression cases. | PR #31 exact-head CI #269 passed. PR #32 includes the same helper and is awaiting exact-head chain CI #276. |
| B-03 | P0 | Admin/Editor destructive permissions | Editor must not DELETE Authors or Books through direct API even if a broad permissive policy exists; Admin may delete. Preserve allowed Editor read/update. | PR #38 focused regression passed. Fix is now also in PR #33 fresh-install schema + final ordered migration; full-chain test #278 pending. Issue #35 remains open pending exact-head pass/review. |
| B-04 | P0 | Hosted Supabase verification | Isolated PostgreSQL does not prove hosted Supabase Auth, Storage, RLS, grants, and SDK error behavior. | No disposable hosted Supabase project is available. Live workflow is manual and requires a dedicated disposable project/environment and secrets. Do not use production. |
| B-05 | P0 | Migration chain integrity | There must be one canonical, lexically ordered migration chain shared by fresh install, fixture, and upgrade path. Avoid duplicate author-account migration definitions and ensure catalogue DELETE migration is ordered after baseline schema. | PR #33 fixture now includes all migrations in filename order, with Admin-only DELETE migration last; exact-head CI #278 pending. PR #11 remains a separate author portal branch and must be integrated without duplicate migration definitions. |
| B-06 | P0 | Manuscript upload lifecycle | Legacy direct client Storage access is intentionally blocked. Do not enable uploads until quarantine-first upload, validation, malware scanning, worker-only promotion, download authorization, retention, audit, and failure recovery are implemented and tested end-to-end. | Architecture/schema/prototype PRs #12–#25 exist; production-ready control plane not yet verified. Keep upload UI disabled. |
| B-07 | P0 | Author identity isolation | Live hosted Auth/RLS must prove invited/active author mapping, suspended-account denial, no self-registration, no mapping self-edit, and cross-author row/file isolation. | Browser tests are mocked; disposable PostgreSQL tests cover selected policies. Hosted verification pending. |

## Public website and Phase 1

| ID | Priority | Area | Finding / acceptance criteria | Current status |
|---|---|---|---|---|
| P-01 | P1 | Public website PR #1 | Exact-head CI run #252 passed 94 Playwright tests across desktop/mobile, including responsive widths 320/375/768/1024/1440. | PASS for tested branch scope; PR remains Draft/open and unmerged. |
| P-02 | P1 | Enquiry form | Current form hands off to the visitor's email client via `mailto:`; it does not persist or submit directly to a website backend. | Known limitation; either implement a secure backend submission path or label the handoff clearly. |
| P-03 | P1 | Live-site parity | Tests are against the development branch, not a deployed preview/live website. Verify all routes, canonical domain, forms, and interactions on a controlled staging deployment before production release. | Not verified. |
| P-04 | P1 | Authentication/Admin UI | Browser tests use mocked fixtures; they do not prove real Supabase sign-in, role checks, or Admin authorization. | Hosted integration pending. |

## Phase 2 workstream map (all PRs remain Draft/open unless explicitly updated)

| PR | Workstream | Main dependency / acceptance gate |
|---|---|---|
| #10 | Author portal architecture plan | Align plan with actual schema, invitation-only author onboarding, and secure role model. |
| #11 | Author sign-in foundation | Canonical author-account migration must be integrated into the single migration chain; verify RLS and fail-closed inactive mapping. |
| #12 | Manuscript workflow specification | Must match quarantine-first security contract and user-visible states. |
| #13 | Private manuscript Storage foundation | Private bucket and legacy access lockdown; do not expose client upload until full pipeline exists. |
| #14 | Manuscript workspace UI shell | No fake upload/processing actions; unavailable backend features remain disabled. |
| #15 | Manuscript processing security | Quarantine-first, least privilege, file validation, malware scanning, retention and audit requirements. |
| #16 | Processing runtime decision | Confirm runtime cost, data residency, privacy, and operational constraints. |
| #17 | Manuscript control-plane security contract | Contract must be reflected by schema, worker gateway, tests and audit logs. |
| #18 | Quarantine-first metadata schema | Validate schema against all later worker/control-plane migrations. |
| #19 | PostgreSQL job lease RPCs | Fenced leases, expiry, retries and concurrency tests. |
| #20 | Worker authentication gateway design | No service-role credentials in browser; short-lived worker identity and narrow capabilities. |
| #21 | Worker gateway prototype | Validate caller identity, scope, replay protection and denial paths. |
| #22 | Worker identity integration tests | Exercise real PostgreSQL roles and reject cross-tenant worker access. |
| #23 | Manuscript control-plane policy prototype | Ensure worker can only access authorized project/version and quarantined objects. |
| #24 | Upload-session policy hardening | Bind upload session, author, project, version, object key, expiry and size/type constraints. |
| #25 | Cross-row ownership integrity | Enforce ownership consistency at database level; test forged cross-row references. |
| #26 | Manuscript integrity PostgreSQL tests | Exact migration + RLS assertions must run in clean disposable PostgreSQL. |
| #27 | Full migration-chain and author RLS tests | Must consume the same canonical ordered migration files as deployment. |
| #28 | Disable legacy manuscript client Storage | Existing legacy objects remain private and client-inaccessible; worker-only access plan required. |
| #29 | Storage lockdown SQL tests | Include anonymous and authenticated users, pre-existing public bucket, broad permissive policy and retained legacy object. |
| #30 | Author-project RLS least-privilege fix | Ensure grants and policies both deny unauthorized operations. |
| #31 | Disposable live integration harness | Strict HTTP-status denial checks; transport errors and 5xx must fail the test. |
| #32 | Manual disposable Supabase workflow | Manual-only, protected environment, explicit confirmation, no production credentials; workflow presently gated to main. |
| #33 | Migration filename/dependency order | Clean-chain migration order, fixture parity, author isolation and Storage lockdown tests must pass on exact head. |
| #37 | Independent release-gate QA agent | QA findings must be evidence-based, exact-head scoped, and block release for unresolved critical findings. |
| #38 | Admin-only catalogue DELETE | Integrate migration into canonical chain after baseline schema; hosted compatibility still unverified. |

## Open coordinator/agent work items

Issues #2–#9 are workstream assignments rather than confirmed software defects. Keep them open until their deliverables are completed and reviewed.

| Issue | Workstream | Required deliverable |
|---|---|---|
| #2 | Coordinator | Sequenced roadmap, dependency map, risk register, milestone status. |
| #3 | UX | English-only premium UX spec, journeys, page map, MVP/later-phase split. |
| #4 | Frontend | Reusable responsive components and dashboard UI; no fake backend actions. |
| #5 | Backend/Security | Data model, RLS matrix, threat model, safe migration/rollback plan. |
| #6 | AI Platform | Provider abstraction, quotas, cost controls, human approval, privacy and failure contracts. |
| #7 | Publishing Operations | Transparent packages, print costing assumptions, fulfilment and royalty model. |
| #8 | QA/DevSecOps | Test strategy, accessibility/security/performance gates, release and rollback checklist. |
| #9 | Integration | API contracts, end-to-end author journey, migration and release integration plan. |
| #35 | Security issue | Resolve Editor/Admin DELETE mismatch through integrated schema/migration and regression evidence; linked PR #38. |

## Owner-controlled gates (not defects to bypass)

- Do not merge PRs, deploy, or apply migrations to production without explicit owner approval.
- Do not create or connect external Supabase projects, add credentials, or spend money without explicit owner approval.
- No production secrets, service-role keys, or real author manuscripts in CI.
- No manuscript uploads until the complete quarantine/scan/promote/download lifecycle passes security tests.
- Logo work remains deferred until the public website is complete.

## Latest verified progress — 16 December 2026

- PR #31 strict Storage denial helper: exact-head run #269 passed on commit `0ce52287b0d34bf79d04b8e532f8ac16e199f7af`.
- PR #32 manual workflow: exact-head run #272 passed on commit `91e965fc8af6311fd6fd53f08182fc774f85e02d`; latest head has additional changes and its full chain run #276 was still running at last check.
- PR #33 full migration chain: runs #259–#277 exposed successive fixture issues (unset GUC, denied explicit-ID INSERT, unbalanced DO delimiter, migration-order fixture mismatch). These were corrected in follow-up commits; exact-head run #278 is pending on `dcd8ce40afa0e987ddbfdd7b009e7c80d3129bf1`.
- PR #33 now includes the Admin-only catalogue DELETE schema and migration plus Editor/Admin RLS regression cases. This does not mean hosted Supabase validation has passed.
- PR #1 public-site CI run #252 passed 94 Playwright tests; PR remains Draft/unmerged.
- All PRs remain Draft/open. No production migration, deployment, or merge has occurred.

## Definition of done

1. Every P0 blocker is fixed and verified on the latest exact commit.
2. All migrations run in one canonical order from a clean disposable database.
3. All RLS tests cover author A/B, suspended author, editor, admin, anonymous, broad permissive policies, and Storage legacy-object access.
4. Live Storage denial assertions distinguish HTTP authorization denials from transport/server failures.
5. Hosted Supabase integration passes in a dedicated disposable project (never production), when such a project is explicitly provisioned.
6. Public website and all interactive controls are tested on staging; enquiry form behavior is explicit and functional.
7. QA agent publishes a final evidence-based PASS; release remains blocked until owner approval.
