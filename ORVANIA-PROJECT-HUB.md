# ORVANIA PUBLISHING — Central Project Hub

**Purpose:** This is the single coordination point for every ChatGPT window, AI agent, contributor and GitHub workstream working on ORVANIA PUBLISHING. Read this file before starting work. Update it when work, ownership, branch, PR, test evidence or blockers change.

**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Brand:** ORVANIA PUBLISHING — “Where Every Story Begins”  
**Website copy:** English. Owner collaboration: Hindi/Hinglish.  
**Current hub branch:** `feat/orvania-author-project-contract-workflow`  
**Hub snapshot date:** 19 December 2026 (UTC date shown by GitHub).

## 1. Coordination rules for every ChatGPT window

1. Start by reading this file from the latest hub commit, then `AGENTS.md`, `.github/copilot-instructions.md`, relevant agent profile and mapped skill files.
2. Treat this file as the shared source of truth for scope, current work, PR ownership, dependencies, blockers and latest verified test evidence.
3. Before starting, check the PR/branch list below and recent commits. Do not create duplicate work or a duplicate PR for an existing workstream.
4. Claim a workstream by adding a short entry under **Active work / hand-off log** before making overlapping changes. If two windows are working concurrently, use separate feature branches and coordinate via this file/PR comments.
5. After every meaningful change, update this hub with commit SHA, files, tests, CI run URL/status, risks and next action. Do not mark a check passed until the exact commit's run is complete and successful.
6. If another window has already changed the same files or branch, fetch latest state and reconcile; never overwrite, force-push, reset another window's work or change PR base to hide divergence.
7. Keep all PRs Draft. Do not merge or deploy.
8. This file is a coordination ledger, not a deployment or production-readiness approval.

## 2. Owner-approved standing scope and boundaries

Routine safe code, tests, documentation, repository review and Draft PR work may proceed without asking about small decisions.

**Never do without explicit owner approval:**
- Merge any PR or deploy/release to production.
- Change DNS/domain settings, production secrets, production database/schema/data, or production Supabase configuration.
- Enable live author registration, manuscript submission/upload, customer support email, payments, payouts, distribution or supplier commitments.
- Purchase/subscribe to paid APIs, services, packages, hosting or upgrades.
- Use real manuscripts, author/customer personal data or credentials in tests or unapproved third-party AI services.

Use synthetic fixtures and isolated/disposable test environments. Never commit secrets, .env files, service-role keys, tokens or private data. Clearly distinguish repository/CI validation from hosted-test validation and production readiness.

## 3. Product scope / roadmap

Build a premium, affordable, India-first and global-ready publishing platform while preserving the existing site:
1. Public homepage, catalogue, service pages, SEO, accessibility, responsive navigation.
2. Author registration/login, verified identity and private author dashboard.
3. Publishing packages, enquiries, editorial/manuscript intake and secure quarantine/scanning.
4. Manuscript review, cover/production studio, print specifications/costing and 3D book previews.
5. Ebook/print production, inventory, fulfilment and distribution workflows.
6. Audiobook/audio-series and book-trailer/video studios.
7. Rights, licensing, translation/localization and marketing/discovery.
8. Reader bookshop/library.
9. Sales, royalties, finance, quotes, invoices and payment architecture.
10. Help centre/support, operational reporting, auditability and release/security readiness.

## 4. Current PR / branch register

Snapshot freshly queried from GitHub on 19 Dec 2026. All listed PRs are **open Draft PRs**; none are approved for merge or production release. Mergeability is GitHub's current reported state and can change.

| PR | Workstream | Head branch | Head SHA (short) | Current mergeability |
|---|---|---|---|---|
| [#80](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/80) | Marketing & Distribution Growth Studio | `feat/orvania-marketing-distribution-growth-studio` | `708eee1` | Mergeable |
| [#81](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/81) | Rights & Translation Localization Studio | `feat/orvania-rights-translation-localization-studio` | `4277adb` | Mergeable |
| [#82](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/82) | Reader Bookshop / Library | `feat/orvania-reader-bookshop-library` | `8799f46` | Mergeable |
| [#83](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/83) | Help Centre / Customer Support | `feat/orvania-help-support-center` | `e071fed` | Mergeable |
| [#84](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/84) | Book Trailer / Video Studio | `feat/orvania-book-trailer-video-studio` | `02448d9` | Mergeable |
| [#85](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/85) | Sales & Royalty Analytics | `feat/orvania-sales-royalty-analytics-studio` | `ecaa706` | Mergeable |
| [#86](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/86) | Print Inventory & Fulfilment | `feat/orvania-print-inventory-fulfilment-studio` | `e71e448` | Mergeable |
| [#87](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/87) | Author Project & Contract Workflow | `feat/orvania-author-project-contract-workflow` | `98c9c51` | Mergeable |
| [#88](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/88) | Mobile Homepage Interactions | `fix/orvania-mobile-homepage-interactions` | `ab82507` | **Not mergeable** |
| [#89](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/89) | Payments & Invoicing Architecture (docs only) | `feat/orvania-payment-invoicing-architecture` | `0ccf4d9` | **Not mergeable** |
| [#90](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/90) | SEO, AI Discovery & WCAG | `feat/orvania-seo-ai-discovery` | `e23f070` | **Not mergeable** |
| [#91](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/91) | Tablet Navigation Overflow | `fix/orvania-tablet-navigation-overflow` | `63a2573` | Mergeable |
| [#92](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/92) | Supabase Admin Helper Execution Hardening | `security/restrict-admin-helper-execution` | `cdd317e` | Mergeable |

### Dependency / branch structure
- PRs #80–#87 form a stacked sequence: each successive feature branch is based on the previous feature branch, ending with #87 based on #86.
- PR #88 is based on #87 and is diverged: 13 commits ahead / 8 behind; changed files overlap in `index.html`, `tests/public-site.spec.js`, `author-dashboard.html`, and `tests/author-project-contract-workflow.spec.js`. GitHub reports not mergeable. Do not force-push or rewrite history. A safe sync/rebase action is not available through the connected GitHub tools in this session.
- PR #89 is diverged: 2 commits ahead / 7 behind; its unique architecture document is `docs/ORVANIA-PAYMENTS-INVOICING-ARCHITECTURE.md`, but it also edits `tests/author-project-contract-workflow.spec.js`. GitHub reports not mergeable. Do not rewrite shared history; coordinate a safe branch sync before integration.
- PR #90 is diverged: 13 commits ahead / 6 behind; changed files overlap in `index.html`, `tests/public-site.spec.js`, `publishing-services.html`, `robots.txt`, and `sitemap.xml`. GitHub reports not mergeable. Do not force-push or rewrite history. A safe sync/rebase action is not available through the connected GitHub tools in this session.
- PRs #91 and #92 are based on #90 and currently reported mergeable.
- Do not flatten this stack or change base branches casually. Resolve dependencies in a deliberate, reviewed order.

## 5. Verified evidence and current work

### PR #87 — Author Project / Contract Workflow
- Latest observed head: `98c9c511c862d4668699f3a9c036d9dc7e63117b`.
- Exact-head run #50439320107 passed all 3 jobs on `a1826f1f6a0cf8515835a3b7172a19e6a8490ad7`; #50439574480 passed all 3 jobs on `1ef4da5`; #50439618057 passed all 3 jobs on `8beb19f`.
- RED regression run #50439866044 failed as expected on `fc98f72`: Playwright proved the disabled author-account page still requested `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`; PostgreSQL and ClamAV jobs passed.
- Added gated SDK loading to `author-account.html` (commit `1a4f49b`) and `author-dashboard.html` (commit `3dd843f`); extended regression coverage to both pages in `tests/author-account-security-gate.spec.js` (commit `8322e7d`). Updated the disabled-state notice copy in `author-account.html` (commit `98c9c51`) to preserve the existing acceptance assertion.
- Runs #50439961970 (test commit `8322e7d`), #50439976221 (implementation commit `3dd843f`) and #50440082750 (current head `98c9c51`) had Playwright still running at last poll; PostgreSQL and ClamAV jobs were successful for #50439961970, #50439976221 and #50440082750. Exact-head CI for the latest code remains pending.
- Auth config remains disabled; both author pages now load the SDK only after valid isolated-test config; live registration and manuscript upload remain off.
- Auth config remains disabled, test project's publishable key remains empty; manuscript upload is not live.
- Project/contract workflow is a browser-only planning prototype, not a binding quote, contract, legal opinion, invoice, payment or supplier commitment.

### PR #92 — Admin helper execution hardening
- Exact-head CI run #50435249498 passed all 3 jobs on `cdd317e`.
- Migration hardens helper execute grants/search_path and preserves intended anonymous public catalogue visibility via explicit public-only policies.
- Hosted test project checks were run transactionally and rolled back; no persistent database changes. Production was not touched.
- Hosted staging rollout, independent live RLS review, rollback rehearsal and production approval remain outstanding.

### PR #88 — Mobile homepage interactions
- Exact-head CI run #50434380753 passed all 3 jobs on `ab82507`.
- A truncated inline homepage script was restored and CSS/mobile interaction regressions addressed.
- Current PR mergeability is false due branch divergence from its moving base (#87). CI success does not resolve branch integration.

### PR #90 — SEO / AI discovery
- Exact-head CI run #50378607055 passed all 3 jobs on `e23f070`.
- Repo sitemap, canonical/social metadata, Organization JSON-LD, llms.txt, crawler policy, contrast/focus improvements and tests added.
- No production deploy. Legal entity/contact/editorial-owner/retention details require owner/legal verification; full raw HTML validation via Nu HTML Checker remains unverified.

### PR #91 — Tablet navigation
- Exact-head CI run #50426927415 passed all jobs on `63a2573`.
- Tablet navigation tests cover 768px and 980px behavior.

### PR #82 / #83
- Earlier exact-head CI runs #50373633028 (#82) and #50373661203 (#83) passed all 3 jobs at the time tested.
- Re-run if their heads change or when integration is prepared.

## 6. Immediate priorities

1. Verify exact-head Playwright run #50440082750 for `98c9c51`; if green, update the hub with the completed evidence.
2. Map branch ancestry and exact conflict/mergeability state for #88, #89 and #90. Resolve safely without rewriting shared history; if the available GitHub integration cannot perform a safe sync, document the precise blocker and stop.
3. Continue author journey review: account gate, dashboard authorization, author/book RLS isolation, private storage, manuscript quarantine and malware scan. Keep live registration/upload disabled.
4. Integrate bookshop/help centre/author dashboard routes and check cross-feature navigation.
5. Review mobile/desktop, keyboard access, WCAG, page speed, SEO and broken links across public pages.
6. Complete security/release audit and produce a release checklist. Keep all PRs Draft until owner explicitly approves merge; no deployment.

## 7. Active work / hand-off log

Each ChatGPT window should add an entry here before overlapping work and update it when handing off.

| Date | Workstream / PR | Window or agent | Branch / commit | Status / next action |
|---|---|---|---|---|
| 2026-12-19 | Author access regression tests / #87 | Current coordinating session | `feat/orvania-author-project-contract-workflow` / `158605b` | Added disabled-state, hidden recovery panel and no-Supabase-network assertions. Parent commit `a1826f1` exact-head CI run #50439320107 passed all 3 jobs; newest commit CI pending verification. |
| 2026-12-19 | Central project coordination | Current coordinating session | `feat/orvania-author-project-contract-workflow` / `8beb19f` | Read latest hub, AGENTS, Copilot instructions, all 19 mapped project skills and relevant specialist profiles. Refreshed CI and branch evidence. |
| 2026-12-19 | Disabled author SDK loading / #87 | Current coordinating session | `feat/orvania-author-project-contract-workflow` / `98c9c51` | Added failing Playwright regression first; run #50439866044 reproduced the SDK CDN request. Gated SDK loading on both account and dashboard pages. Latest exact-head run #50440082750 pending; no production/database changes. |

## 8. Required hand-off update format

When finishing a task, append or update a concise row and include:
- PR and branch; exact head commit SHA.
- What changed (file paths).
- Tests and exact run ID/URL; passed/failed/pending.
- Security/data/production impact.
- Known conflicts or blockers.
- Recommended next task.

**Never write “complete” when only a plan, UI prototype, queued CI run or unverified hosted workflow exists.**


## 30. Virtual Agent Office registry-to-floor verification — 19 Dec 2026
- Workstream owner: current coordinating session; implementation branch `feat/orvania-virtual-agent-office`, Draft PR #120, stacked on PR #117. No other PR branch or shared application page is being modified.
- Scope: prove the 32 canonical Agent profiles and their eight department assignments are represented consistently across the skill registry, Agent Office seed migration and Virtual Office API-driven rendering. Add a 32-profile Playwright regression and strengthen canonical seed/registry drift detection if needed.
- Acceptance: 32 distinct seeded Agent profiles; each registry profile has exactly one matching Agent Office identity; each profile's mapped skills are seeded; floor renders all 32 records from the authenticated API snapshot; unverified profiles remain Not connected; no fake runtime, task or heartbeat data.
- Non-goals: no live Supabase credentials, hosted database writes, feature-flag activation, runtime worker start, credential issuance, production deployment, merge or paid dependency.
- Status: registry-to-floor verification implemented and validated on the current PR head. Earlier baseline head `bcb9b04` passed run [#50493490159](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493490159). The test-first commit `a7fe82b` produced the expected red-phase run [#50493631763](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493631763) before the fixture helper was added. Latest head `f29621ab3c8423438ca34ece3f3e9e276b4c4787` passed all three jobs in [#50493680353](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493680353), including the full test job. No staging/production configuration or live data was changed.

## 31. Virtual Agent Office staging gate assessment — 19 Dec 2026
- Rechecked the mandatory operating manual, Copilot instructions, canonical skill registry, QA/DevSecOps profile and QA, application-security, release-auditor and DevOps playbooks.
- Exact-head CI for Draft PR #120 passed: commit `f29621ab3c8423438ca34ece3f3e9e276b4c4787`, run [#50493680353](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493680353), all three jobs successful. The test-first run [#50493631763](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493631763) was the expected red phase before the fixture helper landed.
- Dependency check: PR #117 remains open and Draft; PR #120 remains open and Draft, based on `feat/orvania-agent-performance-summary`. Do not merge or retarget either PR out of order.
- Release decision: BLOCKED for staging/production activation at this hand-off. The current evidence is repository/CI-only; the governance document explicitly states that no Supabase migration or function has been deployed and no runtime worker or credential is active. No verified isolated staging target, staging secrets, migration/rollback execution evidence or staging smoke-test evidence was established in this review.
- Safety: no environment secrets were requested or exposed; no hosted database writes, migrations, runtime credential issuance, workers, feature-flag activation, deployment, merge or production changes were performed.
- Next action: resolve and review the parent PR dependency, then conduct a separately authorized staging-readiness review with a dedicated isolated Supabase project and deployment target. Require owner approval before any hosted migration/function deployment or feature activation.

## 32. Agent Office dependency-chain CI audit — 19 Dec 2026
- Rechecked exact PR head commits and latest pull-request workflow runs for the Agent Office dependency chain. PRs #93, #94 and #108–#117 each have a completed successful workflow run on their currently reported head commit: #93 run [50446135365](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446135365); #94 [50448540213](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448540213); #108 [50478692130](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50478692130); #109 [50480612227](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50480612227); #110 [50481130910](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481130910); #111 [50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870); #112 [50482016325](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482016325); #113 [50482748699](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482748699); #114 [50483564859](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50483564859); #115 [50484868877](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484868877); #116 [50485318159](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50485318159); #117 [50486330004](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50486330004); #120 [50493680353](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493680353).
- This is a CI status audit, not approval to merge: every PR in this dependency chain remains open and Draft at the time checked. PR #117 is based on #116; #116 → #108 chain ultimately depends on #94 → #93. Preserve the established merge order and do not retarget stacked PRs.
- PR #117 has no submitted review records or inline review threads at time checked. Automated green CI does not replace human review of security-sensitive migrations, runtime authentication, RLS, and Owner-only controls.
- Staging remains blocked: no isolated hosted staging project, staging secrets, migration deployment/rollback evidence, or staging smoke-test evidence has been established. No hosted changes were made.
- Next safe step: request/perform independent review of the earliest security-sensitive foundation PRs in dependency order, then plan a separately approved isolated staging environment. Do not merge, deploy or enable the feature without explicit Owner approval.

## 33. Runtime credential listing Owner-gate fix — 19 Dec 2026
- Security/functional review found that the Agent Office GET Edge Function invoked the Owner-only `agent_office_list_runtime_credentials` RPC unconditionally. This caused non-Owner authenticated directory requests to fail rather than returning the department-scoped view.
- Fix on PR #109: the GET handler now calls the authenticated `agent_office_is_owner` helper first and invokes the credential-list RPC only when it returns true. Non-Owners receive an empty `runtimeCredentials` collection; Owner behavior is retained. Owner-check errors fail closed.
- Test-first evidence: run [#50495803930](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495803930) on test-only commit `7b885ab` failed at the new security-contract assertion as expected. An intermediate implementation run [#50495838323](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495838323) exposed a defect in the test assertion itself; the assertion was corrected and the latest code/test head is `27171e70bee815b8bf1e7483384c2ace04480850`.
- Latest run [#50495998206](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495998206): Agent Office and Agent Runtime Deno type checks passed; both security contract checks passed; ephemeral PostgreSQL migration/RLS/runtime security checks passed; disposable ClamAV integration passed. Full Playwright website test step was still running at this update. Do not claim the run fully passed until it completes.
- PR #109 remains Draft. No migration/function was deployed, no runtime credential was issued, and no worker, hosted DB or production setting was changed.


## 34. Agent Office security follow-through — 19 Dec 2026
- PR #108 exact head `8ca25761ee995b35c75e92d16553ab83f95063f7` completed [CI run #50496512933](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50496512933) successfully: all three jobs passed, including full Playwright website tests, ephemeral PostgreSQL Agent Office governance/RBAC checks, and disposable ClamAV integration. The L4 task-execution-status guard's test-first red phase is [#50496370709](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50496370709). PR #108 description has been updated with the completed result. It remains Draft.
- Read-only review of PR #111 (`ca84bab89969988f4e8d84c024d2ddba82c51f98`) checked the security-invoker health view, grants, trigger execution context, per-Agent rate-limit counting, and runtime ingestion transaction. The ingestion function locks the Agent row before credential/event work, so concurrent events for the same Agent serialize before the rate-limit trigger counts the rolling one-minute window. The trigger independently requires the service-role JWT claim. No confirmed critical/high defect was found in this focused pass; this is not an independent approval. Exact-head CI [#50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870) passed all three jobs. Known limitation remains: per-Agent limits do not provide per-IP/network abuse protection.
- Read-only review of PR #112 (`09591696d4f2b283e2b5df0fc0ca88e8d11b03b5`) checked Owner-only assignment RPC, same-department composite foreign key, unique manager assignment, audit record, and the explicit no-permission/no-verification elevation contract. No confirmed critical/high defect found in this focused pass; independent review remains outstanding. Exact-head CI [#50482016325](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482016325) passed all three jobs.
- All PRs #108, #111 and #112 remain open Draft PRs. No hosted migration, runtime credential issuance, worker start, feature activation, merge or deployment was performed. Staging remains blocked pending a dedicated isolated hosted environment, secrets, deployment/rollback evidence, smoke tests and independent review.
- Next safe action: continue focused review of the next Agent Office dependency PRs, especially signed request/nonce replay protection and incident telemetry. Preserve the existing stack and do not merge/deploy.


## 35. Signed runtime request review and exact-head CI — 19 Dec 2026
- PR #114 (`feat/orvania-runtime-challenge-response`, head `df6fa784e8d82a35db495ec68e4f516b845308d8`) reviewed in read-only mode. The shared HMAC verifier binds timestamp, nonce, HTTP method, exact URL path and raw-body SHA-256; it validates timestamp skew and constant-time signature equality. All three machine endpoints verify the proof and consume the nonce before invoking their protected database RPCs. The service-role-only nonce RPC rechecks credential validity/revocation and locks Agent before credential; the nonce table has RLS and no direct browser/service-role grants.
- Focused review did not confirm a critical/high defect. Operational boundaries remain: a compromised bearer/HMAC token is still compromised; worker clocks must stay within ±60 seconds; nonce consumption occurs before the protected action and a failed action requires a newly signed request; global expired-nonce cleanup may need batching/monitoring at higher traffic. This is not independent security approval.
- Exact-head workflow [#50483564859](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50483564859) completed successfully across all three jobs, including Deno type-checks/HMAC tests, static contracts, ephemeral PostgreSQL nonce/replay security, full Playwright and disposable ClamAV. PR #114 description was updated with completed evidence.
- PR #114 remains open Draft and stacked on #113. No runtime credential, worker, external tool, hosted database change, merge or deployment was performed.
- Earlier review follow-through: PR #108 exact-head all-green CI [#50496512933](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50496512933); PR #111 [#50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870); PR #112 [#50482016325](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482016325). PRs remain Draft; staging is still blocked.
- Next safe action: continue reviewing the incident telemetry and Owner triage slices (#115–#116), preserving dependency order and the no-merge/no-deploy boundary.


## 36. Runtime incident telemetry review — 19 Dec 2026
- PR #115 (`feat/orvania-agent-runtime-incidents`, head `a03e999ae38de708ad9d8a976e1df01432ea27d9`) reviewed in read-only mode. The incident capture trigger accepts only service-role runtime event inserts, groups active incidents by Agent + error code, increments occurrence counts, reopens acknowledged incidents on a new failure, and appends source-linked incident timeline records. Browser mutation grants are revoked; RLS scopes reads by department; the Owner-only triage RPC records both incident timeline and audit events.
- Focused review did not confirm a critical/high defect. The in-app incident queue is not external alerting, stale-heartbeat auto-incident creation is not included, and event-history append-only behavior is enforced against browser roles rather than by a separate immutable-table trigger. Treat this as a design boundary, not independent security approval.
- Exact-head CI [#50484868877](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484868877) completed successfully across all three jobs: ephemeral PostgreSQL incident/RLS security, Deno/static contracts and Playwright, and disposable ClamAV. PR #115 description updated to reflect completed evidence.
- PR #115 remains open Draft, stacked on #114. No hosted migration, real runtime worker, credentials, external notifications, merge or deployment was performed.
- Next safe action: inspect PR #116 stale-runtime incident scanning for correct Owner gating, bounded workload and idempotency; preserve dependency order.


## 37. Stale-runtime scan resolution lifecycle hardening — 19 Dec 2026
- Focused review of Draft PR #116 found a lifecycle edge case: after the Owner resolved a `STALE_HEARTBEAT` incident, a later manual scan could create another incident for the same unchanged stale period because the partial unique index excludes resolved rows.
- Updated `supabase/migrations/20261219001000_stale_runtime_incident_scan.sql` to suppress recreation while a resolved stale-heartbeat incident is newer than or equal to the Agent's last heartbeat. A heartbeat newer than the resolution timestamp starts a new stale period and may create a distinct incident.
- Extended `supabase/tests/stale-runtime-incident-scan-security.sql` to verify both behaviors: repeated scan after resolution does not duplicate the same stale period; a later heartbeat followed by a new stale interval creates a new incident. The test fixture was corrected so the original heartbeat remains stale during the post-resolution assertion.
- Current PR #116 head: `306c84fc82b3cd6ee269b481681168697b2be294`. Exact-head workflow [#50498197971](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498197971) is running; do not claim this follow-up passed until all three jobs finish. Earlier head runs are not final evidence for the current code.
- PR #116 remains Draft. No hosted migration, worker, credential, feature activation, merge or deployment was performed.


## 38. Agent Office performance review and stale-scan validation follow-through — 19 Dec 2026
- PR #117 (`feat/orvania-agent-performance-summary`, head `2282a82f41195e9017009c32c89e6298daf3970f`) received a focused read-only review. Its summary view is `security_invoker=true`, applies department L1 access, inherits underlying execution RLS, and is SELECT-only for authenticated users. The success-rate denominator is terminal succeeded/failed executions only; total execution count includes every execution state in the seven-day window. PR description now records this distinction and the review limitation. Exact-head CI [#50486330004](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50486330004) passed all three jobs. No critical/high defect was confirmed in this focused pass; this is not independent security approval.
- PR #116 stale-period lifecycle fix remains under validation. The test-fixture permission error in [#50498306226](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498306226) was caused by attempting to UPDATE the protected incident table while authenticated; the database correctly denied it. The synthetic resolved timestamp is now prepared outside the authenticated test transaction, while the actual Owner scan/heartbeat behavior remains tested under authenticated roles.
- Current PR #116 head `84744fd7b951c8f21c398cb45f11604e048bd0df`; exact-head CI [#50498718147](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498718147) has passed the ephemeral PostgreSQL migration/security job and disposable ClamAV job. Full Playwright website test job is still running at this update; do not call the workflow green until it completes successfully.
- PRs #116 and #117 remain open Draft. No hosted migration, runtime credentials, worker, feature activation, merge or deployment performed. Staging and production remain blocked pending independent review, isolated hosted staging, secrets, migration/rollback evidence and smoke tests.
- Next safe action: confirm #116 exact-head Playwright completion, then continue the dependency-stack audit without merging or deploying.


## 39. Stale-runtime incident scan exact-head validation completed — 19 Dec 2026
- Draft PR #116 current head `84744fd7b951c8f21c398cb45f11604e048bd0df` passed exact-head workflow [#50498718147](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498718147): ephemeral PostgreSQL migration/RLS/stale-scan security checks, Deno/static contracts and full Playwright website tests, and disposable ClamAV EICAR integration all passed.
- The earlier run [#50498306226](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498306226) exposed a test-fixture permission error, not an application authorization defect: authenticated direct UPDATE of the protected incident table was denied as designed. The fixture now performs only synthetic resolved-timestamp setup outside the authenticated transaction; Owner scan and heartbeat lifecycle behavior remain tested under authenticated roles.
- PR description updated with final exact-head evidence. PR #116 remains open Draft and stacked on #115. The stale-period lifecycle regression covers suppression after Owner resolution while the same heartbeat remains stale, and allows a new incident only after a newer heartbeat begins another stale period.
- No hosted migration/function deployment, staging setup, runtime credential issuance, worker start, feature activation, merge or production change was performed. Staging and production remain BLOCKED pending independent review, isolated hosted staging, secrets, migration/rollback evidence and smoke tests.
- Next safe action: continue the dependency-chain review with the remaining security-sensitive PRs and validate each current head; preserve stack order and the no-merge/no-deploy boundary.


## 40. Production release gates and Release Manager documentation review — 19 Dec 2026
- Reviewed Draft PR #118 (`919f233ce5cf5fbedf06a0a6b0f4217cacb69a90`) and its `PRODUCTION-RELEASE-RISK-GATES.md` policy. The policy correctly separates development, exact-head QA, risk review, isolated staging, release candidate, explicit Owner approval and deployment; it classifies private-data/payment/database/infrastructure changes conservatively and requires approval bound to the exact SHA and production scope. It explicitly says that a green CI or completed task is not deployment permission. Exact-head workflow [#50490339182](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50490339182) passed its test job.
- Reviewed Draft PR #119 (`93c9c1143f7ec8ef84f82b2a35980d1538b55852`) and its Release Manager agent/runbook. The agent is read/search-only, may issue evidence-based readiness recommendations, and explicitly cannot merge, push, deploy, edit secrets or activate production functionality. It distinguishes PASS, FAIL, NOT VERIFIED and NOT APPLICABLE and requires exact-SHA owner approval. Exact-head workflow [#50492948120](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50492948120) passed its test job; PR description updated with this evidence.
- Focused documentation review found no material contradiction with the current risk-first release boundary. This is not independent external approval or proof of hosted infrastructure readiness.
- Both PRs remain open Draft and target `main`; no merge or deployment performed. The existing staging blockers remain: no verified isolated hosted staging project, staging secrets, migration/rollback execution evidence or staging smoke tests.
- Next safe action: continue reviewing current exact-head PRs and consolidate public-site preview work only after confirming branch ancestry, changed-file overlap and isolated-preview boundaries. Keep production BLOCKED until the required evidence and explicit Owner approval exist.


## 41. Public static foundation and isolated preview review — 19 Dec 2026
- Reviewed Draft PR #122 (`feat/orvania-public-static-foundation`, head `f99dc68ea53d576b09a91c56465163baafa821fe`, base `main`). Scope is public static 404/search-discovery/test-server work only. The 404 uses root-relative navigation and logo paths; local Playwright testing serves the checked-out repository files rather than relying on an already-deployed site. Exact-head CI [#50495875853](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495875853) passed its test job. No backend/auth/data scope was introduced in the reviewed diff.
- Reviewed Draft PR #123 (`feat/orvania-mainline-static-preview`, head `bffdef263e17e9d45b986bef79ae5a765efd8f08`, base `main`). Builder has an explicit public-page/assets allowlist, repository-local output-path guard, noindex metadata, visible non-production banner, CSP `connect-src 'self'`, form/upload disabling and Supabase fetch/XHR/sendBeacon blocking. Node safety tests and Playwright browser checks cover the preview boundaries. Exact-head CI [#50497843144](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50497843144) passed its test job, including build/artifact and browser checks.
- Relationship/overlap: #122 and #123 are sibling Draft PRs against `main`, not a sequential stack. #122 changes public 404/discovery/test-server files; #123 builds a separate preview from its own mainline baseline and changes workflow/build/test assets. Reconcile shared files against the eventual selected integration candidate; do not merge both blindly.
- No hosted preview was created, no hosting provider/account/DNS/custom domain/GitHub Pages configuration was changed, and no backend, author login, enquiry, manuscript upload, payment or Agent runtime was enabled. A CI artifact is not hosted staging and cannot be called live.
- Focused review is repository-level only; it does not establish independent security approval or production readiness. Staging/production remain BLOCKED pending the required isolated hosted environment, secrets, rollback/restore evidence, smoke tests, independent review and explicit exact-SHA Owner approval.
- Next safe action: compare current mainline public-site branches for shared-file overlap and choose one canonical preview integration path; keep the static preview separate from production and from author/backend features.


## 42. Isolated preview external-script CSP hardening — 19 Dec 2026
- During the #122/#123 public-site branch audit, identified that #123's preview CSP blocked Supabase network connections but still permitted arbitrary HTTPS script sources via `script-src`. This was unnecessarily broad for a backend-free static preview.
- Opened stacked Draft PR #124 against #123: [security: restrict isolated preview scripts to local sources](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/124).
- TDD red phase: test-only commit `087d68d1c995e30d36349a8d596df630b76dca6c` failed as expected because the generated policy still contained `script-src 'self' 'unsafe-inline' https:`. Evidence: [run #50499795936](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50499795936).
- Fix commit `efee8830cd1e193f0ad4d9997cf8f59f2f46c2dc` removes external HTTPS script permission. Inline page code and same-origin scripts remain allowed; the existing CSP still limits connections to self and the builder strips the Supabase SDK/config script references.
- Exact-head CI [#50499840516](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50499840516) passed all steps: Node safety tests, isolated preview build, artifact upload, Playwright browser tests and test-report upload.
- PR #124 remains Draft and stacked on #123. This is a focused CSP hardening, not a full independent security review. No hosted preview, merge, deployment, production configuration or live feature activation occurred.
- Integration choice remains: #122 and #123 are sibling candidates on main; #124 depends on #123. Do not merge sibling branches blindly. Select and review the static preview path after the dependency and changed-file overlap audit.
- Production and hosted staging remain BLOCKED pending isolated hosted staging, secrets, rollback/restore evidence, smoke tests, independent review and explicit exact-SHA Owner approval.


## 43. Public static preview PR dependency stack — 19 Dec 2026
- Rechecked branch ancestry and changed-file overlap for Draft PRs #122, #123 and #124 before integration. #122 and #123 originally shared the same main base SHA (73a8917bf6c89a25ebbe89f4882cfb2abfd23d41) and had disjoint changed-file sets: #122 owns the public 404/robots/sitemap/local test server; #123 owns the isolated preview workflow, builder, tests and guide.
- Safely retargeted Draft PR #123 from main to feat/orvania-public-static-foundation (#122). This establishes the intended review order: #122 public static foundation → #123 isolated preview builder → #124 CSP hardening. No PR was merged and no branch code was force-pushed.
- The retargeted #123 comparison still reports only its five intended changed files; no changed-file overlap with #122 was found. The preview builder already has optional 404.html support, so the stacked merge candidate can include the foundation's 404 page in its generated preview.
- After retargeting, exact-head pull-request workflow run [#50497848314](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50497848314) for #123 completed successfully. #124 remains based on #123 and still reports mergeable; its exact-head workflow run [#50499846030](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50499846030) also completed successfully.
- All three PRs remain open Draft. GitHub currently reports #123 and #124 mergeable, but that is not approval to merge. No hosting, DNS, GitHub Pages, production secrets, Supabase, backend, author workflows or runtime configuration changed.
- Next safe step: inspect the combined #122→#123→#124 review candidate and verify the preview artifact actually contains the branded 404 page plus the intended public assets. Keep the stack Draft and production/hosted staging BLOCKED until independent review, isolated hosted staging evidence, rollback/restore evidence, smoke tests and explicit exact-SHA Owner approval.


## 44. Combined public preview artifact verification — 19 Dec 2026
- Artifact inspection exposed an integration gap: merely changing PR #123's base to #122 did not put #122's files into the PR head branch, and the first #124 artifact therefore lacked 404.html. This was treated as a failed integration check, not accepted as complete.
- Created a two-parent merge commit on the #123 feature branch (`4c3ecf05c88d98dea0ea2d5382e8c49f183bf7a3`) combining the #123 preview builder with #122's exact reviewed tree entries. This preserves #123 as a child of #122 and leaves the PR diff scoped to its five preview files.
- Created a corresponding two-parent sync commit on the #124 feature branch (`5762be8411910e9de8883ae930b321fcaffeec3e`) so the CSP-hardening branch also contains the updated #123/#122 ancestry. PR #124 remains a three-file CSP-only diff relative to #123.
- Exact-head push and PR CI for #123 passed: [push #50500528768](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50500528768), [PR #50500533470](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50500533470). All steps passed, including Node safety tests, preview build, artifact upload and Playwright browser tests.
- Exact-head push and PR CI for #124 passed: [push #50500605656](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50500605656), [PR #50500610345](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50500610345). All steps passed, including CSP regression tests, preview build, artifact upload and browser tests.
- Downloaded and inspected the #124 artifact from run #50500605656. It contains `404.html`, `index.html`, `publishing-services.html` and `assets/orvania-logo.svg`; the 404 heading is retained, the preview banner is present, and the generated CSP contains `script-src 'self' 'unsafe-inline';` with no external HTTPS script source.
- PR #122, #123 and #124 remain open Draft. No merge to main, hosted staging, DNS/hosting change, production configuration, Supabase/backend enablement or deployment occurred. Artifact verification is repository/CI evidence only, not independent security approval or hosted staging.
- Next safe action: inspect the final stacked PRs and request independent review; then prepare an isolated host-generated preview only after the Owner explicitly chooses/authorizes the host. Production remains BLOCKED pending isolated hosted staging, secrets, rollback/restore evidence, smoke tests, independent review and explicit exact-SHA Owner approval.


## 45. Local static test server exposure hardening — 19 Dec 2026
- Security review found the local Playwright test server initially served arbitrary files from the repository root, including `AGENTS.md` and `supabase-config.js`. Regression test commit `3bd4f23cdc4b828be48e8d1d9c1242af7b9ac29f` reproduced HTTP 200 exposure on desktop and mobile in [run #50504468003](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50504468003).
- Hardened `scripts/serve-static.mjs`: loopback-only binding; explicit public-page allowlist; `assets/` path confinement; hidden/traversal/backslash/NUL rejection; realpath checks rejecting symlinks and asset-root escapes; no-store and nosniff response headers. Only the admin page needed for isolated mock UI tests remains locally accessible; real Supabase config is no longer served.
- Updated `tests/admin-ui.spec.js` to mock `supabase-config.js` as well as the SDK, so admin UI browser tests no longer rely on exposing the real project config.
- Current PR #122 head `9ff9b794eebc27914d269799f355448daa99b107`; exact-head PR CI [#50504986810](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50504986810) passed all workflow steps including desktop/mobile Playwright tests and artifact upload.
- PR #122 remains Draft and unmerged. This protects only the local test server; it does not establish hosted staging or production readiness.


## 46. Mainline preview builder symlink isolation — 19 Dec 2026
- Security review identified that the mainline static preview builder could copy symlinked allowlisted pages or asset entries. A symlink could point at runner files (including checkout metadata) and be included in the uploaded preview artifact.
- Added regression tests for a symlinked public page, a symlinked file inside `assets/`, and a symlinked `assets/` directory. Test-first commit `be5ff19b0b820218806602dfdd3da4c2c83da344` failed as expected in [run #50505054121](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505054121) with three missing-expected-exception assertions.
- Added recursive symlink rejection in `scripts/build-mainline-preview.mjs`. Current PR #123 head: `bd1314880d6385af80be79061f10d6db521b743b`; exact-head push [#50505212982](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505212982) and PR [#50505218960](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505218960) passed all steps.
- Downloaded artifact [#17316038297](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505212982/artifacts/17316038297) and verified it contains only `404.html`, `index.html`, `publishing-services.html` and `assets/orvania-logo.svg`; no `admin.html` or Supabase config. Preview banner and noindex metadata are present.
- PR #123 remains Draft. CSP script-source hardening is in stacked PR #124 and must pass exact-head CI before any hosted preview deployment.


## 47. Final stacked preview CSP verification — 19 Dec 2026
- PR #124 applies CSP hardening to the symlink-safe PR #123 preview builder. It restricts `script-src` to `'self' 'unsafe-inline'`, while retaining `connect-src 'self'`, `form-action 'none'`, `frame-src 'none'`, `object-src 'none'` and `base-uri 'self'`.
- Current PR #124 head `fe31ca90ea496ea64ce1c7a179c844ede88b5a01`, based on PR #123 head `bd1314880d6385af80be79061f10d6db521b743b`. Both remain open Draft and GitHub reports them mergeable.
- Exact-head push [#50505244470](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505244470) and PR [#50505249271](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505249271) passed all steps, including safety tests, preview build, artifact upload and Playwright browser tests.
- Downloaded and inspected PR artifact [#17316204448](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505249271/artifacts/17316204448), SHA-256 `9619ea84684741a9162cd8b0ea94df68d67035e0a4b78e789293e9945e48e99e`. It contains only `404.html`, `index.html`, `publishing-services.html` and `assets/orvania-logo.svg`; each page has the non-production banner, noindex and the hardened script-src policy, with no external HTTPS script source.
- This is verified CI artifact evidence only. No Cloudflare Pages project was created, no preview was uploaded, and no production domain, DNS, secrets, Supabase or hosting settings were changed. Independent human review and hosted preview inspection remain outstanding.


## 47. Final preview CSP verification and Cloudflare Pages handoff — 19 Dec 2026
- PR #124 current head: `fe31ca90ea496ea64ce1c7a179c844ede88b5a01`; based on PR #123 current head `bd1314880d6385af80be79061f10d6db521b743b`.
- Exact-head PR CI [#50505249271](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505249271) and push CI [#50505244470](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505244470) passed all steps, including Node safety tests, isolated preview build, Playwright browser tests and artifact upload.
- Downloaded and inspected exact-head preview artifact [#17316204448](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505249271/artifacts/17316204448), SHA-256 `9619ea84684741a9162cd8b0ea94df68d67035e0a4b78e789293e9945e48e99e`. It contains only `404.html`, `index.html`, `publishing-services.html`, and `assets/orvania-logo.svg`. Every page has the visible non-production banner and noindex metadata; the admin navigation is absent; CSP script-src is exactly `'self' 'unsafe-inline'` with no external HTTPS script permission; `form-action 'none'`, `connect-src 'self'`, `frame-src 'none'` and `object-src 'none'` are present.
- PRs #122, #123 and #124 remain open Draft and unmerged. GitHub reports them mergeable. No independent reviewer approval is recorded yet; do not describe this internal review as independent approval.
- Cloudflare Pages is the selected isolated preview host. Recommended separate project name: `orvania-preview`; production branch `main`; deploy only branch `preview` to obtain the preview alias. Do not attach `orvaniaglobal.com`, change DNS, or deploy the `main` branch.
- Cloudflare Wrangler command reference: https://developers.cloudflare.com/workers/wrangler/commands/pages/ . It documents `pages project list`, `pages project create <PROJECT-NAME> --production-branch`, and `pages deploy <DIRECTORY> --project-name --branch`.
- Required credential handling: token must have Cloudflare Pages Write permission; provide `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` only as local environment variables or protected GitHub Environment secrets. Never commit the token or paste it into chat.
- Local Windows PowerShell sequence after downloading/extracting the exact-head artifact into repository `dist-preview`: list projects; if `orvania-preview` does not exist, create it with production branch `main`; then deploy `dist-preview` using `--project-name orvania-preview --branch preview`. Remove token/account environment variables immediately afterward. Never omit the `--branch preview` flag.
- No Cloudflare Pages project has been created and no preview deployment has been made in this run; no Cloudflare credentials were accessed. This is a prepared handoff only. The isolated preview still requires Owner-triggered deployment and a subsequent hosted smoke test. Production remains BLOCKED pending independent review, hosted staging evidence, secrets controls, rollback/restore evidence, smoke tests and explicit exact-SHA Owner approval.


## 48. Full static preview hardening and manual Cloudflare deployment path — 19 Dec 2026
- Full preview source PR #101 branch `preview/orvania-cloudflare-pages` current head `686d2e59140d282c1dd02e3cb9069267f7d25157`. TDD security test commit `03950d606571c85c99b136aa7a8f01ca6e4dc3a1` failed as expected in [#50505566462](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50505566462), demonstrating missing CSP and symlink rejection. Builder fix adds restrictive CSP before page scripts, rejects symlinked pages/assets, and skips hidden asset files.
- Exact-head PR #101 CI [#50506177960](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50506177960) passed all three jobs: browser tests, ephemeral PostgreSQL/RLS migration checks and disposable ClamAV EICAR integration. Artifact [#17317360487](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50506177960/artifacts/17317360487), SHA-256 `06515f16236427b5722575b91de59727c6f8b27b281684d87cb1da3c10801061`, was downloaded and inspected: exactly 22 HTML pages plus `assets/orvania-logo.svg`; every page has non-production banner, noindex and CSP `script-src 'self' 'unsafe-inline'`; no admin/auth config/CNAME/Worker/function files are present.
- Updated PR #101 Cloudflare guide to Direct Upload, not Git integration. Full preview source branch is checked out by the deploy workflow; it is not merged to main.
- Draft PR #125 [manual Cloudflare Pages preview deployment](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/125) branch `feat/orvania-cloudflare-preview-deploy`, head `0fb6f30ae8a81c7a4c2f7d52112ba9ac048bb36e`, base `main`. Exact-head CI [#50506316253](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50506316253) passed, including manual-only trigger/secret-boundary assertions and `bash -n` validation of the preflight shell block.
- PR #125 workflow is manual `workflow_dispatch` only; no push/PR deployment trigger. It requires dispatch from `main` plus exact confirmation `DEPLOY_PREVIEW`. Build job checks out the fixed preview branch with credentials persistence disabled, runs tests/build and has no Cloudflare secrets. Deploy job downloads only the tested artifact, uses GitHub Environment `orvania-preview`, verifies or creates a Direct Upload project with production branch `main`, rejects Git integration/custom domains/wrong production branch, and deploys only to branch alias `preview`.
- Cloudflare project name: `orvania-preview`; production branch `main`; deployment branch alias `preview`; expected URL `https://preview.orvania-preview.pages.dev`. Required GitHub Environment secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. API token permission: Account → Cloudflare Pages → Edit, scoped to the ORVANIA account. Wrangler requires the token value, not token ID; if the one-time value was not saved, create a replacement token and revoke the unused one. Never share token values in chat or commit them.
- Windows 10 compatibility: Cloudflare's current Wrangler documentation says Wrangler CLI is supported on Windows 11, not Windows 10. Therefore local PowerShell/Wrangler deployment guidance in section 47 is superseded by the GitHub Ubuntu-runner workflow in PR #125. The owner only needs to add environment secrets and manually trigger the workflow after it is reviewed/merged.
- PRs #101 and #125 remain Draft. PR #125 has not been merged; no Cloudflare project has been created; no credentials were accessed; no preview deployment, custom domain, DNS, production host, Supabase or production secret changes occurred. Independent human review and hosted preview smoke tests remain outstanding. Production remains BLOCKED pending independent review, staging/rollback evidence and explicit exact-SHA Owner approval.


## 49. Cloudflare preview privacy gate — two-stage prepare/deploy — 19 Dec 2026
- PR #125 is now a two-stage manual workflow. Current exact head `b2febaae0a16e2c8052197848dfc2ce3f033f62f`; exact-head PR CI [#50506957158](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50506957158) passed all steps, including mode/confirmation tests, `bash -n` validation of both Cloudflare preflight blocks and Playwright browser tests.
- `mode=prepare` requires `PREPARE_PREVIEW`; it creates/verifies an empty Direct Upload project `orvania-preview` with production branch `main` and uploads no site files. This gives the Owner a chance to configure Cloudflare Access before publishing any preview content.
- `mode=deploy` rebuilds/tests the fixed 22-page preview source branch, downloads the tested artifact only in the deploy job, verifies Direct Upload/production branch/no custom domain, then deploys only to branch alias `preview`.
- Privacy is explicit: `access_mode=private` requires confirmation `DEPLOY_PRIVATE_PREVIEW` after the Owner enables Cloudflare Access and tests that the preview alias blocks signed-out visitors; `access_mode=public` requires `DEPLOY_PUBLIC_PREVIEW` and prints a warning that anyone with the URL may view it. The workflow cannot inspect Access policies programmatically; private mode is an Owner attestation. Cloudflare Access preview policy protects preview deployments/aliases, not the project's production `*.pages.dev` domain or custom domains. Production branch `main` remains without site content and no custom domain is attached.
- Cloudflare documents preview URLs as public by default and Access can protect them. UI path: Workers & Pages → project → Settings → General → Enable access policy. Official guide: https://developers.cloudflare.com/pages/configuration/preview-deployments/ . Direct Upload project creation/branch aliases: https://developers.cloudflare.com/pages/get-started/direct-upload/ .
- Windows 10: Wrangler CLI currently documents Windows 11 support, so local Windows Wrangler deployment is not recommended. The workflow uses GitHub's Ubuntu runner; the Owner does not need to install Wrangler locally. Official Wrangler system requirements: https://developers.cloudflare.com/workers/wrangler/system-requirements/ .
- Required environment secrets remain `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in GitHub Environment `orvania-preview`. Token scope: Account → Cloudflare Pages → Edit. The secret is the token value, not token ID; if the one-time value was not saved, create a replacement and revoke the unused token. Never share the value in chat or commit it.
- PR #125 remains Draft, open and mergeable; it has not been merged. No Cloudflare project has been created, no credentials were accessed, no deployment or Access policy was configured, and no DNS/custom-domain/production settings changed. Independent human review and the Owner's private/public choice are still outstanding. Production remains BLOCKED.
- This section supersedes the earlier single-stage `DEPLOY_PREVIEW` instructions in section 48 and the local PowerShell/Wrangler suggestion in section 47.


## 50. Virtual Agent Office session-revocation hardening — 19 Dec 2026
- Review of Draft PR #120 found that the Virtual Agent Office auth-state listener ignored a null Supabase session. If the Owner signed out in another tab or the session was revoked, the already-rendered Agent/task data could remain visible and the 30-second refresh timer would continue.
- Added stacked Draft PR #126: [clear Virtual Office data on Owner session revocation](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/126), based on PR #120 branch `feat/orvania-virtual-agent-office` at `f29621ab3c8423438ca34ece3f3e9e276b4c4787`.
- Test-first commit `7c606530ba60b1e38887d4caabbd250647da9355` adds a synthetic Supabase auth-state callback and asserts that a SIGNED_OUT event hides the dashboard, restores Owner sign-in and clears Agent/task content. Exact-head CI run [#50514219692](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50514219692) was still running at this hub update; RED failure is not yet confirmed.
- Fix commit `82cdd98f4f4d7352472de1da98c0220d735ff17a` adds synchronous session cleanup: stops refresh timer, clears in-memory workforce snapshots and selected Agent, resets task/Agent details and metrics, and returns to sign-in. The auth-state callback updates refreshed sessions synchronously and clears state on null session without making async Supabase calls inside the callback.
- Exact-head CI run [#50514392141](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50514392141) was queued/in progress at this update; do not claim success until all jobs complete and Playwright result is inspected.
- PR #126 remains open Draft and unmerged. No production Auth, Supabase project, database, RLS, migration, credential, feature flag, runtime worker, external tool, hosting, DNS or deployment changed. Independent review remains required; PR #120 and its upstream dependency stack remain Draft.
- Next action: verify the test-only RED run and exact-head fix CI, then perform focused review of the auth/session lifecycle and update this section with final evidence. Keep staging and production BLOCKED.


## 51. Virtual Agent Office session-revocation fix — CI verified — 19 Dec 2026
- Follow-up verification completed for Draft PR #126. Test-first run [#50514219692](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50514219692) failed on the new regression as intended: dashboard remained visible after the synthetic `SIGNED_OUT` event; 342 other tests passed.
- Fix commit `82cdd98f4f4d7352472de1da98c0220d735ff17a` exact-head run [#50514392141](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50514392141) completed SUCCESS: Playwright 344 passed, 2 skipped; ClamAV EICAR integration passed; PostgreSQL/migration security checks passed; all 3 jobs green.
- Updated PR #126 description with verified results: https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/126.
- Review status: no submitted reviews or inline review threads are present yet. PR #126 remains Draft/open/unmerged, stacked on Draft PR #120. Automated CI is not a substitute for independent human review.
- No production Auth, database, RLS, migrations, credentials, feature flags, worker runtime, hosting, DNS or deployment changed. Staging and production remain BLOCKED pending upstream review, human review, and release approval.


## 52. Virtual Office sign-out / in-flight request race — follow-up in progress — 19 Dec 2026
- Focused review of the merged-in-branch logic in PR #126 found a second session-lifecycle edge case: an authenticated Agent Office GET can already be in flight when a cross-tab `SIGNED_OUT` event arrives. `clearOwnerSession()` clears the view, but the pre-existing `loadOffice()` currently applies its response after await without checking that the same Owner session is still active. The response can repopulate hidden DOM/state after sign-out; `ownerSession()` can also resume and start its polling timer after the session was cleared.
- Added a deterministic Playwright regression to PR #126 branch `fix/orvania-virtual-office-auth-session-reset`, commit `a8a89e0d4b909d2ef8a8469b12c026b89a92ba31`. The test delays the synthetic Agent Office API response, emits `SIGNED_OUT`, releases the response, then asserts workforce content and metrics remain cleared.
- Exact-head CI run [#50515781444](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50515781444) was still running at this update. The Playwright test job had not completed; do not claim RED reproduction or pass yet. ClamAV EICAR and PostgreSQL/migration security jobs had passed.
- Planned minimal fix after confirming the test-first result: capture the initiating session token in `loadOffice()` and ignore a response if the active session/token no longer matches; after awaited Owner RPC and API load, re-check session identity before showing data or starting the 30-second refresh timer. Add/retain tests for sign-out during both RPC and API request if needed.
- No production Auth, database, RLS, migration, credentials, feature flags, workers, hosting, DNS or deployment changed. PR #126 remains Draft/open/unmerged. Staging and production remain BLOCKED.


## 53. Virtual Office in-flight response race fix — validation running — 19 Dec 2026
- Exact-head run [#50515781444](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50515781444) confirmed the new regression reproduced the second defect: after a delayed API response was released following SIGNED_OUT, the task board repopulated on both Chromium desktop and mobile. The other 344 tests passed and 2 were skipped; ClamAV EICAR and PostgreSQL/migration security jobs passed.
- Fix commit `4b140d2f418e3d48818baaa8bd3e87f084dd0ced` updates `virtual-agent-office.html`: `loadOffice()` captures the initiating access token and ignores responses if that token is no longer current; API requests receive that captured token explicitly. `ownerSession()` re-checks the token after the awaited Owner-role RPC and after API loading before showing data or creating the 30-second refresh timer. Refresh callbacks also verify the same session token. No async Supabase calls were added to the auth-state callback.
- PR #126 description now records the confirmed RED reproduction and the new fix. Exact-head validation [#50518846815](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50518846815) is running; do not claim green until Playwright, ClamAV and PostgreSQL jobs all complete successfully.
- PR #126 remains Draft/open/unmerged and stacked on Draft PR #120. No production Auth, database, RLS, migrations, credentials, feature flags, runtime workers, hosting, DNS or deployments changed. Staging and production remain BLOCKED pending passing CI, independent human review, and explicit release approval.
## 54. Virtual Office in-flight response race fix — exact-head CI passed — 19 Dec 2026
- Exact-head CI run [#50518846815](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50518846815) completed successfully for PR #126 head `4b140d2f418e3d48818baaa8bd3e87f084dd0ced`: Playwright website tests passed, disposable ClamAV EICAR integration passed, and PostgreSQL/migration security checks passed; all 3 jobs green.
- The second test-first regression had reproduced the stale-response defect on desktop and mobile in [#50515781444](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50515781444). The follow-up fix binds API response application and Owner-role continuation/refresh-timer setup to the initiating access token; stale work is ignored after sign-out or session replacement.
- Updated Draft PR #126 description with both confirmed test-first regressions and exact-head green CI evidence: https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/126.
- PR #126 remains open Draft/unmerged and stacked on Draft PR #120. No production Auth, database, RLS, migrations, credentials, feature flags, runtime workers, hosting, DNS or deployments changed. Independent human review remains required; staging and production remain BLOCKED.


## 55. Virtual Office token-refresh polling regression — fix submitted, exact-head CI pending — 19 Dec 2026
- Focused source review covered PR #120's Virtual Office page, Agent Office Edge Function, governance/RLS migration, runtime credential/attestation migration, runtime health/rate-limit and nonce/incident functions. The Edge Function validates the caller JWT with Supabase Auth, forwards the caller JWT to PostgREST so RLS remains authoritative, checks an explicit website-origin allowlist, enforces a request-body limit, and does not use a service-role key. Sensitive runtime credential issue/list/revoke RPCs independently require Owner authority. This is a focused source review, not a complete independent audit of every upstream dependency or hosted configuration.
- Found a further client lifecycle defect in PR #126: the 30-second polling interval closed over the access token that existed when Owner sign-in completed. On Supabase `TOKEN_REFRESHED`, the auth listener updated `session`, so the interval's old-token guard prevented all future polling.
- Added Draft PR [#128](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/128), stacked on PR #126. Test-first commit `3762a1310ad807e8a5988cd1128b9598a7cfe7fe` reproduced the defect on Chromium desktop and mobile in exact-head RED run [#50522090937](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50522090937): expected second API request, received only one. The other 346 Playwright tests passed and 2 were skipped; PostgreSQL/migration security and ClamAV EICAR jobs passed.
- Fix commit `51199362bcf687fcc5a42e4e6428973514d9efe9` makes the interval read the current session token at each poll. Each request still captures its own token and ignores responses after session replacement/sign-out. The auth-state callback remains synchronous and makes no async Supabase calls.
- Exact-head GREEN workflow [#50522432424](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50522432424) was queued when this section was written; do not claim pass until Playwright, PostgreSQL and ClamAV jobs all complete.
- PR #128 remains Draft/open/unmerged; PR #126 and PR #120 also remain Draft. No production Auth, database, RLS, migrations, credentials, feature flags, runtime workers, hosting, DNS or deployments changed. Independent human review and staging evidence remain required; staging and production remain BLOCKED.


## 56. Virtual Office token-refresh polling fix — exact-head CI passed — 19 Dec 2026
- Exact-head workflow [#50522432424](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50522432424) completed SUCCESS for PR #128 head `51199362bcf687fcc5a42e4e6428973514d9efe9`; all 3 jobs green.
- Playwright website tests: **348 passed, 2 skipped**. The new `TOKEN_REFRESHED` polling regression passed on Chromium desktop and mobile, verifying that the next and subsequent 30-second polls use the refreshed bearer token. Adjacent session-revocation and stale in-flight-response tests also passed.
- Ephemeral PostgreSQL/migration security checks passed; disposable ClamAV EICAR integration passed. The Playwright report artifact was uploaded by the workflow.
- Updated Draft PR #128 description with exact-head GREEN evidence: https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/128.
- PR #128 remains open Draft/unmerged, stacked on Draft PR #126 and ultimately PR #120. No submitted reviews or inline review threads are recorded; independent human review remains required.
- No production Auth, database, RLS, migrations, secrets, feature flags, runtime workers, hosting, DNS or deployment changed. Staging and production remain BLOCKED.
- Next: perform a focused review of the full Virtual Office client/server lifecycle and inspect upstream dependency/branch status before any integration recommendation.

## 57. Virtual Agent Office client/server lifecycle review — 19 Dec 2026
- Re-checked the current stacked PR chain and heads: #120 `f29621ab3c8423438ca34ece3f3e9e276b4c4787`, #126 `4b140d2f418e3d48818baaa8bd3e87f084dd0ced`, and #128 `51199362bcf687fcc5a42e4e6428973514d9efe9`. GitHub currently reports all three open Draft, unmerged and mergeable; #126 is based on #120 and #128 is based on #126.
- Re-reviewed the full Virtual Office browser lifecycle at #128 head: initial Owner session, Owner RPC authorization, manual sign-in, auth-state refresh, sign-out/cross-tab revocation, in-flight response invalidation, manual refresh and 30-second polling. The token-refresh fix correctly reads the active session token on each interval tick; each API request captures its own token and discards stale responses if the active token changes. Owner authorization is checked before the dashboard is shown, and the auth-state callback remains synchronous.
- Re-reviewed the Agent Office Edge Function and core governance/runtime migrations. The Edge Function validates allowed origin, public API key, caller JWT via `auth.getUser`, request method/content type and bounded POST body; it forwards the caller JWT to PostgREST so table RLS and Owner-only RPC checks remain authoritative. The service-role runtime ingestion/nonce functions are not exposed through the browser API. Sensitive runtime credential list/issue/revoke RPCs independently check `agent_office_is_owner()`.
- No critical flaw was identified in this focused review scope. This is not an independent third-party audit, full migration review, hosted Supabase configuration review, penetration test or production certification. Department-scoped access is intentionally enforced by RLS; the browser Virtual Office page itself gates the dashboard to the Owner.
- Review records: PR #120, #126 and #128 currently have no submitted GitHub reviews or inline review threads. Independent human review is still outstanding.
- Product/UI note: the Virtual Agent Office floor is a CSS isometric presentation (rotated department zones/desks), not a true interactive 3D/WebGL scene. Its layout and interaction tests are browser-verified on desktop and mobile; this should not be described as a full 3D model.
- No source changes were made in this review pass. No production Auth, database, RLS, migrations, credentials, feature flags, runtime workers, hosting, DNS or deployments changed. All three PRs remain Draft; staging and production remain BLOCKED.
- Next: request independent review of the PR stack, then review upstream branch/CI and hosted staging prerequisites before considering any merge or preview action.

## 58. Virtual Office dependency-stack and performance-summary review — 19 Dec 2026
- Revalidated exact PR heads and CI:
  - #120 Virtual Agent Office floor: `f29621ab3c8423438ca34ece3f3e9e276b4c4787`; run [#50493680353](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493680353) — all 3 jobs passed.
  - #126 session revocation/in-flight response fix: `4b140d2f418e3d48818baaa8bd3e87f084dd0ced`; run [#50518846815](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50518846815) — all 3 jobs passed.
  - #128 token-refresh polling fix: `51199362bcf687fcc5a42e4e6428973514d9efe9`; run [#50522432424](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50522432424) — all 3 jobs passed.
- Reviewed the next upstream dependency PR #117 performance summary patch. It adds an additive security-invoker view derived from the prior seven days of execution history, requires `agent_office_has_access(department_id,1)`, grants authenticated read-only access, and renders escaped/derived values in the Owner Agent Office. The success-rate denominator includes only succeeded/failed executions; average duration uses completed timestamps. Synthetic PostgreSQL security tests cover Owner read, Technology L1 read, Finance cross-department denial, counts and 66.7% success calculation. No critical defect identified in this focused patch review.
- Confirmed the upstream dependency chain is still entirely Draft/open and CI-green at inspected heads: #114 signed runtime requests/nonce replay protection (run [#50483564859](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50483564859)); #115 runtime incident telemetry/Owner triage (run [#50484868877](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484868877)); #116 Owner-triggered stale incident scan (run [#50498718147](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50498718147)); #117 performance summaries (run [#50486330004](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50486330004)). All four runs show all 3 jobs successful. No submitted reviews or inline review threads were found on #114–#117 or #120/#126/#128.
- Dependency risk: #120 is based on #117, which is based on #116, then #115, then #114, then the Agent Draft Review Service branch. Therefore #120/#126/#128 are not independently integratable; their complete ancestor stack needs review and an explicit integration plan. A green head run does not certify all upstream migrations or production readiness.
- No code changes, PR merges, Supabase changes, secrets, runtime activation, hosting, DNS or deployment occurred in this pass. All seven PRs remain Draft/open/unmerged. Production remains BLOCKED pending independent review of the full stack, hosted staging validation, rollback evidence and exact-SHA Owner approval.
- Next: trace and assess the remaining upstream Agent Draft Review Service dependency and its ancestors, then produce a consolidated integration risk map before proposing any release sequencing.

## 59. Agent Draft Service and upstream manager-assignment dependency review — 19 Dec 2026
- Focused review of PR #113 at head `7660bc0384ca9abb6396c9d37aa38f7924e327de`: reviewed the Agent Draft Edge Function, migration and ephemeral PostgreSQL security test patch. The endpoint accepts only POST JSON, rejects browser Origin requests, validates a custom runtime bearer credential, caps streamed request bytes, hashes the credential before service-role RPC use, allowlists draft types, and bounds title/body sizes. Database RPCs re-check service_role context, credential validity/revocation/expiry, verified healthy busy L2+ Agent state, assigned running task, and draft ownership; browser roles cannot directly mutate drafts. Owner review RPC is Owner-gated; approved means internal review only, not publication. No critical defect identified in this focused review.
- Scope limitation: this review is not a full independent audit of all ancestor migrations, runtime credential issuance, hosted Supabase configuration, service-role secret handling, rate limits or deployment behavior. The draft endpoint is a high-privilege service-role boundary and requires independent security review before activation.
- PR #113 exact head CI run [#50482748699](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482748699) was successful at inspected head. PR #113 has no submitted review or inline review threads.
- Next upstream dependency PR #112 (Owner-controlled department manager assignments) is open Draft/unmerged at head `09591696d4f2b283e2b5df0fc0ca88e8d11b03b5`; exact-head run [#50482016325](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482016325) completed successfully. No submitted reviews or inline threads found.
- Current reviewed chain extends #112 → #113 → #114 → #115 → #116 → #117 → #120 → #126 → #128. Every inspected PR is open Draft/unmerged, has a green exact-head CI run, and lacks independent review. Mergeable metadata does not resolve the security/dependency review gate.
- No source code, Supabase project, migration, Edge Function, secret, runtime worker, hosting, DNS or deployment was changed. Production remains BLOCKED.
- Next: continue mapping and reviewing the runtime-health/rate-limit ancestor of #112, then reconcile the full dependency chain and independent review requirements.

## 60. Runtime health/rate-limit ancestor mapped — 19 Dec 2026
- Identified the next upstream ancestor PR #111: “Runtime freshness monitoring and heartbeat rate limits”, base branch `feat/orvania-tool-authorization-preflight`, head `ca84bab89969988f4e8d84c024d2ddba82c51f98`. It is open Draft/unmerged and marked mergeable.
- Exact-head CI run [#50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870) completed successfully. No submitted GitHub review or inline review threads were found.
- PR #111 changes the Agent Runtime and Agent Office Edge Functions, adds migration `20261219000500_runtime_health_and_rate_limits.sql`, runtime health security tests, contract tests and UI status. It is now part of the mandatory review chain ahead of #112–#128.
- No source code or infrastructure changed. Next: inspect PR #111's heartbeat/rate-limit implementation and trace its tool-authorization preflight ancestor before any release recommendation.

## 61. Runtime rate-limit implementation and tool-authorization ancestry review — 19 Dec 2026
- Revalidated PR #111 head `ca84bab89969988f4e8d84c024d2ddba82c51f98`; exact-head run [#50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870) completed with all three jobs successful (website/Playwright and contract tests, ephemeral PostgreSQL migration/security checks, disposable ClamAV). PR #111 remains open Draft/unmerged. No submitted review or inline review thread exists.
- Reviewed the complete PR #111 rate-limit migration, runtime Edge Function, Owner API/UI and SQL tests against the underlying ingestion RPC in migration `20261219000300_agent_runtime_attestation.sql`. The ingestion RPC locks the Agent row `FOR UPDATE` before locking its credential and before inserting a runtime event. That per-Agent transaction lock serializes requests entering through the current runtime Edge Function/RPC path, so the trigger's rolling-window count is not simply an unprotected concurrent count on that path. The trigger rejects over-limit inserts and the Edge Function maps SQLSTATE `P0001` to HTTP 429.
- Derived runtime health is a security-invoker view; it does not mutate Agent verification/identity. It reports a previously healthy runtime as stale after two minutes without activity, and the Owner UI displays heartbeat age. No scheduled alerts, worker or automatic suspension is created.
- Remaining test/defence-in-depth gap: the new SQL test exercises the 121st heartbeat rejection, but does not directly exercise the 31st non-heartbeat/task event limit or concurrent insert contention. The trigger relies on the caller's per-Agent row lock rather than acquiring that lock itself. The current Edge Function calls the locking ingestion RPC; before adding any other service-role insert path, either preserve/enforce that lock invariant or make the trigger independently serialize by Agent. This is a hardening/test follow-up, not evidence that the current RPC path is bypassing the limit.
- Traced PR #111 base branch to PR #110 (tool-authorization preflight), then PR #109 (runtime identity/ingestion), then PR #108 (Agent Office governance/RBAC foundation). All are open Draft/unmerged. Exact-head CI evidence checked: #110 run [#50481130910](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481130910), #109 run [#50495998206](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495998206), and #108 run [#50496512933](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50496512933); all three jobs succeeded in each run. No submitted reviews or inline review threads were found on #108, #109 or #110.
- PR #110's preflight remains authorization-only: exact task/resource/action/payload and Owner approval are checked, but it is not a durable execution permit and does not atomically execute an external action. PR #109 provides the custom-token runtime ingestion path and hash-only credential storage; no live worker or hosted runtime is connected. PR #108 explicitly keeps Agent Office disabled by default and all migrations/functions CI-only.
- Dependency chain now traced for this segment: #108 → #109 → #110 → #111 → #112 → #113 → #114 → #115 → #116 → #117 → #120 → #126 → #128. All inspected PRs remain Draft/open/unmerged; green CI is not a substitute for independent review or a complete migration/hosted-configuration audit.
- No source code, test, PR description, Supabase project, secrets, credentials, runtime worker, feature flag, hosting, DNS or deployment changed in this pass. Production remains BLOCKED. Next: review PR #108's parent dependency #94/#93 and the full Agent Office governance foundation's integration prerequisites; keep the non-heartbeat/concurrency test gap on the hardening list.


## 62. Agent Office foundation parent dependencies #94/#93 traced — 19 Dec 2026
- Traced PR #108's base branch to PR #94 (“parallel orchestration protocol and resource locks”), which is stacked on PR #93 (“ORVANIA Command Center and immersive bookshelf”). Both are open Draft/unmerged.
- Revalidated current exact heads: #94 `d55bf62679b9a67072fce0c2243965733ac3769e`, exact-head run [#50448540213](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448540213); #93 `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91`, exact-head run [#50446135365](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446135365). All three jobs succeeded on each exact head (Playwright/contract tests, ephemeral PostgreSQL security/migration checks and disposable ClamAV EICAR).
- No submitted GitHub reviews or inline review threads were found on #93 or #94. The same remains true for #108–#111 checked in the prior section. Thus the wider dependency chain has green CI but no recorded independent GitHub review.
- PR #93 is the Command Center/read-only publishing UI and CSS bookshelf/reader foundation; its own description explicitly says agent profiles are reusable instructions, not running background workers, and the visual bookshelf/studio are CSS-based rather than a complete WebGL/360-degree environment. Payments, legal publication, integrations, email campaigns and moderation remain planning only. The PR states no production data, DNS, secrets, private manuscripts, payments, email or deployment were changed.
- PR #94 contributes orchestration protocol, task board, resource-lock ledger and a proposed integration queue; it is coordination/documentation rather than a production execution service. Its branch/body history includes older head/run references, but the current head `d55bf626...` has its own successful exact-head run #50448540213, which is the evidence to use.
- Dependency path for the Agent Office/Virtual Office stack now reaches #93 → #94 → #108 → #109 → #110 → #111 → #112 → #113 → #114 → #115 → #116 → #117 → #120 → #126 → #128. All are Draft/open/unmerged in the inspected metadata. The Agent Office feature flag remains disabled by default according to #108; runtime credentials/workers have not been deployed/connected.
- Integration gate: preserve this dependency order; reconcile the PR #94 lock/task-board plan with actual shared-file changes before any merge; obtain independent review of security-sensitive migrations, RLS/RPCs, service-role boundaries and Edge Functions; then validate on isolated hosted staging with rollback/restore evidence. CI-green status alone is not release approval.
- No code, test, PR description, merge, Supabase resource, secret, credential, feature flag, hosting, DNS or deployment changed in this pass. Production remains BLOCKED.


## 63. Agent Office governance/RBAC foundation focused security review — 20 Dec 2026
- Reviewed PR #108 current head `8ca25761ee995b35c75e92d16553ab83f95063f7`: governance migration `20261219000100_agent_office_governance.sql`, canonical seed migration, 363-line synthetic PostgreSQL security suite, JWT-verified Edge Function, API contract checks, feature-flag config and governance documentation.
- Confirmed additive governance schema, RLS enabled on all ten Agent Office tables, browser table grants revoked then explicitly least-privilege regranted, anonymous access denied, SECURITY DEFINER authorization helpers pinned to empty search_path, Owner-only membership/approval/suspension RPCs, department-scoped L3/L4/L5 policies, immutable task/grant identity guards, audit triggers and Owner-only verification/runtime identity changes. The prior L4 task-status bypass was closed by a database trigger and has a regression assertion.
- Edge Function review: JWT is validated with Supabase Auth; caller JWT is forwarded to PostgREST so RLS remains active; exact Origin allowlist, bounded body and public API key checks are present; no service-role secret is used by this governance endpoint; no external tool-execution action exists. UI flag defaults disabled and the page makes no auth/API request while disabled.
- Exact-head CI run [#50496512933](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50496512933) passed all three jobs: website/Playwright, ephemeral PostgreSQL governance/RBAC security, and disposable ClamAV EICAR. No submitted GitHub review or inline review thread was found for #108.
- No critical privilege-escalation flaw was established in the inspected PR #108 scope. Residual review question for the downstream tool-preflight chain: Agent rows are explicitly seeded with `permission_level=0` (L0), but PR #110's authorization RPC checks an L3+ tool grant and Owner approval without consulting the Agent row's own `permission_level`; its synthetic happy-path test currently authorizes an L0 Agent after an Owner issues an L3 grant. Clarify whether Agent L0 is only directory metadata or a hard execution ceiling. If it is a ceiling, #110 needs a test-first denial and an explicit permission-level check before any future gateway can rely on preflight. No code change made pending that product/security decision.
- Tracked project-board snapshot (updated 2026-12-19; 22 listed coordination tasks): 7 done, 8 in review, 7 blocked, 0 doing/todo. This is 7/22 = 31.8% of that limited task board, **not** an overall ORVANIA product-completion percentage. The board contains selected coordination/review tasks, not the full product roadmap.
- Agent Office dependency chain #93/#94/#108–#117/#120/#126/#128 is mapped; this does not mean every ancestor migration, hosted setting, provider integration or full product feature has been independently audited. All remain Draft/open/unmerged in inspected metadata; no production activation or release approval.
- No source, test, PR, database, secret, feature flag, deployment, DNS or runtime worker changed in this pass. Production remains BLOCKED.


## 64. Agent Runtime credential and event-ingestion focused review — 20 Dec 2026
- Reviewed PR #109 current head `27171e70bee815b8bf1e7483384c2ace04480850`: runtime Edge Function, credential/event migration, synthetic PostgreSQL security tests, static runtime contract, Owner UI/API integration and governance documentation.
- Credential lifecycle: Owner-only issuance/revocation/list RPCs; 256-bit random bearer token; SHA-256 hash-only database storage; one active credential per Agent; expiry bounded to 1–30 days; plaintext returned once; safe prefix/metadata list only. Expired active credentials are retired under the Agent row lock before replacement.
- Runtime endpoint: POST-only machine-to-machine path; rejects Origin/browser requests; validates strict bearer/event shapes and a 4 KiB body; hashes token and invokes the service-role-only ingestion RPC. JWT verification is disabled only for this endpoint because it uses its own custom bearer credential; service-role secret stays server-side. Agent Office GET checks Owner status before listing runtime credential metadata; non-Owners receive no credential list and Owner-check errors fail closed.
- Ingestion RPC: verifies service_role claim and token hash/expiry/revocation, locks Agent before credential (same order as issue/suspension), rechecks credential under lock, rejects terminal Agent states, uses unique per-Agent event IDs plus Agent-row serialization for idempotency, and requires verified/healthy Agent plus exact assigned task and Owner approval for approval-required task starts. Heartbeat updates liveness but cannot self-verify; task start/completion/failure create/update execution and task lifecycle records. Runtime cannot change Agent identity, permission, verification evidence or reactivate terminal Agent state.
- Focused review found no critical flaw in the inspected PR #109 scope. Remaining limitations are explicit: no worker is connected, no credential has been issued in a hosted environment, no challenge/response attestation exists, and no external tool action is executed. PR #111 adds downstream heartbeat/rate-limit monitoring; the separate tool preflight is PR #110 and is not an execution gateway.
- Exact-head PR #109 run [#50495998206](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50495998206) completed with all three jobs successful (Playwright/site + Agent Office, ephemeral PostgreSQL migration/security checks, disposable ClamAV EICAR). No submitted GitHub review or inline review thread was found.
- No code, tests, PR description, credential, secret, Supabase project, runtime worker, feature flag, hosting, DNS or deployment changed in this review. Production remains BLOCKED.


## 65. Tool preflight L0 privilege-escalation regression test added — 20 Dec 2026
- Reopened PR #110 at exact head `609261174ca1c7235cf2c9fea6cb56b2b05cfdf6` and re-read its authorization RPC and synthetic PostgreSQL test. The preflight checked an active L3+ tool grant but did not check the Agent row's own `permission_level`. The existing happy-path fixture seeded an L0 Agent and then authorized it after a separate L3 tool grant and Owner approval.
- Security interpretation: Agent `permission_level` is an Owner-controlled authority ceiling (the governance migration protects it as an Owner-only field), distinct from the tool-specific grant. A tool grant must not silently promote an L0 Agent. The preflight should require both Agent permission level >= L3 and the exact scoped L3+ tool grant, with Owner approval bound to the exact task/action/resource/payload.
- Added a test-first regression to `supabase/tests/agent-tool-authorization-security.sql` on PR #110 branch. Test commit: `ac342bf41ded0240db058b34402368db390ed0f9`. It asserts the L0 Agent is denied with reason `agent_permission_level_below_l3`, then explicitly Owner-promotes the synthetic Agent to L3 before the existing exact-scope happy path. This is test-only; no implementation fix yet.
- GitHub had not exposed an Actions run for the test-only head at the time of this update (PR and branch head confirmed at the new SHA; Actions API returned zero runs). RED is therefore **pending CI evidence**, not claimed as reproduced. Wait for/obtain the failing ephemeral PostgreSQL job before implementation.
- PR #110 remains open Draft/unmerged; prior exact-head run [#50481130910](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481130910) passed on the previous implementation head, but does not validate the new test. No submitted review or inline review threads found.
- No external tool execution, credentials, Supabase hosted changes, feature activation, merge, deployment or production changes occurred. Production remains BLOCKED.


## 66. Agent L0 tool-preflight escalation reproduced and fix committed — 20 Dec 2026
- PR #110's test-only commit `b74dd0469dbff0764756c8cb5b9e6f132b0051bc` produced a genuine PostgreSQL RED: run [#50526148328](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50526148328), migration-security job failed because the L0 Agent was returned as `allowed:true, reason:authorized` despite its separate L3 tool grant and exact Owner approval. This confirms the privilege-ceiling finding; this is not a syntax-only failure (the prior run #50525984720 did fail on a malformed dollar-quote in the test, corrected in the subsequent test commit).
- Implemented server-side fix in migration `20261219000400_tool_authorization_preflight.sql`: load the Agent's Owner-controlled `permission_level` and deny below L3 with `agent_permission_level_below_l3` before checking task/grant/approval. Exact-scope tool grant and exact Owner approval remain independently required.
- Fix commit: `5a34221839017407c7b38ad351c152ab5fafb00a`. PR #110 now has an Actions run [#50526245267](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50526245267) for this implementation head; at Hub update time it was queued, so GREEN is not claimed.
- Test file was concurrently corrected/cleaned in commit `b74dd0469dbff0764756c8cb5b9e6f132b0051bc`; no stale-file overwrite was performed. PR remains Draft/open/unmerged. No external tools are executed by this preflight; no production activation, hosted Supabase change, credentials, merge or deployment occurred.
