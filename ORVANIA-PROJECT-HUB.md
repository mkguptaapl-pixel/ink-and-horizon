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
| [#87](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/87) | Author Project & Contract Workflow | `feat/orvania-author-project-contract-workflow` | `0341dde` | Mergeable |
| [#88](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/88) | Mobile Homepage Interactions | `fix/orvania-mobile-homepage-interactions` | `ab82507` | **Not mergeable** |
| [#89](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/89) | Payments & Invoicing Architecture (docs only) | `feat/orvania-payment-invoicing-architecture` | `0ccf4d9` | **Not mergeable** |
| [#90](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/90) | SEO, AI Discovery & WCAG | `feat/orvania-seo-ai-discovery` | `e23f070` | **Not mergeable** |
| [#91](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/91) | Tablet Navigation Overflow | `fix/orvania-tablet-navigation-overflow` | `63a2573` | Mergeable |
| [#92](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/92) | Supabase Admin Helper Execution Hardening | `security/restrict-admin-helper-execution` | `1f972d5` | Mergeable |
| [#93](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/93) | Command Center / Living Library | `feat/orvania-command-center-dashboard` | `890249c` | Mergeable |
| [#94](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/94) | Parallel Orchestration / Task Board | `agent/command-center/orchestrator-v1` | `d55bf62` | Mergeable |
| [#95](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/95) | Public Enquiry Anti-abuse Follow-up | `security/enquiry-rate-limit-notifications` | `419a226` | Mergeable |
| [#96](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/96) | Audio Production Studio Regression Fixes | `fix/orvania-audio-studio-regressions-on-author-stack` | `54df11a` | Mergeable |
| [#97](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/97) | Protected Disposable Supabase Workflow | `security/protect-disposable-supabase-workflow` | `4ec1282` | Mergeable |
| [#98](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/98) | Legacy Office Format Security Regression Tests | `security/explicit-legacy-office-format-deny` | `11eb5f2` | Mergeable |
| [#99](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/99) | Central Project Hub / coordination evidence | `docs/update-central-hub-pr96-98-evidence` | `fe7e064` | Mergeable |
| [#100](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/100) | Parser ZIP archive member limits | `security/parser-archive-member-limits` | `27004e0` | Mergeable |
| [#101](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/101) | Isolated static website test preview | `preview/orvania-cloudflare-pages` | `2ee0091` | Mergeable |
| [#102](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/102) | Responsive multi-viewport homepage coverage | `test/responsive-multi-viewport-matrix` | `28ea80b` | Mergeable |
| [#103](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/103) | Trusted-only manuscript version metadata / SECURITY DEFINER hardening | `security/author-version-metadata-service-only` | `5dfe970` | Mergeable |
| [#104](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/104) | Private quarantine and clean manuscript Storage buckets | `security/quarantine-clean-bucket-foundation` | `74a0b5c` | Mergeable |
| [#105](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/105) | Central Project Hub follow-up: PR #103–#106 evidence | `docs/hub-handoff-quarantine-storage` | `9eaf1d0` | Mergeable |
| [#106](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/106) | Manuscript upload transport security gate | `docs/signed-upload-capability-gate` | `790ab2c` | Mergeable |
| [#107](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/107) | Remove unreferenced test file from default branch | `chore/remove-unreferenced-transport-test-from-main` | `abe8dda` | Mergeable |

### Dependency / branch structure
- PRs #80–#87 form a stacked sequence: each successive feature branch is based on the previous feature branch, ending with #87 based on #86.
- PR #88 is based on #87 and is diverged: 13 commits ahead / 8 behind; changed files overlap in `index.html`, `tests/public-site.spec.js`, `author-dashboard.html`, and `tests/author-project-contract-workflow.spec.js`. GitHub reports not mergeable. Do not force-push or rewrite history. A safe sync/rebase action is not available through the connected GitHub tools in this session.
- PR #89 is diverged: 2 commits ahead / 7 behind; its unique architecture document is `docs/ORVANIA-PAYMENTS-INVOICING-ARCHITECTURE.md`, but it also edits `tests/author-project-contract-workflow.spec.js`. GitHub reports not mergeable. Do not rewrite shared history; coordinate a safe branch sync before integration.
- PR #90 is diverged: 13 commits ahead / 6 behind; changed files overlap in `index.html`, `tests/public-site.spec.js`, `publishing-services.html`, `robots.txt`, and `sitemap.xml`. GitHub reports not mergeable. Do not force-push or rewrite history. A safe sync/rebase action is not available through the connected GitHub tools in this session.
- PRs #91 and #92 are based on #90 and currently reported mergeable.
- Do not flatten this stack or change base branches casually. Resolve dependencies in a deliberate, reviewed order.

## 5. Verified evidence and current work

### PR #87 — Author Project / Contract Workflow
- Current observed head: `0341ddeac98fc7e256b077eac78ba1bffedcc83e`.
- Exact-head workflow #50441368142 passed all 3 jobs on this head.
- Earlier RED regression run #50439866044 failed as expected: Playwright proved the disabled author-account page still requested the Supabase SDK CDN. The subsequent gated SDK loading and regression tests cover both `author-account.html` and `author-dashboard.html`.
- Auth config remains disabled; the isolated test project's publishable key remains empty; live registration and manuscript upload remain off.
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


### PR #96 — Audio Production Studio regression fixes
- Current head: `54df11a7ef912bdd10dc4a834ed56e2ba25de8da`; based on PR #87's author project workflow branch.
- Exact-head workflow #50459421533 passed all 3 jobs: website Playwright, ephemeral PostgreSQL migration/security checks, and disposable ClamAV EICAR integration.
- Fixed chapter deletion to remove its linked production cues and loading a sample project to reset rights/quality checklist selections. Added Playwright regression coverage in `audio-production-studio.html` and `tests/audio-production-studio.spec.js`; updated this hub on its feature branch.
- This is a browser-only production-planning prototype; it does not record/generate audio, accept manuscripts, authenticate authors or connect to production services. Preserve PR #87's gated SDK loading; no dashboard page was copied wholesale.

### PR #97 — Protected disposable Supabase workflow
- Current head: `4ec128214cfefdd30caa7768112b6f6b7231b00c`; stacked on PR #31's disposable integration harness.
- Exact-head workflow #50459226702 passed the workflow safety contract, migration fixture, cross-row SQL, full migration-chain/RLS tests and website Playwright.
- Binds the hosted test job to GitHub Environment `orvania-disposable-supabase`, replaces generic repository secrets with seven `ORVANIA_TEST_*` Environment secrets, and adds static regression coverage plus runbook guidance.
- No hosted workflow was dispatched and no Environment, reviewer restriction, secrets, Supabase project, database or production configuration was changed. Before any future live test, an owner must manually verify main-only branch restriction, required reviewer/prevent-self-review settings where available, and all seven Environment secrets.

### PR #98 — Legacy Office format security regression tests
- Current head: `11eb5f2d3df3cd8aa7252d79e7d39b616ff3f30e`; based on PR #15's manuscript-processing security prototype.
- Exact-head workflow #50459696771 passed: worker security tests, pipeline integration, job-ledger tests, Python parser tests, isolated Docker container smoke test, and website Playwright.
- Added negative tests in `tests/test_manuscript_parser.py` and `tests/manuscript-worker.test.mjs` to assert rejection of legacy `.doc`, macro-enabled `.docm`, and `.dotm`; clarified `docs/ORVANIA-MANUSCRIPT-FORMAT-SUPPORT-DECISION.md`. No accepted formats or runtime behavior were broadened.
- TXT, DOCX and ODT remain the only prototype formats; PDF, RTF and legacy/macro-enabled Office formats remain unsupported. No real uploads or manuscript data were used. Draft only.



### PR #100 — Parser ZIP archive member limits
- Current head: `27004e0e943253280df549df31fb10d01c167785`; stacked on PR #98's `security/explicit-legacy-office-format-deny` branch.
- Test-first RED commit: `b0e002afe61da17cbd8640fb0ffa72a0bbc8a977`. Exact-head RED run #50460221579 failed on the two intended new cases: an oversized unreferenced ZIP member and a high-compression-ratio unreferenced ZIP member.
- Implementation validates encryption flags, expanded size and compression ratio for every ZIP central-directory member, including unreferenced media/attachments. Added duplicate-name, symlink, entry-count and unreferenced-member regression cases. TXT/DOCX/ODT allowlist remains unchanged.
- Exact-head run #50460277813 passed all steps: worker security, pipeline integration, job-ledger syntax/tests, parser security tests, isolated Docker container smoke, Playwright browser installation and website tests. Playwright report artifact #17298394017 was retained through 2 January 2027.
- Synthetic local fixtures only; no live manuscripts, uploads, Supabase, production services or production settings touched. Draft only; no merge/deployment.

### PR #101 — Isolated static website test preview
- Current head: `2ee009160db49baa49b725f5810c754e365ec637`; branch `preview/orvania-cloudflare-pages`, based on PR #87's author-workflow feature stack.
- Added `scripts/build-preview.mjs`, `tests/static-preview-build.test.mjs`, a CI build/artifact step, `docs/ORVANIA-TEST-PREVIEW-CLOUDFLARE.md` and `.gitignore`.
- The allowlisted static preview contains 22 HTML pages and the logo asset. It excludes admin portal, Supabase configuration, author-auth config, CNAME, docs, migrations, scanner services, tests and other repository internals.
- Preview pages receive noindex metadata and a visible banner. Author auth is replaced with a disabled stub; all form submissions, file inputs and Supabase network calls are blocked. Browser-only studio prototypes and local sample data remain available.
- TDD RED evidence: test-first commit `e047607e5e764d6960e20081e2e01e6f440f0d5a`; run #50461290477 failed as expected because the builder did not yet exist.
- Exact-head run #50461491986 passed all 3 jobs: preview safety tests, actual repository build, artifact upload, Deno type-check, Playwright website tests, ephemeral PostgreSQL security/migration tests and disposable ClamAV EICAR integration.
- Static preview artifact #17298074869 expires 26 December 2026. It is downloadable for local review; it is not a hosted URL.
- Cloudflare Pages setup instructions are documented. No Cloudflare account is connected and no `pages.dev` deployment exists yet. Owner must create a separate Pages project using production branch `preview/orvania-cloudflare-pages`, build command `node scripts/build-preview.mjs`, output directory `dist-preview`, and no custom domain or secrets.
- No GitHub Pages settings, DNS, CNAME, production hosting, Supabase, secrets, live forms, author auth, uploads, payments or provider configuration changed. Draft only.

### Website test-preview status
- Existing GitHub Pages is production-associated because the default-branch `CNAME` points to `orvaniaglobal.com`; never use it for a test branch.
- A safe static test package is now available from CI artifact #17298074869 and the local review ZIP generated from that artifact. It is not a live hosted preview.
- The separate Cloudflare Pages project remains owner-setup pending. Keep production integrations disabled and do not attach any production custom domain.




### PR #102 — Responsive multi-viewport homepage coverage
- Current head: `28ea80b9b15e0594c37f77584d872e9b04b7d691`; branch `test/responsive-multi-viewport-matrix`, stacked on PR #91's tablet-navigation branch.
- Added `tests/responsive-multi-viewport.spec.js` covering 14 viewport widths: 320, 360, 375, 390, 414, 540, 700, 760, 768, 980, 1024, 1280, 1440 and 1920px, across the existing desktop Chromium and Pixel 7 mobile projects.
- Initial exact-head run #50462827420 exposed horizontal document overflow at 1024px in both projects (324 passed, 2 failed). Fixed the homepage nav breakpoint to collapse through 1100px and extended the test assertion for compact-laptop widths.
- Exact-head workflow #50466542560 completed successfully across all 3 jobs. Playwright: 326 passed, 2 skipped (desktop Chromium + Pixel 7 mobile); all 14 viewport widths passed, including 1024px. Scanner worker unit suite: 19 passed. Ephemeral PostgreSQL author enquiry/identity/private storage/quarantine/project milestone/admin/rate-limit checks passed; disposable ClamAV EICAR integration passed. Playwright report artifact #17301685539 was uploaded with 14-day retention.
- Local mock only; no live Supabase, real author data, manuscript uploads, production database, secrets, DNS or deployment changes. Draft only; no merge/deployment.

### Author identity / manuscript security branch reconciliation — PRs #31 and #51
- Current PR #31 head: `a5c890f6aea6c8ceafd19befd229d9ef762beac8`; exact-head CI #50273243819 passed. PR #31's branch is 41 commits ahead of its base `phase-2/author-project-rLS-test-permission-fix` with no behind commits.
- Current PR #51 head: `7742488d7c6eb81b88ae4d3178c9f9eca176a862`; exact-head CI #49804352605 passed. PR #51's branch is 26 commits ahead of its base `phase-2/fix-supabase-migration-order` with no behind commits.
- Direct branch comparison remains **diverged: #31 is 129 commits ahead and 23 behind #51** (merge base `086fbdddca1eca7efe38bf182d77f1cd42d7a00c)). The branches also touch shared migration, workflow, harness, author portal and test files. Do not wholesale merge/rebase/copy either branch; owner-controlled canonical migration reconciliation is still required.
- PR #97 is based on PR #31's current head and is 4 commits ahead / 0 behind. Its protected workflow changes passed exact-head CI #50459226702. It corrects workflow credential scoping but does not prove GitHub Environment protection settings have actually been configured.
- No live Supabase workflow has been dispatched. No credentials, GitHub Environment settings, production schema/data or production Supabase configuration were changed.

### PR #103 — Trusted-only manuscript version metadata hardening
- Current head: `5dfe9705077108960ac9f0606e0372da19c18404`; stacked on PR #97's protected disposable-workflow branch.
- TDD RED runs #50468527889 and #50468991083 reproduced the unsafe SECURITY DEFINER search path and missing legacy INSERT-policy removal. Exact-head run #50469054177 passed the static contracts, ephemeral PostgreSQL migration-chain/RLS tests and Playwright (50 passed).
- Forward-ported only the focused security changes from divergent PR #51: empty SECURITY DEFINER/trigger search paths, schema-qualified privileged references, no browser INSERT grant/policy on `manuscript_versions`, explicit removal of any legacy INSERT policy, and Author A/B denied metadata-insert tests.
- Trusted server-side quarantine/scanning service is the intended metadata writer, but that service is not deployed or enabled. Legacy browser Storage access remains blocked by the separate restrictive policy. Author uploads remain disabled.
- No live Supabase workflow, production database, credentials, author uploads or deployment. Draft only.

### PR #104 — Private quarantine and clean manuscript Storage buckets
- Current head: `74a0b5cb3d36476a5ab9b1703c755f5bb244640f`; branch `security/quarantine-clean-bucket-foundation`, stacked on PR #103.
- Adds draft-only migration `supabase/migrations/20261219_manuscript_private_buckets_draft.sql` for private `orvania-manuscript-quarantine` and `orvania-manuscripts-clean` buckets, 50 MiB pilot limits, TXT/DOCX/ODT MIME allowlist and a restrictive `anon, authenticated` deny policy for all object operations. Existing legacy-bucket denial is preserved.
- Test-first RED #50471071194 failed because the migration did not yet exist. Intermediate exact-head runs #50471147250 and #50471235646 caught and documented test-contract issues; corrected test code is at the latest head.
- Exact-head run #50471316291 completed successfully: private-bucket static contract, migration fixture contract, cross-row integrity PostgreSQL tests, full ephemeral PostgreSQL migration-chain/RLS tests (including denial of reads and writes by authenticated and anonymous roles despite a broad permissive fixture policy), and website Playwright (50 passed). Artifact #17302912764 uploaded.
- Buckets are scaffolding only: no upload capability, server control plane, worker gateway, scanner, clean promotion, ready-state or author download path exists. No live Supabase, bucket, production, secret, author upload or deployment changed. Draft only.

### Hub workflow verification
- Central Project Hub PR #99 head `fe7e06442976cebe78806a42c4cc1106f7ef1b3a` exact-head workflow #50469221194 completed successfully across all 3 jobs: website/scanner, ephemeral PostgreSQL author-enquiry and migration/RLS checks, and disposable ClamAV EICAR integration.
- No live Supabase workflow or production action was performed.

## 6. Immediate priorities

1. Reconcile the author identity and manuscript security migration sequence across PRs #11, #31, #51 and #92. Preserve one canonical migration path; do not wholesale merge the diverged #31/#51 branches.
2. Extend the disposable live-test harness only after the GitHub Environment `orvania-disposable-supabase` is manually verified by the owner; add editor/admin and suspended/unlinked account coverage before any hosted dispatch. No live dispatch is authorized by this hub update.
3. Do not issue upload capabilities until transport behavior is verified. PR #106 records why the default two-hour non-revocable signed-upload token is not the current choice. A disposable S3 SigV4 feasibility test may proceed only after owner approval of the isolated project/settings; otherwise design a dedicated gateway. Then implement the server-side session control plane, worker gateway, durable job operations, trusted clean-object promotion and ready-only download. Keep real manuscript uploads disabled.
4. Continue public-site branch integration for #88–#91 with exact shared-file conflict analysis; do not force-push or change PR bases to hide divergence.
5. Complete a combined responsive/accessibility/SEO/performance audit after the shared homepage stack is reconciled.
6. Keep all PRs Draft until owner explicitly approves merge; no production deployment.

## 7. Active work / hand-off log

Each ChatGPT window should add an entry here before overlapping work and update it when handing off.

| Date | Workstream / PR | Window or agent | Branch / commit | Status / next action |
|---|---|---|---|---|
| 2026-12-19 | Manuscript legacy-format deny regression / #98 | Current coordinating session | `security/explicit-legacy-office-format-deny` / `11eb5f2` | Added parser and scanner-worker rejection tests for `.doc`, `.docm`, `.dotm`; clarified format policy. Exact-head run #50459696771 passed all tests including Docker smoke and Playwright. Draft only; no uploads enabled. |
| 2026-12-19 | Audio Studio regression fixes / #96 | Current coordinating session | `fix/orvania-audio-studio-regressions-on-author-stack` / `54df11a` | Chapter cue cleanup and sample-project checklist reset; exact-head run #50459421533 passed all 3 jobs. Browser-only prototype; production auth/upload unchanged. |
| 2026-12-19 | Protected disposable Supabase workflow / #97 | Current coordinating session | `security/protect-disposable-supabase-workflow` / `4ec1282` | Environment-scoped secrets + protected Environment contract; exact-head run #50459226702 passed. No hosted dispatch or Environment settings/secrets changed; owner verification remains prerequisite. |
| 2026-12-19 | Author access regression tests / #87 | Current coordinating session | `feat/orvania-author-project-contract-workflow` / `158605b` | Added disabled-state, hidden recovery panel and no-Supabase-network assertions. Parent commit `a1826f1` exact-head CI run #50439320107 passed all 3 jobs; newest commit CI pending verification. |
| 2026-12-19 | Central project coordination | Current coordinating session | `feat/orvania-author-project-contract-workflow` / `8beb19f` | Read latest hub, AGENTS, Copilot instructions, all 19 mapped project skills and relevant specialist profiles. Refreshed CI and branch evidence. |
| 2026-12-19 | Parser ZIP archive member limits / #100 and website preview assessment | Current coordinating session | `security/parser-archive-member-limits` / `27004e0`; CI #50460277813 | Exact-head parser, isolated Docker and Playwright website tests passed. GitHub Pages is enabled but the default-branch CNAME is the production domain; no isolated preview URL verified. Keep test preview off Pages until a separate host/domain is approved. |
| 2026-12-19 | Isolated static website preview / #101 | Current coordinating session | `preview/orvania-cloudflare-pages` / `2ee0091`; CI #50461491986 | Built and uploaded 22-page static preview artifact #17298074869. Safety tests, actual build, Playwright, ephemeral PostgreSQL and ClamAV jobs passed. Cloudflare Pages setup documented; owner account connection required. No production hosting/domain/settings changed. |
| 2026-12-19 | Responsive viewport matrix / #102 | Current coordinating session | `test/responsive-multi-viewport-matrix` / `28ea80b`; CI #50466542560 | Fixed 1024px horizontal overflow by collapsing navigation through 1100px. Exact-head CI passed all 3 jobs; Playwright 326 passed / 2 skipped, scanner worker 19 passed, ephemeral PostgreSQL and disposable ClamAV checks passed. No production changes; Draft only. |
| 2026-12-19 | Private quarantine/clean Storage bucket foundation / #104 | Current coordinating session | `security/quarantine-clean-bucket-foundation` / `74a0b5c`; RED #50471071194; exact-head #50471316291 | Added two private 50 MiB buckets and restrictive browser-role deny policy; preserved legacy-bucket deny. Static contracts, migration fixture, ephemeral PostgreSQL migration-chain/RLS checks and Playwright 50 passed. No live Supabase, upload API, worker, production or author data changes. Next: design and test server-side upload-session authorization and worker gateway; keep upload disabled. |
| 2026-12-19 | Manuscript upload capability / S3 Session Token feasibility gate / #106 | Current coordinating session | `docs/signed-upload-capability-gate` / `7165af7`; RED #50472847348, #50474187727 and assertion-fix runs #50474229901–#50474400311; exact-head CI #50474558273 passed | Updated ADR/API contract to use Supabase's documented user-JWT S3 Session Token mode (`project_ref` + public `anonKey` + verified user JWT), name the `publishableKey` compatibility caveat, and prohibit generated project-wide S3 keys that bypass RLS. Six static regression assertions passed. Exact-head CI passed the disposable Supabase safety gates, manuscript hardening/private-bucket/upload-transport contracts, migration fixture, cross-row PostgreSQL checks, full ephemeral PostgreSQL migration-chain/RLS tests and Playwright. No S3 setting/credentials changed; owner must enable S3 only in isolated test dashboard before endpoint tests. Author uploads remain disabled. |
| 2026-12-19 | Default-branch test-file cleanup / #107 | Current coordinating session | `chore/remove-unreferenced-transport-test-from-main` / `abe8dda`; exact-head CI #50472993889 passed | Draft cleanup PR deletes only the unreferenced static test file accidentally created on `main`; no runtime or workflow reference was added there. The cleanup PR is green; no merge. |
| 2026-12-19 | Central Project Hub follow-up / #105 | Current coordinating session | `docs/hub-handoff-quarantine-storage` / `d686860`; exact-head CI #50471585083 passed; latest hub CI #50473326110 in progress | Recorded PR #105 exact-head success, PR #106 exact-head CI success and PR #107 cleanup evidence. Documentation-only; no application or production changes. Draft only. |
| 2026-12-19 | Manuscript metadata hardening / #103 | Current coordinating session | `security/author-version-metadata-service-only` / `5dfe970`; RED #50468527889 and #50468991083; exact-head #50469054177 | Forward-ported focused PR #51 changes onto PR #97's protected-test base: empty SECURITY DEFINER/trigger search paths, no browser manuscript_versions INSERT privilege/policy, explicit removal of any legacy INSERT policy, Author A/B negative tests and updated harness/docs. Both RED runs reproduced the pre-existing gaps; latest exact-head CI passed static contracts, ephemeral PostgreSQL migration-chain/RLS tests and Playwright (50 passed). No live Supabase, production, credentials or uploads. Draft only. |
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

## 9. Repository-wide exact-head CI sweep — 19 December 2026

A repository-wide read-only audit queried all 76 currently open Draft PRs and checked GitHub Actions runs against each PR's exact current head SHA. This is CI evidence for the checked commits, not proof of deployment or production readiness.

### Results
- **70/76 open PR heads:** an exact-head `pull_request` workflow run completed successfully.
- **PR #59:** its exact-head run #50300893413 failed the Playwright job: 30 passed and 6 failed. The failures were in the older mobile homepage interaction path (mobile navigation, search/filter, enquiry consent interaction and a mobile homepage expectation). The separate author-enquiry migration job passed.
- **PR #59 cumulative descendant coverage:** PR #60 is 124 commits ahead and 0 behind PR #59's exact head. PR #60 exact-head run #50337023698 passed both jobs, including website tests; PR #61, further down that stack, passed all 3 jobs in run #50342036762. The later tested stack includes PR #59's ancestry, but PR #59's standalone head remains historically red and is not relabelled green.
- **PR #88:** exact-head run #50434380753 passed all 3 jobs, including the later mobile homepage regression suite.
- **PR #43:** no workflow run was found for its exact head. PR #95 is a six-commit descendant (0 commits behind) and its exact-head run #50449761435 passed all 3 jobs, including the public-enquiry code path. This is descendant coverage, not an exact-head PR #43 pass.
- **No exact-head workflow run found for PRs #10, #12, #37 and #39.** Their changed files are planning/specification or agent/documentation files; no application test run is expected from the current workflow configuration.

### Exact-head successful run register
All IDs below were queried by current PR head SHA and returned completed/success:
- PR #1 #49746819099; #11 #49746828915; #13 #49612560550; #14 #49746832750; #15 #49622723962; #16 #49615914532; #17 #49623191505; #18 #49623659937; #19 #49623967681; #20 #49624386496.
- PR #21 #49624997201; #22 #49625458344; #23 #49627397935; #24 #49628429231; #25 #49628859361; #26 #49629374923; #27 #49689735685; #28 #49692238496; #29 #49692331454; #30 #49692374595; #31 #50273243819; #32 #49693802428; #33 #49756235220.
- PR #38 #49746847021; #40 #49759664462; #41 #49757982030; #42 #49758077251; #44 #49758133174; #45 #49746893350; #46 #49746898247; #47 #49746904180; #48 #49747344762; #49 #49746812373; #51 #49804352605; #55 #50299306728; #56 #50285008469; #58 #50299573891; #60 #50337023698; #61 #50342036762.
- PR #70 #50342916901; #71 #50454236853; #72 #50346088634; #73 #50347262254; #75 #50347397702; #76 #50348601638; #77 #50349163214; #78 #50454474395; #79 #50455063406; #80 #50352883626; #81 #50353946633; #82 #50373633028; #83 #50373661203; #84 #50373667983; #85 #50373678924; #86 #50373690574; #87 #50441368142.
- PR #88 #50434380753; #89 #50374896728; #90 #50378607055; #91 #50426927415; #92 #50451565214; #93 #50446135365; #94 #50448540213; #95 #50449761435; #96 #50459421533; #97 #50459226702; #98 #50459696771; #99 #50461736777; #100 #50460277813; #101 #50461491986.

### Scope and safety
- The sweep only read PR metadata and workflow evidence. No branch contents, production data, secrets, Supabase settings, DNS, deployment settings or author records were changed.
- All PRs remain Draft. No merge, live workflow dispatch, hosted Supabase validation or production deployment was performed.
- A green exact-head CI result does not resolve branch divergence, missing owner approvals, manual accessibility/visual review, provider setup or production-readiness gates.
- **Next:** keep PR #59's standalone red result visible; treat PR #60/#61 as tested cumulative descendants. Reconcile branch stacks and complete the remaining independent/manual security and responsive/accessibility checks before any integration or release.


## 29. ORVANIA Agent Office governance foundation — 19 Dec 2026
- Agent Office is being integrated with the existing Command Center (#93) and orchestration/resource coordination layer (#94), reusing the canonical Agent/Skill Registry rather than creating duplicate registries.
- Draft PR [#108](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/108), branch `feat/orvania-agent-office-governance-foundation`, is stacked on PR #94. Latest recorded head: `04cc0bc37b05ac194af3a857f0a53c8baacef461`. GitHub reports open, Draft and mergeable. Preserve dependency order; do not merge independently of #94/#93.
- Canonical registry v2 assigns all 32 registered profiles stable Agent keys, designations and one of eight departments. Schema migration `20261219000100_agent_office_governance.sql` creates the eight departments and governance tables; separate seed migration `20261219000200_agent_office_registry_seed.sql` adds all 32 directory rows and 83 skill mappings. Every seeded row defaults to L0, Idle, Unverified and Not Connected. Department Lead is descriptive only and grants no permission.
- Database enforcement includes non-delegable Owner authority, department-scoped L0–L5 memberships/RLS, verification evidence prerequisites, immutable task/grant identity, append-only audit/execution reads, task/skill/grant/agent-registration audit triggers, Owner-only membership/approval/suspension RPCs, and automatic tool-grant revocation on suspension/disable/failure. New grants, tasks and approvals are blocked for terminal Agent states; only Owner may reactivate.
- L3 can request approval but cannot execute external actions. L4 manages department tasks. L5 manages ordinary agent status, skills and tool-grant records within its department but cannot grant memberships, verify, approve Owner actions or reactivate terminal Agents.
- JWT-verified Edge Function `supabase/functions/agent-office/index.ts` uses the caller's verified JWT and public anon/publishable key; RLS remains authoritative. It requires an exact `ORVANIA_ALLOWED_ORIGINS` allowlist and bounded JSON. It supports directory reads, tasks, approval, membership, status, grant and skill operations. There is no external tool execution action. `supabase/config.toml` sets `verify_jwt = true`.
- Dedicated Owner UI `agent-office.html` is linked from Command Center and Admin Portal. It supports directory filters, departments, status controls, task creation, approval decisions, skill assignment/removal, tool-grant creation/revocation, membership management, execution history and audit history. `agent-office-config.js` defaults disabled; disabled mode makes no auth/API requests. When enabled, Owner membership is checked before directory data is loaded.
- Added SQL RLS tests, registry/seed consistency checks, Edge Function security contract, Deno type-check and synthetic Playwright tests. Full workflow exact-head [#50478471916](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50478471916) passed on prior head `db528b81031940ee14c64f2450ec53d76a8bba3a`, including ephemeral PostgreSQL/RLS, ClamAV integration and Playwright. Latest head `04cc0bc...` exact-head workflow [#50478692130](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50478692130) is queued with expanded UI tests.
- TDD history includes an initial intentional RED [#50476138322](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50476138322) before schema creation and follow-up fixes for SQL delimiters, function signatures, migration seeds and synthetic test fixtures. A stale Hindi homepage metadata test expectation was aligned to the existing homepage description; no homepage runtime copy changed.
- **Not implemented yet:** connected agent runtimes, trusted server-side tool execution gateway, cryptographic challenge/response verification, worker event ingestion, live performance/error telemetry and alerts, L2 draft service, explicit department-manager-agent assignment. Tool-grant rows remain governance records until a trusted gateway checks status, exact resource scope, expiry/revocation, task and approval on every external call. Approved requests do not execute actions.
- No Owner row has been bootstrapped. Neither migration nor Edge Function has been deployed to either Supabase project. UI feature flag remains disabled. No production data/settings, secrets, author data, external tools, DNS, payments, merge or deployment changed.

| 2026-12-19 | Agent Office governance/API/UI foundation / #108 | Agent Office implementation | `feat/orvania-agent-office-governance-foundation` / `04cc0bc` | Draft PR #108 stacked on #94; prior exact-head full CI passed; latest exact-head expanded UI tests queued. Next: verify latest CI, then implement runtime gateway and performance/incident telemetry as separately reviewed slices. |

## 30. ORVANIA Agent Runtime identity and event ingestion — 19 Dec 2026
- Draft PR [#109](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/109), branch `feat/orvania-agent-runtime-attestation-ingestion`, is stacked on Draft PR #108. Current recorded head: `b103543b2dd57ea33482f4a7238208312891a36d`. Base: `feat/orvania-agent-office-governance-foundation`. Keep dependency order #93 → #94 → #108 → #109; do not merge or deploy any part independently.
- Additive migration `20261219000300_agent_runtime_attestation.sql` adds private runtime credential records and append-only runtime event history. Only Owner can issue/revoke a random 256-bit credential; plaintext is returned once, only SHA-256 hash persists, expiry is 1 hour–30 days, one active token per Agent, expired tokens are retired on replacement.
- Dedicated `supabase/functions/agent-runtime/index.ts` accepts machine-to-machine POST events only, 4 KiB bounded JSON, strict token/event validation, no browser Origin/CORS and a server-only service-role key. Supabase JWT verification is disabled for this function only because the endpoint verifies its own custom bearer credential; the Edge Function hashes the token and calls a service-role-only RPC. Agent Office remains JWT-verified.
- Supported events: heartbeat, task_started, task_succeeded and task_failed. Heartbeat updates liveness but does not verify an Agent. Task execution events require Owner-verified runtime identity, exact task assignment, valid task state and an Owner-approved task-bound approval request when approval_required is true. Event IDs are idempotent per Agent. Task start creates execution and sets Agent busy; completion/failure closes execution and returns Agent idle.
- Runtime can update liveness and busy/idle state only; it cannot self-verify, alter identity/permissions/evidence or reactivate terminal Agents. Suspension/disable/failure revokes tool grants and runtime credentials. Agent/credential lock ordering is consistent to avoid suspension/heartbeat deadlocks.
- Owner UI now issues, reveals/copies once, lists safe metadata and revokes credentials. No credential has been issued. No worker is connected. No external tool execution is included; tool grants remain metadata pending a separate execution gateway.
- Tests are synthetic/ephemeral only. Exact-head run [#50480458360](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50480458360) on prior head `04817df941e36b70a1e6e7615f28bab35823769f`: Agent Runtime PostgreSQL security job, Deno type-check and static contract passed; Playwright was still running at last check. Latest docs/lock-order head `b103543b2dd57ea33482f4a7238208312891a36d` exact-head workflow [#50480612227](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50480612227) was queued at last check. Earlier red runs are not counted as validation.
- Remaining Agent Office gaps: automatic stale-heartbeat detection, rate limiting, challenge/response rotation, alert delivery, multi-runtime scheduling, explicit department-manager assignment, L2 draft service and a separate tool execution gateway with exact resource-scope/expiry/revocation/task/approval checks. A last heartbeat is historical evidence, not proof the worker is currently online.
- No migrations/functions deployed to either Supabase project, no service-role key or runtime credential configured, no production data/secrets/DNS/author records/payments/distribution changed. Feature flag remains disabled. PRs remain Draft; no merge/deployment.

| 2026-12-19 | Agent Runtime identity and event ingestion / #109 | Agent Office runtime workstream | `feat/orvania-agent-runtime-attestation-ingestion` / `b103543` | Draft PR #109 stacked on #108. Prior exact-head full workflow #50480458360 passed all 3 jobs; latest exact-head #50480612227 passed all three jobs, including Playwright. Next: verify latest CI, then build authorization-only tool-call preflight and heartbeat staleness/incident controls; no external tool execution until separately reviewed. |

## 31. Exact-scope Agent Tool Authorization preflight — 19 Dec 2026
- Draft PR [#110](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/110), branch `feat/orvania-tool-authorization-preflight`, stacks on PR #109. Exact-head run [#50481130910](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481130910) on `609261174ca1c7235cf2c9fea6cb56b2b05cfdf6` passed all 3 jobs.
- Service-role-only `agent_office_authorize_tool_call` denies by default and requires valid runtime credential, verified/healthy/busy Agent, assigned running task, exact tool/resource grant at L3+, and Owner approval matching task, action, resource type/id and SHA-256 payload digest. Every decision is audited.
- `agent-tool-authorize` Edge Function is custom-runtime-token authenticated, no browser Origin/CORS, bounded JSON, and server-side service key only. It returns an authorization decision and **does not execute tools**.
- Preflight is not a durable execution permit: future tool gateway must revalidate immediately before each external action and prevent bypass.

## 32. Runtime freshness and rate limits — 19 Dec 2026
- Draft PR [#111](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/111), branch `feat/orvania-runtime-health-and-rate-limits`, stacks on PR #110. Exact-head run [#50481702870](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50481702870) on `ca84bab89969988f4e8d84c024d2ddba82c51f98` passed all 3 jobs.
- RLS-invoker view `agent_office_runtime_health` derives stale after 2 minutes without heartbeat; Owner dashboard shows state and heartbeat age. Runtime ingestion enforces 120 heartbeats/minute and 30 task events/minute per Agent, returns HTTP 429 on rate limit.
- No scheduled alerts, worker suspension, cron or background scheduler is implemented.

## 33. Department Manager assignments — 19 Dec 2026
- Draft PR [#112](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/112), branch `feat/orvania-department-manager-assignment`, stacks on PR #111. Exact-head run [#50482016325](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482016325) on `09591696d4f2b283e2b5df0fc0ca88e8d11b03b5` passed all 3 jobs.
- Adds one same-department manager profile per department, composite FK and Owner-only assign/clear RPC, audit history and UI. Manager assignment is organizational metadata only; it does not grant L5, membership, verification or runtime access.

## 34. L2 Agent Draft Service — 19 Dec 2026
- Draft PR [#113](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/113), branch `feat/orvania-agent-draft-review-service`, stacks on PR #112. Current head `7660bc0384ca9abb6396c9d37aa38f7924e327de`. Exact-head workflow [#50482748699](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50482748699) on `7660bc0384ca9abb6396c9d37aa38f7924e327de` passed all 3 jobs: PostgreSQL migration/RLS/runtime/draft security, all Edge Function Deno checks and static contracts, Playwright and disposable ClamAV.
- Owner-only Agent permission level assignment (L0–L5) enables L2+. Runtime service-only `agent-drafts` endpoint creates/updates private drafts tied to a verified, healthy, busy Agent and assigned running task. Drafts have allowlisted type, title/body limits and SHA-256 body digest; browser roles are read-only under RLS.
- Owner can approve/reject drafts. Approval is internal review only and never publishes, distributes or executes an external action. No real worker or draft content is connected.

## 35. Agent Office dependency and readiness status — 19 Dec 2026
- Draft dependency chain: PR #93 → #94 → #108 → #109 → #110 → #111 → #112 → #113. Do not merge out of order. All remain Draft; no merge or deployment.
- Implemented foundation: canonical 32-Agent/83-skill registry; eight departments; department-scoped L0–L5 RBAC; non-delegable Owner; Agent status/skill/tool-grant controls; Owner approvals and audit; runtime credentials, heartbeat/task event ingestion, tool authorization preflight, stale health/rate limits, Department Manager assignment and L2 draft/review.
- Still not a connected autonomous workforce: no worker/runtime is connected, no credential issued, no Owner bootstrap, no external tool execution gateway, no alert delivery, no performance/error telemetry ingestion, no multi-runtime scheduling and no production deployment. Challenge/response HMAC and one-use nonce replay protection are implemented in Draft PR #114; exact-head Playwright validation is pending. Tool grants remain governance records; preflight is advisory until a trusted gateway revalidates and executes atomically.
- No production Supabase project/schema/data/settings, secrets, author/customer records, DNS, payments, distribution or external tool calls changed. All tests use ephemeral PostgreSQL and synthetic identities. Feature flag remains disabled.

| 2026-12-19 | Agent Tool Authorization preflight / #110 | Agent Office security | `feat/orvania-tool-authorization-preflight` / `6092611` | Exact-head all 3 CI jobs passed. |
| 2026-12-19 | Runtime health and rate limits / #111 | Agent Office runtime | `feat/orvania-runtime-health-and-rate-limits` / `ca84bab` | Exact-head all 3 CI jobs passed. |
| 2026-12-19 | Department Manager assignment / #112 | Agent Office governance | `feat/orvania-department-manager-assignment` / `0959169` | Exact-head all 3 CI jobs passed. |
| 2026-12-19 | L2 Agent Draft Service / #113 | Agent Office workflow | `feat/orvania-agent-draft-review-service` / `7660bc0` | Exact-head all 3 CI jobs passed, including PostgreSQL/RLS/draft security, Deno/static contracts, Playwright and ClamAV (#50482748699). |

## 36. Signed runtime challenge/response and anti-replay — 19 Dec 2026
- Draft PR [#114](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/114), branch `feat/orvania-runtime-challenge-response`, stacks on PR #113. Current head `df6fa784e8d82a35db495ec68e4f516b845308d8`.
- Shared HMAC-SHA256 proof binds timestamp, UUID nonce, HTTP method, exact path and SHA-256 of raw request body. All three machine endpoints (Agent Runtime, Tool Authorization, Agent Drafts) require `X-ORVANIA-Timestamp`, `X-ORVANIA-Nonce`, `X-ORVANIA-Signature` plus the Owner-issued bearer token. Timestamp skew ±60 seconds, one-use nonce expires after two minutes; replay returns HTTP 409.
- Nonce table has RLS and no direct browser/service-role table grants; service-role-only RPC checks credential status/revocation and consumes nonce. HMAC uses the bearer token as key; it prevents captured-request replay but does not protect a compromised bearer token.
- Exact-head run [#50483564859](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50483564859): all three jobs passed, including Deno type-checks, HMAC unit tests, static security contracts, full ephemeral PostgreSQL migration/nonce/RLS tests, ClamAV and Playwright. Earlier failures identified and fixed Web Crypto ArrayBuffer typing, a stale tokenHash reference and static contract expectations.
- No worker/credential configured and no external tool action. Worker signing implementation and synchronized clocks are required before any real runtime connects.


## 37. Runtime incident grouping and Owner triage — 19 Dec 2026
- Draft PR [#115](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/115), branch `feat/orvania-agent-runtime-incidents`, stacks on #114. Current head `a03e999ae38de708ad9d8a976e1df01432ea27d9`; documentation-only exact-head workflow [#50484868877](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484868877) passed all three jobs. Previous implementation exact-head [#50484570985](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484570985) passed all three jobs.
- Additive migration `20261219000900_runtime_incidents.sql` creates RLS-protected incident and append-only incident-event tables. Trusted `task_failed` events emitted through the service-only runtime ingestion RPC create/group incidents by Agent and error code, increment occurrence counts and append source-linked timeline events. Security-related error codes are critical; ordinary task failures are high.
- Owner-only `agent_office_update_incident` supports acknowledge/resolve, appends timeline and audit records, and prevents non-Owner changes. Resolved incidents are terminal; a subsequent failure creates a new incident.
- Agent Office GET returns RLS-scoped incident/event history; the Owner UI includes in-app incident triage. No email/SMS/webhook or third-party alert is sent.
- Exact-head #50484570985 passed ephemeral PostgreSQL/RLS/incident tests using the actual service-only runtime ingestion RPC, Deno/static contracts, Playwright Owner triage and disposable ClamAV. Test-first RED and follow-up failures were corrected and retained in commit history.
- **Still not implemented:** scheduled heartbeat alert delivery, live resource-metric ingestion, multi-runtime scheduling, and external tool execution gateway. This incident queue does not execute actions or notify external channels.
- No migration/function deployed to either Supabase project; no Owner bootstrap, runtime worker/credential, production data/settings, secrets, DNS, payments, distribution or external tool calls changed. Agent Office feature flag remains disabled.

| 2026-12-19 | Runtime incident telemetry and Owner triage / #115 | Agent Office reliability | `feat/orvania-agent-runtime-incidents` / `a03e999` | Implementation exact-head #50484570985 passed all three jobs; latest docs-only head #50484868877 passed all three jobs. |


## 38. Owner-triggered stale runtime incident scan — 19 Dec 2026
- Draft PR [#116](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/116), branch `feat/orvania-stale-runtime-incident-scan`, stacks on #115. Current head `890bd5f1a97fdbdd1df1fd4ed64a181f66e86663`; documentation-only exact-head workflow [#50485318159](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50485318159) is running.
- Additive migration `20261219001000_stale_runtime_incident_scan.sql` adds Owner-only authenticated RPC `agent_office_scan_stale_runtime_incidents`. It scans the existing RLS-invoker runtime-health view for verified Agents with stale heartbeat and a bounded 120–3,600-second threshold.
- New stale heartbeat incidents are high severity and append a timeline/audit event. Repeated manual scans update last-seen/summary but do not increase failure occurrence count or spam timeline. Only Owner can invoke the scan; non-Owner attempts are denied.
- Owner UI includes **Scan stale runtimes**. This is a manual scan only: no cron, background scheduler, automatic suspension or external notification is configured. Incident resolution remains an explicit Owner decision.
- Implementation exact-head [#50485183742](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50485183742) passed all three jobs: PostgreSQL/RLS stale-scan tests, Deno/static contracts and Playwright, and disposable ClamAV. Test-first RED #50485047290 failed before the RPC/UI implementation.
- No migration/function deployed, no runtime worker/credential issued, no production data/settings/secrets, DNS, payments, distribution or external tool calls changed. Agent Office remains disabled by default.

| 2026-12-19 | Owner-triggered stale runtime scan / #116 | Agent Office reliability | `feat/orvania-stale-runtime-incident-scan` / `890bd5f` | Implementation exact-head #50485183742 passed all three jobs; latest docs-only head #50485318159 passed all three jobs. |


## 39. Seven-day Agent performance summary — 19 Dec 2026
- Draft PR [#117](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/117), branch `feat/orvania-agent-performance-summary`, stacks on #116. Current head `2282a82f41195e9017009c32c89e6298daf3970f`; exact-head workflow [#50486330004](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50486330004) passed all three jobs.
- Additive migration `20261219001100_agent_performance_summary.sql` creates read-only security-invoker view `agent_office_performance_summary`, deriving last-seven-day execution count, succeeded/failed counts, success percentage, average duration and last execution time from existing execution records.
- View explicitly requires L1 department Analyze access via `agent_office_has_access(department_id,1)`, in addition to underlying table RLS. Owner and L1+ department members see only their own scope; L0 directory readers do not see performance data.
- Agent Office GET returns the view and Owner UI displays performance cards. Values are derived from recorded executions; no agent-supplied or fabricated metric values.
- Exact-head tests create a synthetic runtime, two successful tasks and one failed task through the service-only ingestion RPC, verify 3/2/1 counts and 66.7% success, check duration, and verify a dedicated Finance identity cannot read Technology performance. Deno/static contracts, Playwright and disposable ClamAV also passed.
- **Still not implemented:** live CPU/memory/token/cost metrics, background scheduling, scheduled alert delivery, multi-runtime scheduling, trusted tool execution gateway, real worker connection and Owner bootstrap. The current summary only reflects persisted execution history.
- No migration/function deployed to either Supabase project; no real runtime credentials/workers, production data/settings, secrets, DNS, payments, distribution or external tool calls changed. Agent Office remains disabled.

| 2026-12-19 | Seven-day Agent performance summary / #117 | Agent Office observability | `feat/orvania-agent-performance-summary` / `2282a82` | Exact-head #50486330004 passed all 3 jobs: PostgreSQL/RLS calculations, Deno/static contracts/Playwright and disposable ClamAV. |

| 2026-12-19 | Runtime HMAC challenge/response and nonce replay protection / #114 | Agent Office runtime security | `feat/orvania-runtime-challenge-response` / `df6fa78` | All three exact-head CI jobs passed: Deno/HMAC, static contracts, SQL/RLS, Playwright and ClamAV (#50483564859). |
