# ORVANIA Full-Site QA Acceptance Matrix

**Status:** In-progress QA inventory; not a release approval.
**Repository baseline:** `main` at `73a8917bf6c89a25ebbe89f4882cfb2abfd23d41`.
**Review date:** 2026-12-20.
**Test data policy:** Synthetic/public data only. Never run destructive or upload tests against production.
**Release boundary:** This document does not authorize merging, deployment, DNS changes, production credentials, paid services, or destructive database operations.

## Evidence rules

- **PASS (CI)** means the exact commit listed below passed its GitHub Actions workflow. It does not mean the hosted preview or every site feature passed.
- **PARTIAL** means a limited automated test exists, but end-to-end behavior or the real hosted environment is not verified.
- **NOT VERIFIED** means there is not yet sufficient evidence. It must not be presented as a pass.
- **BLOCKED** means a prerequisite or safe test environment is missing.
- Re-run tests against the exact immutable commit intended for release. A later commit invalidates earlier exact-head evidence.

## Verified CI evidence

| Scope | Exact commit | Run ID | Result | What it proves |
|---|---|---:|---|---|
| Mainline static-preview build and browser tests | `bd1314880d6385af80be79061f10d6db521b743b` | `50505218960` | PASS (CI) | Isolated preview safety/build/Playwright pipeline completed. |
| Preview interactions and homepage regression | `ddefd10a7efe03b5aac20571ffb66df9ffd08a58` | `50522325872` | PASS (CI) | English/Hindi switch, catalogue filters, mobile navigation and hidden admin link tests passed on the isolated static preview. |
| 3D Book Studio prototype | `8dfcae092b3d8448ad151075564497a67c7bffd8` | `50525788761` | PASS (CI) | Studio controls, book faces, trim/theme/format/page count, local cover preview, spine calculations and preview safety tests passed. |
| Agent Office isometric floor and governance | `f29621ab3c8423438ca34ece3f3e9e276b4c4787` | `50493680353` | PASS (CI) | The workflow's ephemeral PostgreSQL migration/RLS checks, runtime security contracts, TypeScript checks and website tests passed for this PR commit. |

All listed pull requests were observed as Draft/open during this review. A successful workflow does not mean the PR is merged or deployed.

## Full-site acceptance matrix

| Area | Current status | Evidence needed for acceptance |
|---|---|---|
| Public homepage, language switch, catalogue filters, mobile navigation | PARTIAL — PASS (CI) for isolated preview | Repeat on hosted preview at desktop/mobile widths; verify all navigation destinations and broken links. |
| Static preview isolation and safety | PARTIAL — PASS (CI) | Verify deployed preview banner, noindex, CSP, blocked backend calls and disabled unsafe forms/uploads on the actual preview URL. |
| Publishing services page and enquiry workflow | NOT VERIFIED end-to-end | Validate page content, field rules, consent, error/success states, backend persistence and owner/admin visibility in a disposable environment. |
| Login, signup, logout, password reset, session expiry/refresh | NOT VERIFIED end-to-end | Synthetic accounts; verify all flows, session revocation, role changes and unauthorized-route behavior. |
| Author dashboard, profile and project workspace | PARTIAL — PASS (CI), Draft PR #87 | Exact-head CI run [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950) passed on `d2273521851f95c7f67b6793b69ea0a735f7437c`. Dashboard/account/project prototype and disabled-auth security-gate tests are covered. Authentication remains intentionally disabled; hosted auth, profile persistence, project CRUD, role isolation and audit trail are NOT VERIFIED. |
| Manuscript upload, quarantine, malware scanning and review | PARTIAL — migration/security CI exists | Test real upload flow in isolated staging with harmless synthetic files; verify size/type limits, quarantine, scanner fail-closed behavior, review permissions and deletion/retention. Never use real manuscripts. |
| AI manuscript review | NOT VERIFIED | Verify provider boundary, consent, data minimization, error handling, cost controls and no unauthorized external transfer. |
| Cover Studio | PARTIAL — PASS (CI), Draft PR #75 | Browser-local cover concept, image validation and SVG/JSON export are tested. AI image generation, cloud persistence, printer-ready CMYK/bleed/preflight and production approval are NOT IMPLEMENTED. |
| 3D Book Studio | PARTIAL — PASS (CI) | Hosted-preview smoke test on desktop and Android; drag rotation, front/spine/back visibility, image preview, validation, calculations, resize and reduced-motion behavior. |
| Reader (EPUB/PDF), bookmarks, notes and progress | PARTIAL — PASS (CI), Draft PR #93 | Local EPUB/PDF prototype, EPUB navigation, sanitization, notes and bookmarks have synthetic Playwright coverage. Cloud sync, DRM, PDF page-level progress, purchases and entitlement checks are NOT IMPLEMENTED. |
| Agent Office / runtime / task monitoring | PARTIAL — PASS (CI) | Verify only connected agents show live status; test runtime authentication, stale heartbeat, task/event visibility, RBAC and owner revocation in isolated staging. Directory entries are not proof that agents are running. |
| Agent marketplace and skill assignments | NOT VERIFIED end-to-end | Verify discovery, assignment permissions, tenant isolation, versioning and that unavailable skills are not represented as active. |
| Payments / checkout / refunds | NOT VERIFIED | Test sandbox only: success, decline, cancellation, duplicate callback, refund and webhook signature/idempotency. Do not use live payment credentials. |
| Distribution / inventory / royalty calculations | PARTIAL — PASS (CI) for local prototypes only | PR #131 verifies browser-local inventory/royalty arithmetic, validation, currency separation and export with synthetic data. Live distributor feeds, stock systems, contracts, accounting, reconciliation, approvals and payouts remain NOT IMPLEMENTED / NOT VERIFIED. |
| Audiobook / video-book services | PARTIAL — PASS (CI), Draft PRs #79 and #84 | Audio cue/narration planning and video storyboard prototypes have CI coverage. Recording, playback, TTS, media rendering, upload, mastering, distribution and rights verification are NOT IMPLEMENTED. |
| Admin portal and owner controls | NOT VERIFIED end-to-end | Test least privilege, MFA/session policy if supported, audit events, unauthorized access and destructive-action confirmation. |
| Security / RLS / API boundaries | PARTIAL — migration and contract CI exists | Independent staging tests with multiple synthetic roles/tenants; verify actual API responses, storage access, secret exposure and rate limits. |
| Accessibility | NOT VERIFIED | Keyboard-only pass, focus order, labels, contrast, screen-reader smoke test, zoom and reduced-motion checks. |
| Browser/device compatibility | NOT VERIFIED on hosted site | Chrome, Edge, Firefox desktop; Android Chrome; tablet; responsive breakpoints and touch interactions. |
| Performance / reliability | NOT VERIFIED | Measure representative mobile/desktop load, console errors, failed requests, image sizes and interaction responsiveness. |

## Current known automated test coverage

The reviewed repository tree on `main` contains Playwright configuration and public-site/admin UI specs. The preview QA PR adds isolated-preview interaction tests; the 3D Studio PR adds a dedicated `tests/book-studio.spec.js` suite. These suites provide useful coverage but are not evidence of complete end-to-end coverage for every product module listed above.

## Required next QA sequence

1. Confirm the exact candidate branch/commit and build the isolated preview from that commit.
2. Deploy only to the already separate non-production preview host; no production domain or DNS changes.
3. Run hosted-preview smoke tests: homepage, all public links, language toggle, catalogue filters, services page, mobile menu and 3D Studio.
4. Execute authentication, author, manuscript, admin and Agent Office tests against a disposable staging backend with synthetic accounts and data.
5. Test reader, cover, payment, distribution, royalty, audiobook and video-book modules only where implemented; mark absent features NOT IMPLEMENTED after code inspection.
6. Complete accessibility, browser/device and performance checks.
7. Fix critical/high defects, rerun regression tests, and produce one final exact-commit QA report.
8. Keep production release blocked until the owner explicitly approves the exact release candidate.

## Release blockers

- Any cross-user/tenant data access or authorization bypass.
- Any secret or private manuscript exposure.
- Any upload/scanner path that fails open.
- Payment duplication, incorrect money/royalty calculations or unverified webhook handling.
- Critical broken author/admin workflows.
- Unresolved critical/high security findings.
- Missing exact-commit CI or hosted-preview smoke-test evidence.


## Repository audit findings (main branch)

A source-level audit of `main` at the baseline SHA above found these concrete coverage limits:

1. The committed Playwright suite on `main` contains only `tests/public-site.spec.js` and `tests/admin-ui.spec.js`.
2. Public-site tests check homepage section presence, local links, services-page HTTP response, signed-out admin login visibility and required submission fields. They do not submit an enquiry or prove backend persistence.
3. Admin UI tests replace the Supabase client with an in-memory mock. They exercise display/edit behavior and UI role gating, but do not prove real Supabase Auth, server-side authorization or database RLS.
4. The Playwright config defines Chromium desktop and Pixel 7 Chromium projects only. Firefox and Microsoft Edge are not configured in this baseline.
5. The default Playwright `baseURL` points to the GitHub Pages project URL. The workflow does not set `BASE_URL`; therefore its default run is not evidence of a smoke test against the Cloudflare Pages preview URL.
6. The website workflow installs Playwright Chromium and runs the test command. It does not itself provision a disposable Supabase environment or execute the manually dispatched author-RLS workflow.
7. The author-RLS workflow is manual and explicitly checks the configured Supabase hostname against the dedicated disposable project before running read-only checks. Its passing status must be checked separately; a regular website workflow does not imply it ran.

**Interpretation:** baseline automated tests are useful smoke/UI checks, not comprehensive end-to-end or authorization acceptance. The separate PR preview suites add useful static-preview checks but do not remove the above main-branch limitations until the exact candidate commit and hosted environment are tested.


## Feature implementation-state observations from main

The following are code/documentation observations, not live runtime test results:

- `ADMIN-SETUP.md` describes the current admin portal as a basic Supabase Auth admin CRUD tool for books/authors. It explicitly lists password-reset UI, MFA, audit history and staff invitation as not included.
- The same setup guide says the homepage catalogue is not connected to the admin-managed database records, and the enquiry form opens an email draft rather than storing an enquiry or uploading manuscripts.
- `print-inventory-fulfilment-studio.html` labels itself a local planning prototype. Its notice says sample stock/print-job data remains in the browser tab and no warehouse, printer, courier, supplier or accounting integration is connected.
- `sales-royalty-analytics-studio.html` labels itself an analytics prototype. Its notice says there are no retailer/distributor feeds, bank/payment provider, signed royalty contract or accounting integration; sample data is synthetic and estimates are not approved royalty statements or payouts.
- The baseline repository tree on `main` does not contain an author dashboard page, EPUB/PDF reader implementation, payment integration, audiobook/video-book workflow or cover studio page. These modules must be treated as NOT PRESENT IN MAIN BASELINE unless a specific open PR/feature branch supplies them and is separately reviewed.
- The master roadmap describes multiple author portal, manuscript and quarantine workstreams as future/open PR scope; roadmap text is not proof of implementation or release.

**Acceptance consequence:** inventory and royalty pages can be tested as isolated local prototypes (input validation, calculations, export, responsive UI), but cannot be accepted as live inventory/royalty integrations. Missing product modules must not be reported as failing tests; record them as NOT IMPLEMENTED IN MAIN BASELINE and separately track delivery.


## QA matrix document CI

- QA matrix commit: `9e54b398b826b979a20db2c5b13a431b297c235d`.
- Workflow run: `50528844502`.
- Result: PASS (CI), one job (`test`) completed successfully, including dependency install, Chromium install, website tests and report artifact upload.
- This validates the PR's current automated workflow; it does not validate the completeness of the QA matrix or execute every feature-level test.

## Change log update

- 2026-12-20: Added source-level audit of committed Playwright tests and workflow boundaries; QA documentation CI passed on the exact matrix commit.

## Change log

- 2026-12-20: Initial evidence-based matrix created from repository inventory and exact-head CI records. No production systems were changed and no live user data was used.


## Additional prototype functional-test evidence

- New test PR: [#131](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/131), branch `qa/orvania-prototype-functional-tests`.
- Exact test commit: `66559cef12af15a5fae4b8e7c2b167100cdd76cc`.
- Workflow run: [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125).
- Result: **PASS (CI)**; the `test` job completed successfully.
- Scope: 10 Playwright cases for synthetic inventory samples, availability/reservation rules, duplicate SKU rejection, stock movement ledger, synthetic statement calculations, currency separation, returns validation, filters and local JSON exports.
- Boundary: this verifies the two browser-local prototypes only. It does not verify live inventory, supplier/warehouse, retailer/distributor, bank, royalty contract, payout or accounting integrations.

## Updated QA status

- QA matrix PR #130 exact commit `f50843c80ac5c6250164fe6e61e77bead7755954`: workflow run [50529099294](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529099294) — **PASS (CI)**.
- Prototype test PR #131 exact commit `66559cef12af15a5fae4b8e7c2b167100cdd76cc`: workflow run [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125) — **PASS (CI)**.
- Both PRs remain Draft/open. No merge or deployment has occurred.
- The full-site acceptance matrix remains **IN PROGRESS**. Hosted-preview smoke tests, real disposable-backend authorization tests, accessibility, browser/device coverage and unimplemented product modules remain outstanding.


## QA coverage snapshot (20 December 2026)

The 20 acceptance areas above currently break down as follows:
- **6 PARTIAL:** public homepage/navigation; static preview safety; manuscript quarantine/security pipeline; 3D Book Studio; Agent Office/runtime governance; security/RLS/API contract CI.
- **1 PARTIAL for local prototype only:** inventory and royalty calculations, now covered by PR #131 CI. This does not mean live business integrations are implemented.
- **13 NOT VERIFIED / NOT IMPLEMENTED in the main baseline:** end-to-end services/enquiry; complete authentication lifecycle; author dashboard/project workspace; AI manuscript review; Cover Studio; reader end-to-end acceptance; marketplace; payments; live distribution/business integrations; audiobook/video-book production; full admin/owner acceptance; accessibility; hosted browser/device and performance acceptance.

This is an evidence-status count, not a percentage of all product development. Some rows group multiple capabilities; open Draft PRs may add features but are not merged/released. No row is fully accepted for production based on this matrix.


## Parallel workstream verification — 20 December 2026

The following open Draft PR heads were checked independently. CI evidence is tied to the exact SHA and does not authorize merging or production activation.

| Workstream | Draft PR / exact head | CI result | Verified scope and remaining boundary |
|---|---|---|---|
| Author Dashboard / account gate | [#87](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/87), `d2273521851f95c7f67b6793b69ea0a735f7437c` | IN PROGRESS — run [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950) | Account/dashboard regression tests are present; auth remains intentionally disabled, manuscript upload unavailable. Wait for all 3 jobs and test isolated hosted auth separately. |
| Manuscript processing security | [#15](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/15), `f7905f2d2b72d38bb8354197159650148c6e6ffe` | PASS — run [49622723962](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49622723962) | Local scanner/parser harness, container tests, in-memory job ledger and related security tests. No durable hosted queue, live Storage promotion, author download or AI provider execution. |
| Editorial readiness | [#71](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/71), `12fc1b9eb3755a101d75826a499c503f4db149b1` | PASS — run [50454236853](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50454236853), 3 jobs | Browser-local structural checks only; not AI editing, plagiarism detection or editorial approval. |
| Authentication helper / RLS | [#92](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/92), `1f972d5b2d94fc870d8259b5fee7daf6df769573` | PASS — run [50451565214](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50451565214), 3 jobs | Ephemeral PostgreSQL grant/policy role-matrix tests; hosted disposable Supabase and production review remain outstanding. |
| Reader / bookshelf / 3D | [#93](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/93), `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91` | PASS — run [50446135365](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446135365), 3 jobs | Synthetic Playwright coverage for EPUB/PDF local reader, sanitization, navigation, notes/bookmarks and CSS 3D interaction. No cloud sync, DRM, purchase entitlement or full immersive WebGL environment. |
| Full-site QA matrix | [#130](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/130), `42cf58b4cbe71c5f99868779de4ac06cbb9a038e` | PASS — run [50529385589](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529385589) | Documentation and acceptance-matrix workflow only; it does not itself execute every site acceptance test. |
| Inventory / royalty prototype tests | [#131](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/131), `66559cef12af15a5fae4b8e7c2b167100cdd76cc` | PASS — run [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125) | 10 local browser prototype cases; live stock, retailer, bank, contract, accounting and payout integrations remain absent. |

### Next parallel execution order

1. Complete PR #87's currently running three-job CI and inspect any failure before changing the branch.
2. Review manuscript pipeline's actual changed code against the quarantine-first state machine; CI harness success alone is not a hosted upload security sign-off.
3. Add hosted preview smoke tests only after a known isolated preview artifact is deployed by the owner; no production domain or credentials.
4. Audit missing product capabilities (Cover Studio, actual AI review, payments, audio/video production) separately from the local prototypes and label each as not implemented until code and tests prove otherwise.
5. Keep all PRs Draft and unmerged; integrate only after dependency and changed-file conflict review.


## Additional publishing-studio workstreams — exact-head evidence

The following open Draft branches contain browser-local planning/prototype implementations. Their successful CI runs validate the listed browser tests only; they do not turn these into connected production services.

| Capability | Draft PR / exact head | CI | Current product boundary |
|---|---|---|---|
| Author publishing production planner | [#73](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/73), `dbac033b145bff1a705f3ba35012288976b29898` | PASS — [50347262254](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50347262254) | Specification, user-entered quote assumptions and human checklist; no supplier order, print-ready files, payment or production release. |
| Cover Design Studio | [#75](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/75), `db25ee0038f48f6f3d07e417950b524a6ba91913` | PASS — [50347397702](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50347397702) | Local artwork preview and concept SVG/JSON exports; no AI image generation, cloud upload, print-ready CMYK/bleed/preflight or printer approval. |
| Interior Formatting Studio | [#76](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/76), `5c7019a7d9bf9ad197e11ff8e8d0f9e6c6214f55` | PASS — [50348601638](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50348601638) | Approximate pagination and HTML settings proof; not professional typesetting or final PDF/EPUB generation. |
| 3D Book Preview Studio | [#77](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/77), `5723871daafeacb29a2ca38c90ecfcefac6b1646` | PASS — [50349163214](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50349163214) | CSS 3D mockup; illustrative spine/thickness, no full WebGL publishing environment or printer-ready cover package. |
| Audiobook / Audio Series Studio | [#79](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/79), `2ac2f75f65dbf88db35b1da0fe92a62f79e5bd3e` | PASS — [50455063406](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50455063406) | Script/voice-role/cue planning only; no recording, playback, TTS, voice cloning, mastering or distribution. |
| Reader Bookshop / Digital Library | [#82](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/82), `8799f46daed4420942bf4a78faf3c55650cf8739` | PASS — [50373633028](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50373633028) | Demo catalogue, session basket and wishlist; no live checkout, payment, entitlement or fulfilment. |
| Help Centre / Support | [#83](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/83), `e071feddaf653a128737786a5cba97ae3ca9af52` | PASS — [50373661203](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50373661203) | FAQ and local support draft only; no ticket inbox, email, CRM, SLA or customer attachment service. |
| Video Production Studio | [#84](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/84), `02448d97629489dd42fd244e9d574a321b567dc7` | PASS — [50373667983](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50373667983) | Storyboard planning only; no video/audio/image rendering, upload, voice or social publishing. |
| Sales & Royalty Analytics | [#85](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/85), `ecaa706bf43ab77345334b4a68d5f3568a4a67d1` | PASS — [50373678924](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50373678924) | Manual synthetic statement arithmetic; no verified retailer imports, contract engine, accounting, invoice or payout. |
| Print Inventory / Fulfilment | [#86](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/86), `e71e4486cb9db704604d0362d57018680748f329` | PASS — [50373690574](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50373690574) | Local stock ledger simulation; no live warehouse, barcode, supplier, courier or physical reservation. |

**Cover Studio clarification:** an existing Cover Design Studio prototype is present in PR #75. The missing capability is the complete AI-assisted and print-production workflow, not the existence of any cover-design page.

**Integration warning:** these are stacked Draft PRs on different feature branches. Their individual green runs do not prove the combined branch graph is conflict-free or that a single integrated site build passes. Merge order and exact combined-head CI are still required.


## 20 December 2026 — Parallel security and QA refresh

This addendum supersedes any older in-progress status below for the same exact commit only.

| Workstream | Draft PR / exact head | Exact-head CI | Verified scope and boundary |
|---|---|---|---|
| Author account/dashboard security gate | [#87](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/87), `d2273521851f95c7f67b6793b69ea0a735f7437c` | PASS — [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950) | Login, registration and recovery stay disabled; dashboard/upload controls remain hidden; tests assert no Supabase API or SDK requests while disabled. No live author authentication or upload. |
| Private manuscript quarantine/clean bucket foundation | [#104](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/104), `74a0b5cb3d36476a5ab9b1703c755f5bb244640f` | PASS — [50471316291](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50471316291) | CI covers draft private bucket migration and policy contracts. Browser roles are denied access to quarantine and clean buckets. No trusted upload issuer, worker or promotion flow is implemented. |
| Manuscript upload transport decision gate | [#106](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/106), `7165af7ef49c0c7b1bd442c3b5412a23d0d95c49` | PASS — [50474558273](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50474558273) | Documentation contract tests record why 2-hour non-individually-revocable signed URLs are not selected and gate S3 SigV4 on disposable proof. No upload transport or credentials activated. |
| Full-site QA matrix refresh | [#130](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/130), `361df55c3bfa61c16b1e20581581d28ec058da0c` | PASS — [50529607074](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529607074) | Documentation/acceptance matrix CI only; it does not execute every acceptance test or prove hosted staging. |
| Inventory and royalty local-prototype tests | [#131](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/131), `66559cef12af15a5fae4b8e7c2b167100cdd76cc` | PASS — [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125) | Ten synthetic browser-local tests. No live stock, retailer, bank, contract, accounting or payout integration. |

**Current interpretation:** CI is green for these exact commits, but all PRs remain Draft and unmerged. These checks do not authorize a production database migration, author login, manuscript upload, hosting deployment or release. The full-site acceptance matrix still contains NOT VERIFIED capabilities, and hosted preview/device/accessibility/performance acceptance remains outstanding.


## 20 December 2026 — Exact-head status reconciliation

This section supersedes earlier pending/in-progress labels for the exact commit SHAs below. Historical run results remain tied to their own commits.

| Workstream | Draft PR / exact head | Exact-head CI | Verified scope and boundary |
|---|---|---|---|
| Author account/dashboard security gate | [#87](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/87), `d2273521851f95c7f67b6793b69ea0a735f7437c` | PASS — [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950), 3 jobs | Disabled auth/upload gates and zero Supabase SDK/API requests while disabled. No live author login, hosted profile or manuscript upload. |
| Manuscript scanner/parser prototype | [#15](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/15), `f7905f2d2b72d38bb8354197159650148c6e6ffe` | PASS — [49622723962](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49622723962) | Local scanner/parser harness, deterministic security tests, container smoke tests and in-memory ledger. Does not prove a hosted worker, durable queue, Storage promotion, author download or production malware service. |
| Private quarantine/clean bucket migration contract | [#104](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/104), `74a0b5cb3d36476a5ab9b1703c755f5bb244640f` | PASS — [50471316291](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50471316291) | Ephemeral PostgreSQL migration-chain tests prove anon/authenticated read/write denial for the two draft buckets. No migration applied to live Supabase. |
| Upload transport security decision | [#106](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/106), `7165af7ef49c0c7b1bd442c3b5412a23d0d95c49` | PASS — [50474558273](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50474558273) | Documentation/static contract tests only. No upload capability issuer or S3 credentials enabled. |
| Full-site QA matrix latest refresh | [#130](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/130), `be9b2014f013093e0e1646d7cbd4f109d09fdd41` | PASS — [50529779517](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529779517) | Exact-head documentation/website workflow passed. This does not itself execute all acceptance areas or prove hosted preview acceptance. |
| Inventory / royalty local prototype tests | [#131](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/131), `66559cef12af15a5fae4b8e7c2b167100cdd76cc` | PASS — [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125) | Ten synthetic browser-local tests only. No live retailer, bank, accounting, contract or payout integration. |

**Release interpretation:** All listed PRs remain Draft/open. The CI results are evidence for their exact heads only. No production migration, upload, worker deployment, author activation, merge or release is authorized by these checks.
