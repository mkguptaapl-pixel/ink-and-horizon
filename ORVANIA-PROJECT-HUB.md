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
| 2026-12-19 | Audio studio integration follow-up / #96 | Current coordinating session | `fix/orvania-audio-studio-regressions-on-author-stack` / `3179371` | Based on #87 exact head `0341dde`; added two regression tests first (`7088821`), implemented cue cleanup/checklist reset (`2e05044`), and updated this hub. Latest exact-head run #50458337393 passed all 3 jobs (Playwright, ephemeral PostgreSQL security checks, disposable ClamAV). Test-only run #50458218709 failed before implementation; implementation run #50458236606 and latest-head run passed. Files: `audio-production-studio.html`, `tests/audio-production-studio.spec.js`, `ORVANIA-PROJECT-HUB.md`; dashboard SDK gate preserved. Draft only; no production impact. |
| 2026-12-19 | Author identity / manuscript security integration audit / #31 and #51 | Current coordinating session | `phase-2/disposable-supabase-live-integration-harness` / `a5c890f`; `security/harden-phase2-definer-search-path` / `7742488` | Reviewed PRs #10–#31, author mapping migration, storage/quarantine/cross-row SQL and hosted live workflow. #11 has unique `auth_user_id` and `author_id`; #51 hardens `is_orvania_account_manager()` with empty search_path (exact-head CI #49804352605 passed). PR #31 exact-head CI #50273243819 passed but its live workflow read repository-level secrets and lacked a protected Environment; it tests only two authors/anon. #31/#51 diverged 129 ahead / 23 behind. Posted blocking review on #31 and reconciliation note on #51. Follow-up PR #97 adds environment binding, environment-scoped secrets, static regression tests and runbook guidance; test-first RED run #50459136563 failed at the expected workflow-contract test, latest exact-head CI pending. No live run, secrets, database or production changes. |
| 2026-12-19 | Disposable Supabase workflow protection / #97 | Current coordinating session | `security/protect-disposable-supabase-workflow` / `4ec1282` | Follow-up stacked on PR #31. Test-first static contract RED run #50459136563 failed at the expected safety-gate step. Workflow now binds `orvania-disposable-supabase`, uses only seven `ORVANIA_TEST_*` environment secrets and reads the object fixture path from the Environment; runbook documents reviewer/main-only restrictions. Exact-head run #50459226702 passed: safety-gate contract, migration fixture, cross-row SQL, full migration-chain/RLS tests and website Playwright. No Environment settings/secrets, hosted live workflow, Supabase project or production config changed. Draft only; reviewer and branch restrictions still require manual GitHub Settings verification. |

## 8. Required hand-off update format

When finishing a task, append or update a concise row and include:
- PR and branch; exact head commit SHA.
- What changed (file paths).
- Tests and exact run ID/URL; passed/failed/pending.
- Security/data/production impact.
- Known conflicts or blockers.
- Recommended next task.

**Never write “complete” when only a plan, UI prototype, queued CI run or unverified hosted workflow exists.**
