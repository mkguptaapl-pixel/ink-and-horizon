# ORVANIA — Master Issue Register

Last reviewed: 16 December 2026  
Repository: `mkguptaapl-pixel/ink-and-horizon`

This register separates confirmed defects from pending implementation, external prerequisites, and owner-controlled release gates. A green CI run is evidence only for the exact commit and test scope shown; it is not production approval.

## Release blockers (resolve before any production release)

| ID | Priority | Area | Finding / acceptance criteria | Current status |
|---|---|---|---|---|
| B-01 | P0 | Migration-chain RLS test | Full PostgreSQL migration-chain test exposed an unset session variable and then a permission-grant mismatch when a fixed UUID was inserted into a column that intentionally disallows client-supplied IDs. The fixture now uses the DB-generated UUID, binds it to a valid session setting, and reads it consistently inside PL/pgSQL. | <strong>PASS</strong> on exact-head overall CI #281, commit `1b41dc6f3c04cb018ce4b4d5f3bdc5719dc61921`. |
| B-02 | P0 | Live Storage denial harness | A transport error, 5xx, 404/missing object, or unexpected success must never count as a successful authorization denial. Require a real HTTP 400/403 response for upload and legacy-object download; add regression cases. | <strong>PASS</strong> for code-level assertions: PR #31 run #269 and PR #32 run #276 both passed. Hosted SDK behavior remains unverified. |
| B-03 | P0 | Admin/Editor destructive permissions | Editor must not DELETE Authors or Books through direct API even if a broad permissive policy exists; Admin may delete. Preserve allowed Editor read/update. | <strong>PASS</strong> in PR #33 exact-head full-chain CI #281 and focused PR #38 run #8. Issue #35 code fix is resolved in open PR #33; keep issue open until owner-approved merge. |
| B-04 | P0 | Hosted Supabase verification | Isolated PostgreSQL does not prove hosted Supabase Auth, Storage, RLS, grants, and SDK error behavior. Also prove rate-limit IP provenance on the exact Edge Function route: default Supabase URL versus externally proxied custom domain. Supabase documents `sb-forwarded-for` secret-based forwarding for externally proxied Cloudflare custom domains; do not assume `cf-connecting-ip` alone is trustworthy on that route. | No disposable hosted Supabase project is available. Live workflow is manual and requires a dedicated disposable project/environment and secrets. Do not use production. Hosted IP-header provenance remains unverified. |
| B-05 | P0 | Migration chain integrity | There must be one canonical, lexically ordered migration chain shared by fresh install, fixture, and upgrade path. Avoid duplicate author-account migration definitions and ensure catalogue DELETE migration is ordered after baseline schema. | <strong>PASS</strong> for PR #33's clean isolated fixture on exact-head CI #281; author-account migration and Admin DELETE migration are both included once in filename order. Author Portal UI branch remains separate/unmerged. |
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
| #43 | Enquiry rate-limit hardening | Single-candidate client-IP parsing, fail-closed trust gate, Admin inbox error-state fix, provider-neutral notification architecture; no provider or delivery. |
| #44 | Disposable IP-provenance QA runbook | Documentation-only operator plan for exact-route spoofing verification on a dedicated disposable Supabase project; no probe deployed and no project configured. |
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

## Prototype CI evidence (scope-limited)

The following are exact-head CI results for the named PR commits. They validate only the described prototype/test scope; they do not authorize production use.

| PR | CI run | Result | QA interpretation |
|---|---:|---|---|
| #13 | #35 | PASS | Private Storage foundation tests; browser upload remains disabled pending quarantine pipeline. |
| #14 | #50 | PASS | Manuscript workspace UI shell tests; UI shell is not a live upload workflow. |
| #15 | #96 | PASS | Quarantine-first processing security specification/tests; no deployed scanner. |
| #16 | #54 | PASS | Hybrid runtime decision documentation; not a deployed worker. |
| #17 | #97 | PASS | Control-plane security contract; contract only. |
| #18 | #98 | PASS | Fail-closed metadata schema draft; not a production migration. |
| #19 | #99 | PASS | Fenced PostgreSQL job-lease RPC prototype; requires integration with real worker identity. |
| #20 | #100 | PASS | Worker gateway least-privilege design; no live authentication service. |
| #21 | #101 | PASS | Adapter-driven worker gateway policy tests; fake adapters only. |
| #22 | #102 | PASS | Disposable PostgreSQL worker identity and lease tests; Supabase pooler/JWT not validated. |
| #23 | #109 | PASS | Local manuscript control-plane policy prototype; no real Storage/JWT/outbox integration. |
| #24 | #115 | PASS | Upload-session binding hardening unit tests; fake adapters only. |
| #25 | #116 | FAIL | Browser installation failed; downstream PR #26 covers the SQL migration test. |
| #26 | #120 | PASS | Disposable PostgreSQL cross-row ownership migration tests. |
| #28 | #254 | PASS | Legacy Storage client lockdown regression. |
| #29 | #255 | PASS | Storage lockdown SQL tests including anonymous access. |
| #30 | #256 | PASS | Author-project least-privilege RLS test. |
| #31 | #269 | PASS | Strict Storage denial helper and safety-gate assertions. |
| #32 | #276 | PASS | Manual disposable Supabase workflow contract and website test suite. |
| #33 | #281 | PASS | Full canonical migration chain, RLS, Admin/Editor DELETE and Playwright. |
| #38 | #8 | PASS | Focused Admin-only catalogue DELETE PostgreSQL regression. |
| #41 | #49702746205 | PASS | Secure public enquiry Edge Function validation, ordered migration chain, browser-role denial, PostgreSQL rate-limit/RLS and Playwright; hosted deployment remains unverified. |
| #42 | #49703618591 | PASS | Admin-only enquiry inbox; restrictive Admin-only SELECT/status UPDATE RLS, Editor/anonymous denial, immutable PII and Playwright mock UI tests. Hosted Auth/JWT validation remains unverified. |
| #45 | #49711833952 | IN PROGRESS | Documentation-only anti-abuse review identifies honeypot-before-rate-limit bypass; exact-head workflow #312 pending. No runtime change. |
| #43 | #49710853850 | PASS | Exact head `d1a1e2c1d884216086d05e5ad4e549e79b4c0ec1`: Deno validation, migration fixture/order checks, disposable PostgreSQL full-chain/RLS, disposable-workflow safety contracts, and Playwright website tests all passed. Hosted gateway-header trust remains unverified. |

**Important:** Passing CI on a draft/prototype does not make that feature production-ready. PRs #13–#24 explicitly remain design/prototype work until the live Supabase identity, storage, transaction, worker and quarantine lifecycle gates are implemented and verified.

## Open coordinator/agent work items

Issues #2–#9 are workstream assignments rather than confirmed software defects. Keep them open until their deliverables are completed and reviewed.

| Issue | Workstream | Required deliverable |
|---|---|---|
| #2 | Coordinator | Sequenced roadmap, dependency map, risk register, milestone status. | Existing master roadmap + opportunity plan + this issue register; consolidated in PR #39. Keep open for owner roadmap/sprint acceptance. |
| #3 | UX | English-only premium UX spec, journeys, page map, MVP/later-phase split. | Delivered in PR #39: ORVANIA-UX-SPEC.md. Pending UX review. |
| #4 | Frontend | Reusable responsive components and dashboard UI; no fake backend actions. | PR #14 provides a UI shell; actual connected dashboard/services and complete interaction coverage remain implementation work. |
| #5 | Backend/Security | Data model, RLS matrix, threat model, safe migration/rollback plan. | Design delivered in PR #39: ORVANIA-BACKEND-SECURITY.md. Hosted Supabase/production implementation remains blocked. |
| #6 | AI Platform | Provider abstraction, quotas, cost controls, human approval, privacy and failure contracts. | Design delivered in PR #39: ORVANIA-AI-PLATFORM.md. Provider integration remains pending. |
| #7 | Publishing Operations | Transparent packages, print costing assumptions, fulfilment and royalty model. | Design delivered in PR #39: ORVANIA-PUBLISHING-OPERATIONS.md. Supplier quotes and market validation remain pending. |
| #8 | QA/DevSecOps | Test strategy, accessibility/security/performance gates, release and rollback checklist. | Strategy delivered in PR #39: ORVANIA-QA-STRATEGY.md. Hosted/staging gates remain pending. |
| #9 | Integration | API contracts, end-to-end author journey, migration and release integration plan. | Plan delivered in PR #39: ORVANIA-INTEGRATION-PLAN.md. Live external integration remains pending. |
| #35 | Security issue | Resolve Editor/Admin DELETE mismatch through integrated schema/migration and regression evidence; linked PR #38. |

## Owner-controlled gates (not defects to bypass)

- Do not merge PRs, deploy, or apply migrations to production without explicit owner approval.
- Do not create or connect external Supabase projects, add credentials, or spend money without explicit owner approval.
- No production secrets, service-role keys, or real author manuscripts in CI.
- No manuscript uploads until the complete quarantine/scan/promote/download lifecycle passes security tests.
- Logo work remains deferred until the public website is complete.

## Latest verified progress — 16 December 2026

- PR #31 strict Storage denial helper: exact-head run #269 passed on commit `0ce52287b0d34bf79d04b8e532f8ac16e199f7af`.
- PR #32 manual workflow: exact-head run #276 passed on commit `c8886503eb6ec04c25f688f9f36a8da0394e5efc`.
- PR #33 exact-head overall CI run #281 passed on commit `1b41dc6f3c04cb018ce4b4d5f3bdc5719dc61921`; all static checks, PostgreSQL migrations/RLS, Admin/Editor DELETE regression, and Playwright website tests succeeded.
- PR #33 now includes the Admin-only catalogue DELETE schema and final ordered migration; issue #35's code fix is validated in the open integration branch.
- PR #38 focused Admin DELETE CI run #8 passed; PR #1 public-site CI run #252 passed 94 Playwright tests.
- PR #39 adds specialist workstream specifications for UX, backend/security, AI platform, publishing operations, QA and integration. Issues #2–#9 were updated with links; issue #4 still requires frontend implementation. PR #39 is Draft/docs-only.
- PR #41 exact-head CI run #49702746205 passed on commit `bc99789e9579b7a599fadc6cf81c953cdabe52c7`; public enquiry validation, full PostgreSQL migration chain/RLS, rate-limit assertions and Playwright passed.
- PR #42 exact-head CI run #49703618591 passed on commit `924dbaeda490c5630768b51e9f9158d5c7f5b072`; Admin-only enquiry inbox migration, Editor/anonymous denial, status-only update and Playwright tests passed. PR #42 is based on PR #41 and remains Draft.
- PR #43 is a Draft follow-on to PR #42. Exact-head workflow #310 (`49710853850`) passed on `d1a1e2c1d884216086d05e5ad4e549e79b4c0ec1` (Deno, disposable-workflow security contracts, migration fixture/order, isolated PostgreSQL full-chain/RLS and Playwright). PR #44 adds a documentation-only disposable client-IP provenance verification runbook, stacked on PR #43; exact-head workflow #311 (`49711468897`) passed on `4b6c8933dabe3490f2d220dc9dda62799231d160`. It does not deploy a probe or enable the trust flag. Previous exact-head workflow #309 (`49705219998`) passed on commit `fc8733328bfab883fcd974d76d7ad24ca2ec49a3`: Deno validation, migration fixture/order checks, disposable PostgreSQL full-chain/RLS and Playwright. Current head `d1a1e2c1d884216086d05e5ad4e549e79b4c0ec1` further documents Supabase's distinction between direct hosted ingress and external Cloudflare proxy/custom-domain IP forwarding (`sb-forwarded-for` guidance); exact-head workflow #310 (`49710853850`) completed successfully. Deno validation, migration fixture/order checks, disposable PostgreSQL full-chain/RLS, disposable-workflow security contracts, and all Playwright website tests passed. The Edge Function retains the default-off `CLIENT_IP_HEADER_TRUST_CONFIRMED=true` gate and never falls back to `X-Forwarded-For`. Hosted gateway-header trust remains unverified. Provider-neutral notification architecture is documentation only; no outbox migration, provider, credentials or email sending exists.
- The public enquiry form is not connected; neither PR #41 nor #42 has been applied to hosted Supabase or deployed. Email notifications and hosted Auth/JWT verification remain open gates. For rate limiting, the exact function route must be documented and probed: Supabase's Dec 4, 2026 KB calls for secret-based `sb-forwarded-for` when an external Cloudflare proxy fronts a custom domain; a unit test cannot prove gateway header provenance.
- All PRs remain Draft/open. No production migration, deployment, or merge has occurred.

## Definition of done

1. Every P0 blocker is fixed and verified on the latest exact commit.
2. All migrations run in one canonical order from a clean disposable database.
3. All RLS tests cover author A/B, suspended author, editor, admin, anonymous, broad permissive policies, and Storage legacy-object access.
4. Live Storage denial assertions distinguish HTTP authorization denials from transport/server failures.
5. Hosted Supabase integration passes in a dedicated disposable project (never production), when such a project is explicitly provisioned.
6. Public website and all interactive controls are tested on staging; enquiry form behavior is explicit and functional.
7. QA agent publishes a final evidence-based PASS; release remains blocked until owner approval.


## Exact-head open-PR CI audit — 16 December 2026

A fresh read-only audit compared each available open PR head SHA with GitHub commit Checks. Results below are limited to the observed exact head and do not imply mergeability, hosted integration, or production readiness.

- <strong>PASS — code/test PR heads:</strong> #1, #11, and #13–#33, #38, #41, #42, and #43 each had a completed successful check on the inspected head. PR #43 head `d1a1e2c1d884216086d05e5ad4e549e79b4c0ec1` completed workflow run #49710853850 successfully, including Deno validation, disposable workflow security contracts, migration fixture/order checks, PostgreSQL full-chain/RLS tests, and Playwright website tests.
- <strong>No CI run expected — docs/agent-profile-only heads:</strong> #10 and #12 each contain one documentation file; #37 contains the QA agent profile and issue register; #39 and #40 are documentation-only. Their zero-check state is not a failed test and must not be represented as a CI PASS.
- <strong>Review state:</strong> PR #37 and #43 have no submitted independent reviews in the latest review-list check; the open PR list showed no requested reviewers. The inspected open PRs remain Draft.
- <strong>Release boundary unchanged:</strong> exact-head CI does not prove hosted Supabase Auth/JWT/RLS/Storage behavior, Edge Function gateway IP-header provenance, staging/live website parity, or end-to-end manuscript quarantine/scanning/promotion. No hosted project credentials were available. Keep public enquiry intake disabled until the exact deployed route's client-IP trust is proven; keep manuscript upload disabled until the full quarantine lifecycle is implemented and tested. No merge, production migration, or deployment was performed.

Audit note: earlier workflow/run identifiers in the tables above may refer to prior attempts or PR heads. Use the exact commit SHA and run linked in the individual PR for current evidence.


## Client-IP provenance runbook — PR #44

- PR #44 adds `docs/qa/DISPOSABLE-SUPABASE-IP-PROVENANCE-VERIFICATION.md`, a documentation-only operator runbook stacked on PR #43. It separates direct Supabase project URL, Supabase custom API domain, and externally proxied website ingress; defines baseline, forged candidate, forged XFF, duplicate, malformed, IPv6 and repeatability cases; requires independently established egress-IP ground truth, boolean-only probe responses, no raw IP/header logging, and explicit cleanup.
- Exact head `4b6c8933dabe3490f2d220dc9dda62799231d160`; workflow run #49711468897 completed successfully. Deno validation, disposable workflow safety contracts, migration fixture/order checks, PostgreSQL cross-row and full migration-chain/RLS tests, and Playwright website tests passed. The explanatory deferred-validation step was skipped by design; the actual full migration-chain/RLS step passed.
- Scope limit: PR #44 does not deploy the echo-only probe, provision a disposable project, test any real ingress route, configure Cloudflare, or establish client-IP trust. No formal independent review was present at audit time. Keep `CLIENT_IP_HEADER_TRUST_CONFIRMED` unset and the enquiry intake disconnected until the exact deployed route passes the runbook with reviewed evidence.


## Anti-abuse review follow-up

PR #45 documents the confirmed honeypot ordering issue in the PR #43 integration branch: honeypot submissions currently return before the trusted-IP extraction and per-IP atomic rate-limit RPC. It recommends moving the existing rate-limit check before the honeypot response and adding regression tests that honeypot requests consume quota but are never persisted. It does not change runtime behavior or introduce a global cap. The global cap is deferred until legitimate traffic baselines are available; challenge-response remains optional and requires owner approval. Workflow #312 (`49711833952`) completed successfully for PR #45 exact head `5da4f8853b01890146ce4bb27b0dd64a4aa4d2d1`; the Deno validation, disposable-workflow security contracts, migration fixture/order checks, isolated PostgreSQL migration-chain/RLS tests, and Playwright website tests passed.


## Honeypot rate-limit bypass fix — PR #46

- PR #46 fixes the confirmed ordering issue by applying the existing atomic per-IP rate-limit RPC before the honeypot's generic accepted response. Honeypot submissions consume quota but are not persisted; the existing threshold/window remains five attempts per 15 minutes. No global cap or CAPTCHA was introduced.
- Exact head `df1238dcd3ea5832fbe04e3c7f433a5dce8db38f`; workflow #318 (`49715481894`) completed successfully. Deno public-enquiry validation, disposable workflow security contracts, migration fixture/order checks, isolated PostgreSQL full migration-chain/RLS tests, and Playwright website tests passed. The deferred-validation explanation step was skipped by design.
- Scope limit: this is mocked handler/runtime regression coverage plus repository CI. It does not verify hosted Supabase gateway IP-header provenance, create a disposable hosted project, enable `CLIENT_IP_HEADER_TRUST_CONFIRMED`, connect the public enquiry form, or deploy production. PR #46 is stacked on PR #45; keep both Draft/open and do not merge out of dependency order. Enquiry intake remains disconnected until exact-route client-IP trust is independently proven.


## Operational follow-up — rate-limit cleanup efficiency

- Review of PR #41 migration `20261216000400_public_enquiry_intake.sql` found that `consume_public_enquiry_rate_limit()` runs `DELETE ... WHERE window_started_at < now() - interval '1 day'` on every valid submission. The rate-limit table has a primary-key index on `key_hash` but no index on `window_started_at`; as the table grows, this cleanup can require repeated scans and add write/lock work to the request path.
- Classification: P2 performance/operational follow-up, not a demonstrated security bypass. No production impact is claimed; hosted traffic and table size are unknown. Before live launch, evaluate an indexed and bounded cleanup strategy (or scheduled cleanup) and add migration-level tests/EXPLAIN evidence. Preserve atomic per-IP enforcement and do not weaken the fail-closed behavior.


## Bounded public enquiry rate-limit cleanup — PR #48

- PR #48 adds an index on `public_enquiry_rate_limits(window_started_at)` and caps opportunistic stale-key cleanup at 100 oldest keys per rate-limit invocation. The atomic per-key upsert, five-attempt/15-minute threshold, and service-role-only RPC execution grant are preserved.
- Exact head `b280b66fd4c73c9a35246484b32d75d3bbce8fa3`; workflow run #331 (`49719935728`) completed successfully. Deno validation, disposable workflow security contracts, migration fixture and filename/dependency checks, isolated PostgreSQL full migration-chain/RLS tests, and Playwright website tests all passed. The SQL regression inserted 105 stale keys, invoked the RPC once, verified exactly five remained, and verified the active key was retained with request_count 1.
- Scope limit: repository CI only. It does not establish hosted Supabase behavior, traffic/cleanup throughput under production load, or hosted IP-header provenance. Cleanup can leave a backlog if stale-key creation exceeds the 100-key-per-call drain rate. PR #48 remains Draft/open and stacked on PR #46; no merge, production migration, deployment, or public enquiry activation was performed.


## Admin login and dashboard interaction regression — PR #47
- PR #47 head `9a85774259fb84d35cecf588141f79a341c048a9` remains Draft/open and unmerged.
- Exact-head workflow #344 (`49721038134`) completed successfully on the same commit: all 26 Playwright tests passed across Chromium desktop and mobile.
- Coverage includes Admin/Editor role visibility, unknown-role denial, sign-in/sign-out UI state, book create/update/delete interactions, author create/update/delete interactions, public page navigation, publishing services page, and enquiry form required-field presence without submission.
- Login test was made independent of browser credential autofill. The test verifies authenticated panel visibility and logout return to login; it does not claim browser password-manager autofill is universally disabled or prove hosted Supabase authentication.
- Scope limit: tests use isolated mocked Supabase data and do not prove hosted Auth/JWT/RLS/Storage behavior, production credentials, live domain deployment, or real database CRUD. No production deployment, merge, or migration was performed.


## Catalogue duplicate-prevention review — PR #49

- PR #49 head `ef700410835ce4013c87a5d336e6f7250600b251`, Draft/open, based directly on `main`. It removes matching static sample book cards when a published database record is rendered, suppresses repeated published-book titles case-insensitively, and suppresses repeated public-author names.
- Exact-head GitHub check audit on 16 December 2026 returned zero check runs and zero commit statuses for this SHA. The current `main` workflow `.github/workflows/playwright.yml` triggers only on pushes to `main` and manual `workflow_dispatch`; it does not trigger on pull requests or pushes to feature branches. Therefore PR #49 has no automatic exact-head CI evidence. Do not call it PASS.
- Review coverage gap: current tests cover a database book replacing a matching static sample, duplicate database rows with the same title, and duplicate author names. They do not establish expected behavior for two legitimate books with the same title but different authors/editions, nor two distinct authors who share the same display name. Title/name-only deduplication may collapse legitimate distinct records; confirm intended identity rules or add tests before approval.
- Suggested acceptance: define a stable duplicate identity (prefer a verified ISBN/edition key where available; otherwise a documented composite such as normalized title plus author identity), preserve distinct records with different author/edition identity, and deduplicate author records using a stable author identity/explicit duplicate rule rather than display name alone. Add regression tests for same-title/different-author and same-name/different-author-ID cases.
- Scope limit: frontend-only code; no Supabase schema, data, credentials, deployment, or production changes. PR #49 remains Draft/open/unmerged.

## Re-audit — PR #48 exact updated head

- PR #48 head advanced to `214d6a68c9827fab3a2846edbdf3ebca0d7ad2d7` (base PR #46 head `df1238dcd3ea5832fbe04e3c7f433a5dce8db38f`). This is newer than the previously recorded `b280b66...`; the earlier run must not be used as evidence for the updated head.
- Exact-head GitHub Actions check run #49732155705 completed successfully on `214d6a68c9827fab3a2846edbdf3ebca0d7ad2d7`. The job completed Deno public-enquiry validation, disposable workflow safety checks, migration fixture/order checks, isolated PostgreSQL full migration-chain/RLS tests, and Playwright website tests. The deferred explanatory validation step was skipped by design; the full migration-chain/RLS step passed.
- PR #48 remains Draft/open/unmerged. This CI result does not verify hosted Supabase, client-IP gateway provenance, production load, or public-form activation.


## PR #49 follow-up implementation — exact head pending CI

- PR #49 was updated from head `ef700410835ce4013c87a5d336e6f7250600b251` to `d5de4dc06fdb7e38f51f76bf8e31bbc818dcb20f`.
- Catalogue book deduplication now uses normalized title plus normalized author display name as its duplicate key. This preserves two same-title catalogue entries when they have different author names, while suppressing repeated rows for the same title/author pair. Static sample replacement remains title-based.
- Playwright fixture now includes both a repeated same-title/same-author row and a same-title/different-author row; assertions require one duplicate pair to collapse while both distinct author entries remain.
- Workflow trigger was expanded to run on pushes to feature branches and to pull requests targeting main, in addition to main pushes and manual dispatch. This makes branch pushes testable before merge; pull-request triggering becomes active once the workflow definition is present on the base branch.
- Exact new head `d5de4dc06fdb7e38f51f76bf8e31bbc818dcb20f` has a GitHub Actions test job running (run #49734102598 at audit time). Do not mark PASS until that exact head's job completes successfully. Earlier runs on intermediate commits are not evidence for this head.
- Remaining review limitation: author cards are still deduplicated by display name alone. Distinct authors who share a display name may be collapsed; a stable author-identity/duplicate policy remains to be decided and tested. Book editions with the same title and same author also need an ISBN/edition identity if the data model later supports multiple editions.
- PR #49 remains Draft/open/unmerged. No merge, production deployment, Supabase migration, or production data change.


## PR #49 CI failure and corrective follow-up

- Exact head `d5de4dc06fdb7e38f51f76bf8e31bbc818dcb20f` failed its Playwright run #49734102598: 18 tests passed, 2 failed (desktop and mobile). Both failures were in the new catalogue regression test. The failing assertion expected one matching `The Salt Pan Letters` card but Playwright resolved two; do not treat that head as passing.
- Root cause in the rendering loop: when multiple published database records shared a title but had different authors, the title-based cleanup could remove a previously rendered database card. Static sample cards and database-rendered cards need to be distinguished.
- Corrective head `cd71157f96d0ec260f7a113ffaec820a878fa255`: database-rendered book cards now receive `data-public-catalogue-record="true"`; duplicate cleanup removes only matching static sample cards and preserves prior database records. The Playwright test locators were changed to scoped CSS `:has(h3:text-is(...))` selectors so assertions count the intended cards rather than relying on a page-level nested locator.
- Exact-head CI for `cd71157f96d0ec260f7a113ffaec820a878fa255` has started (runs #49744884094 and #49744878812 were queued/in progress at audit time). Do not mark PASS until the run completes successfully.
- PR #49 remains Draft/open/unmerged. No production deployment, Supabase change, or merge was performed.
