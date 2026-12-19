# ORVANIA PUBLISHING — Central Project Hub

**Product:** ORVANIA PUBLISHING — Where Every Story Begins  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Default branch:** `main`  
**Hub status:** Coordination source proposed in Draft PR; not yet merged into `main`.  
**Last verified:** 19 December 2026  
**Owner:** Project Owner (Mayank K. Gupta)

> This hub is the concise coordination index. It records verified repository state and points to the detailed specifications. A status here never overrides the exact source branch, commit, CI evidence, independent review or explicit release approval.

## 1. Operating principles

1. Preserve the existing live website, authentication, catalogue, Supabase records and RLS.
2. Work on isolated branches and reviewable pull requests. No direct feature commits to `main`.
3. Routine safe coding, tests and documentation may proceed autonomously. Do not ask the owner about minor implementation choices.
4. Never merge a PR, deploy to production, or change production database/schema/data, DNS, secrets, storage, accounts, billing or hosting settings without explicit owner approval.
5. Production approval must identify the exact immutable commit SHA and deployment scope.
6. Treat author identities, enquiries, manuscripts, contracts, payment and royalty data as confidential. Use synthetic data for tests.
7. No paid API, subscription, hosting upgrade or external purchase without explicit approval.
8. A green CI run proves only the tested scope at that exact SHA. It does not prove staging, production readiness, security certification or business readiness.
9. Missing evidence is **NOT VERIFIED**, never PASS.
10. Public website, author authentication, private manuscript handling, Agent Office execution, payments/royalties and infrastructure changes are separate release-risk lanes.

## 2. Release lifecycle and decision states

`Development → QA / Testing → Risk Assessment → Isolated Staging → Release Candidate → Project Owner Approval → Production → Smoke Tests / Monitoring / Rollback`

Use only these release decisions:

- **NOT READY** — required evidence or acceptance criteria are incomplete.
- **HOLD** — a blocker, failed check, unresolved risk or missing approval prevents progression.
- **READY FOR OWNER APPROVAL** — all required evidence for the stated scope is present; this is not permission to deploy.

Risk tiers:

| Tier | Scope | Minimum control |
|---|---|---|
| R0 | Documentation or isolated low-impact static changes | Review, exact-head CI, rollback/revert note |
| R1 | Public UI, navigation, accessibility, SEO and non-sensitive client behavior | Desktop/mobile checks, accessibility review, exact-head CI, visual review |
| R2 | Admin, authentication, enquiry handling, server functions and non-production data flows | Independent security review, synthetic end-to-end tests, authorization/RLS checks, isolated staging |
| R3 | Private manuscripts, production personal data, payments, royalties, production migrations, secrets, DNS, hosting/account controls | Explicit owner approval, security and operational review, backup/restore and rollback evidence, exact-SHA release record |

## 3. Canonical documents

Read `AGENTS.md` and `.github/copilot-instructions.md` before repository changes. Then consult the relevant product and security specifications.

| Document | Purpose |
|---|---|
| `AGENTS.md` | Mandatory engineering, privacy, testing, cost and delivery rules |
| `.github/copilot-instructions.md` | Repository-specific coding instructions |
| `docs/ORVANIA-MASTER-DEVELOPMENT-ROADMAP.md` | Product modules, phased delivery and release principles |
| `docs/ORVANIA-AGENT-TEAM.md` | Specialist roles, hand-offs and integration boundaries |
| `docs/ORVANIA-MASTER-PROMPT-IMPLEMENTATION-MAP.md` | Master Prompt traceability and capability status; currently present on PR #55 branch, not verified on main |
| `docs/ORVANIA-RELEASE-MANAGER-RUNBOOK.md` | Release manager procedure; present on PR #119 branch, not merged |
| `docs/PRODUCTION-RELEASE-RISK-GATES.md` | Release risk gates; present on PR #118 branch, not merged |
| `docs/ORVANIA-RELEASE-INVENTORY-2026-12-19.md` | Public-site PR inventory snapshot; present on PR #119 branch, not merged |

The root-level `ORVANIA-PROJECT-HUB.md` did not exist on the inspected `main` or PR #55 foundation branch at the time this hub branch was created. This file is intended to become the single coordination index after review and merge.

## 4. Verified open PR register

Snapshot captured 19 December 2026. All listed PRs were open and Draft when checked unless noted otherwise.

| PR | Workstream | Base → head branch | Exact head SHA | Exact-head CI | Current interpretation |
|---|---|---|---|---|---|
| #55 | Public foundation, enquiry endpoint/admin inbox and migration | `main` → `chore/orvania-brand-cleanup` | `3342a862df7580a3d315037c651f9d014b410f4f` | Run 50299306728: success | Foundation candidate, but not static-only; includes backend and migration scope |
| #56 | Public website polish | `chore/orvania-brand-cleanup` → `feat/orvania-professional-website-v2` | `3c74335e805de63d6d49c7dbe2800068904fdfbc` | Run 50285008469: success | Dependent/overlapping website changes; inspect base SHA and full diff before integration |
| #58 | Branded 404, robots and sitemap | `chore/orvania-brand-cleanup` → `feat/orvania-safe-seo-error-pages` | `fdd388ed6a1ed2127833b3b7867508302609f841` | Run 50299573891: success | Small public-site candidate; still depends on foundation branch |
| #59 | Homepage refresh, package paths, inactive account preview | `chore/orvania-brand-cleanup` → `feat/orvania-homepage-visual-refresh` | `96a6a833c834b25233b4a164310ff0f316cf896e` | Run 50492661742: in progress at last check | Do not clear until full Playwright workflow completes |
| #60 | Author access and packages | `feat/orvania-homepage-visual-refresh` → `feat/orvania-author-journey-packages` | `0f6ef1f83aec3185bc6a08f4c596c8714fa50e23` | Run 50337023698: success | Higher-risk author/auth and Supabase scope; separate from public static release |
| #88 | Mobile homepage interactions/help | `feat/orvania-author-project-contract-workflow` → `fix/orvania-mobile-homepage-interactions` | `ab825077eb3cc7bb8ea08900434f50347fd12f7c` | Run 50434380753: success | Broad author-workflow base; do not assume static-only |
| #90 | SEO, AI discovery and contrast | `feat/orvania-author-project-contract-workflow` → `feat/orvania-seo-ai-discovery` | `e23f070dbb5bb5502e23398820da79fee3615885` | Run 50378607055: success | Review overlap and base ancestry |
| #91 | Tablet navigation | `feat/orvania-seo-ai-discovery` → `fix/orvania-tablet-navigation-overflow` | `63a2573b796b6dfd45d7b436b4de1df891c54d26` | Run 50426927415: success | Stacked on #90 |
| #101 | Isolated static preview preparation | `feat/orvania-author-project-contract-workflow` → `preview/orvania-cloudflare-pages` | `2ee009160db49baa49b725f5810c754e365ec637` | Run 50461491986: success | Preparation only; not evidence of an actual hosted staging deployment |
| #102 | Responsive multi-viewport matrix | `fix/orvania-tablet-navigation-overflow` → `test/responsive-multi-viewport-matrix` | `28ea80b9b15e0594c37f77584d872e9b04b7d691` | Run 50466542560: success | Stacked on #91 |
| #118 | Production release risk gates | `main` → `docs/production-release-risk-gates` | `919f233ce5cf5fbedf06a0a6b0f4217cacb69a90` | Exact-head CI not rechecked in this snapshot | Documentation-only Draft PR |
| #119 | Release Manager agent and runbook | `main` → `docs/orvania-release-manager-agent` | `93c9c1143f7ec8ef84f82b2a35980d1538b55852` | Run 50492948120: success | Documentation-only Draft PR; proposed agent is read-only and not active on main |

PR #59 run 50492661742 has a successful disposable PostgreSQL migration/security job and successful Deno type-check/browser setup steps. Its Playwright website test job was still running at the last check; no full-workflow pass is claimed.

PR #119 exact-head workflow run 50492948120 completed successfully, including the website test job and report upload. This is CI evidence for the docs branch's tested repository state, not a production release approval.

## 5. Dependency and integration rules

- PR #55 is a parent foundation targeting `main`; it contains 24 files, including public pages, admin UI, Supabase Edge Function, migration, SQL security/runtime tests and workflow changes. It is not a static-only public website change.
- PR #56, #58 and #59 touch overlapping public-site files and are not safe to merge as unrelated siblings without a reviewed integration plan.
- PR #59 changes `index.html`, `publishing-services.html`, `playwright.config.js` and `tests/public-site.spec.js`, and adds `author-account.html` plus a competitor benchmark. Its author account page is explicitly a disabled preview, not working authentication.
- PR #60 is based on an earlier #59 branch SHA, not the latest #59 head recorded above. Reconcile ancestry and shared files before any integration.
- PR #88 and PR #90 originate from the broader author project/contract workflow. PR #91 is stacked on #90; PR #102 is stacked on #91. Do not treat their green tests as proof they are independent of author/backend scope.
- PR #101 is a preview-preparation branch. A successful preparation CI run does not prove an isolated hosted environment exists or has been validated.
- Never merge sibling or stacked PRs blindly. Compare merge bases and exact file diffs, resolve overlapping files, and run the complete test matrix on the proposed integrated SHA.

## 6. Public-site integration lane

Goal: prepare a reviewable public website release candidate without importing private or higher-risk runtime scope.

Allowed candidate scope (only after source inspection and tests):
- Public static pages and assets.
- Public navigation, responsive layout, accessible interactions and content.
- Publishing service/package information with no invented prices or guaranteed outcomes.
- Public 404, robots and sitemap files.
- Static SEO metadata and public discovery improvements.

Keep out of this lane:
- Admin login/inbox and admin data mutations.
- Author authentication, account creation, password recovery and private dashboards.
- Supabase migrations, RLS/policy changes and production data.
- Manuscript upload, storage, processing and AI provider credentials.
- Agent Office runtime or tools with write/execute authority.
- Payments, orders, contracts, sales and royalty ledgers.
- DNS, production secrets, hosting/account settings and deployment changes.

The public enquiry form is not automatically considered static: it invokes a server function and writes personal data. It must be assessed as a separate R2 service with its own security, privacy and operational evidence.

## 7. Next work queue

1. Poll PR #59 run 50492661742 until terminal. If it fails, inspect Playwright output and report artifact before editing; do not mask failures by increasing timeouts.
2. Keep PR #119 and #118 Draft pending review; no merge is authorized by a passing CI run.
3. Build a dedicated public-static integration branch from the current `main` SHA only after mapping the exact static file changes and shared-file conflicts. Do not cherry-pick the entire #55 foundation.
4. Add or preserve focused tests for desktop/mobile navigation, language toggle, search/filter, enquiry form boundaries, 404, robots, sitemap, keyboard access and reduced motion as applicable.
5. Verify an isolated staging host and environment before calling anything staging-tested. No production DNS or hosting changes.
6. Conduct independent security/privacy review for the public enquiry endpoint and admin inbox before any release involving them.
7. Update this hub whenever PR heads, CI states, dependencies, decisions or release evidence materially change.

## 8. Owner approval record

No production approval is recorded in this hub.

A production release record must include:
- Approved release scope and risk tier.
- Exact immutable commit SHA.
- Exact PR(s) and review evidence.
- Exact-head CI and staging evidence.
- Independent security/privacy review where applicable.
- Backup/restore and rollback plan.
- Explicit Project Owner approval and timestamp.
- Deployment operator, production target, smoke-test results and monitoring window.

**Current release decision: NOT READY.** This is a coordination snapshot, not a request to merge or deploy.


## 9. CI and public-static lane refresh — 19 December 2026, 13:31 UTC

This addendum supersedes earlier in-progress labels above where the same PR/SHA is listed.

| PR | Exact SHA / run | Latest verified result | Interpretation |
|---|---|---|---|
| #121 Central Project Hub | `491993d775ae3d854f577fc92d80cb98e9b49956` / run `50493155149` | Completed success; website test and report upload passed | Documentation-only Draft PR; no merge or release authorization |
| #59 Homepage refresh | `96a6a833c834b25233b4a164310ff0f316cf896e` / run `50492661742` | Failed: 30 passed, 6 failed; Playwright job ran about 6.6 minutes | Six failures were 30-second timeouts affecting mobile navigation, search/filter, enquiry submission and consent, and homepage expectations. This does not prove all are product defects; inspect traces/report before changing code. Keep HOLD. |
| #122 Public static foundation | `5c036e59187d432ba16fb2d5ec85a4081480457e` / run `50493352800` | In progress at refresh time | Test-first change adds branded 404/search-discovery regression coverage and static 404/robots/sitemap files on a branch directly from main. Await exact-head completion. |

PR #122 is deliberately limited to four files: `404.html`, `robots.txt`, `sitemap.xml`, and `tests/public-site.spec.js`. It does not import PR #55's Supabase function/migration/admin inbox or PR #59's homepage/account preview. The first test-only commit `2220cfd436c7403ef5713dc89011afb6bdb43b75` was superseded by the implementation commit and its workflow was cancelled by GitHub concurrency; it is not a test result for the final implementation.

**Updated release decision: NOT READY.** PR #59 has failed exact-head CI, PR #122's exact-head CI is pending, and no isolated hosted staging evidence or owner release approval is recorded.


## 10. Public-static test correction and final-head evidence — 19 December 2026, 13:33 UTC

PR #122's initial exact-head run `50493352800` failed because Playwright was pointed at the existing hosted GitHub Pages URL, where the new branch's un-deployed `404.html` could not exist. The browser received HTTP 404 before it could inspect the page. This was a test-environment mismatch, not evidence that the 404 HTML itself was malformed.

The branch was corrected by:
- adding `scripts/serve-static.mjs`, a read-only local HTTP server restricted to GET/HEAD, with path traversal protection and explicit MIME types;
- configuring Playwright to use that loopback server by default, while preserving an explicitly supplied `BASE_URL` for intentional remote testing;
- adding XML MIME handling for `sitemap.xml`.

Final PR #122 head `83ae281f7628d9e5543080be2b3ea0bb8ff09f13` passed workflow run `50493506914`: Playwright website tests completed successfully and the report upload completed. PR #122 remains Draft and unmerged.

PR #121's updated hub head `13ae7effaa56940dedf4cef79829b8b3aa5e0d5a` passed workflow run `50493425196`.

PR #59 remains HOLD: exact-head run `50492661742` failed with 30 passed and 6 timed-out tests (30-second timeout), primarily in mobile-project interactions. No fix is claimed; inspect the report/traces and diagnose before modifying it.

**Current release decision remains NOT READY.** PR #122 is a narrowly scoped static/test-infrastructure candidate with green exact-head CI, but it has not been independently reviewed or tested on an isolated hosted staging target. Do not merge or deploy automatically.


## 11. PR #59 failure-artifact inspection — 19 December 2026, 13:34 UTC

The failed Playwright artifact for run `50492661742` was downloaded and inspected. The exact-head result remains **30 passed / 6 failed**. The migration-security job passed; the website test job failed.

Additional evidence from the report:
- The mobile-project screenshot for the homepage clarity test shows the desktop navigation and large enquiry action still laid out across the top, with content clipped horizontally; the expected compact mobile menu is not visible in that captured state.
- The mobile navigation test log reports `#menuBtn` as not visible when attempting interaction.
- Search/filter and enquiry-consent tests report repeated Playwright element-stability waits; the consent checkbox is found in the DOM but remains unstable during click attempts.
- These findings narrow the investigation to responsive viewport/media-query behaviour and layout/interaction stability. They do not yet establish whether the primary defect is in the site CSS, browser viewport configuration, or test setup. Do not raise timeouts or weaken assertions as a substitute for diagnosis.

A review comment was added to PR #59 documenting the exact-head failure, the artifact observations and the required targeted diagnosis. PR #59 remains **HOLD** pending a reproducible root cause, targeted fix and full desktop/mobile re-run.

No application code, production environment, DNS, database, storage, secrets, hosting configuration or live deployment was changed during this inspection.


## 12. Coordination status after artifact review — 19 December 2026, 13:37 UTC

- PR #121 remains open and Draft. The hub branch received a further documentation-only refresh after the prior hub head `13ae7effaa56940dedf4cef79829b8b3aa5e0d5a`, which passed run `50493425196`. No new workflow run was returned for the latest documentation-only refresh when checked against both `pull_request` and `push` events. Do not claim the latest documentation commit has fresh CI evidence.
- PR #122 remains open and Draft at `83ae281f7628d9e5543080be2b3ea0bb8ff09f13`; exact-head run `50493506914` completed successfully.
- PR #59 remains blocked at exact head `96a6a833c834b25233b4a164310ff0f316cf896e`; run `50492661742` failed with 30 passed and 6 failed. Artifact review findings and the PR comment are recorded in Section 11.
- No PR was merged, no production deployment was initiated, and no production data, database, DNS, secrets, storage, hosting or account settings were changed.

**Release decision remains NOT READY.** The static 404/robots/sitemap candidate is test-green but still requires review and an isolated hosted staging check. The homepage refresh remains HOLD pending diagnosis and a full passing regression suite.



## 13. PR #122 root-relative 404 fix and exact-head CI — 19 December 2026, 14:00 UTC

This section supersedes earlier PR #122 head and CI status entries in Sections 4 and 10–12.

- PR #122 latest head: `f99dc68ea53d576b09a91c56465163baafa821fe`.
- A test-first regression check demonstrated that nested-path 404 navigation used relative paths (test-only head `a027403caf43a195d10fe3d91a71f452b3a44a66`: 18 passed, 2 failed).
- The home and services links were corrected to root-relative paths. A subsequent source review found the logo image source was still relative; that was corrected in the latest commit as well.
- Exact-head workflow run `50495875853` completed successfully. The Playwright website-test step and test-report upload both completed successfully. Artifact `orvania-playwright-report`, ID `17313160785`.
- PR metadata was checked after the run: PR #122 remains open, Draft, mergeable, and unmerged.

**Release decision remains NOT READY.** Exact-head CI is green for the PR's test scope, but no independent hosted staging review or owner release approval is recorded. Keep the PR Draft; do not merge or deploy. The earlier test run `50495801411` was still in progress on a previous head and is not the verification record for the latest SHA.



## 14. Isolated preview-host investigation — 19 December 2026

The existing preview preparation candidate was inspected before attempting any staging action.

- PR #101 branch `preview/orvania-cloudflare-pages` is based on `feat/orvania-author-project-contract-workflow` at `0341ddeac98fc7e256b077eac78ba1bffedcc83e`, not on current `main` and not on PR #122's static-only branch.
- Its documented builder allowlists public pages and assets, strips production metadata and Supabase scripts, adds noindex and a visible test banner, disables forms/file inputs and blocks Supabase network requests. Its exact-head CI/build evidence is recorded in PR #101, but this is not evidence of a hosted deployment.
- `docs/ORVANIA-TEST-PREVIEW-CLOUDFLARE.md` explicitly states that no Cloudflare account has been connected and no `pages.dev` deployment exists. The owner must manually create a separate Pages project, connect GitHub, and select the preview branch.
- Repository inspection found no Cloudflare Pages deployment configuration on `main` (no `wrangler.toml`, Pages deployment workflow, `_headers` or `_redirects` files at the inspected paths). The current main package scripts only define Playwright test commands.
- The preview builder PR #101 is a broad, stacked preview of a different feature branch and includes many author/studio prototype pages. It must not be assumed to be the same release candidate as PR #122.

**Decision: staging host NOT VERIFIED; no deployment performed.** Do not connect a provider account, create hosting resources, attach domains, change DNS or production settings without the owner's explicit action/approval. To keep the staging lane safe, first create a separate preview project from a reviewed, static-only branch based on current `main` (or a reviewed integration SHA), using the established allowlist/sanitization safeguards. Only after the owner connects an approved free preview provider should the generated preview URL be tested. Production remains NOT READY.



## 15. Mainline-based static preview candidate — 19 December 2026

A separate preview candidate was created from the verified current `main` baseline, avoiding PR #101's older stacked author-workflow branch.

- New branch: `feat/orvania-mainline-static-preview`, created from main SHA `73a8917bf6c89a25ebbe89f4882cfb2abfd23d41`.
- Draft PR #123: https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/123
- Latest head at this entry: `60745f92c01e3bdbd3fa2c991a9ed356dfd4c4a6`.
- Scope is deliberately narrow: only `index.html`, `publishing-services.html`, `404.html`, and `assets/`.
- Preview builder excludes admin, author account/dashboard, Supabase config, migrations, functions, manuscript/private data and repository internals; adds noindex and a visible preview banner; strips Supabase SDK/config script tags; blocks form submissions and Supabase network calls; disables file uploads; restricts output to repository-local `dist-preview/`.
- Added tests in `tests/mainline-static-preview.test.mjs`, CI steps to run them/build/upload a short-lived artifact, and owner setup/safety documentation in `docs/ORVANIA-MAINLINE-STATIC-PREVIEW.md`.
- During source review, an escaping issue in the sanitization regex was caught and corrected before declaring CI verification.

**Verification state: PENDING.** At the time of this update, GitHub returned no workflow run or combined status for the latest head. Do not claim test success until an exact-head CI run completes. PR remains Draft, no merge/deploy, no provider connection, no DNS/custom-domain or production changes. Hosted staging remains NOT VERIFIED.



### PR #123 follow-up hardening — 19 December 2026

Latest preview branch head: `d4f1841eae4aeb89632744a9a8125df757a92cfe`.

- Added an early-in-head Content Security Policy: `connect-src 'self'`, `form-action 'none'`, `frame-src 'none'`, `object-src 'none'`; public fonts/images retain limited external allowlists.
- Moved the preview runtime guard into the document head so it executes before ordinary page scripts; added a regression assertion for that ordering.
- Added CSP assertion and enabled push-trigger workflow on the dedicated preview branch.
- Clarified that 404 is included only when present; current mainline did not contain `404.html` at the time of inspection.
- Exact-head GitHub Actions workflow runs and combined status remain unavailable/empty for the latest head. Therefore all test and artifact outcomes remain **NOT VERIFIED**. Do not infer a pass from the configured workflow.


## 16. PR #123 browser-level verification and documentation refresh — 19 December 2026

This section supersedes the earlier PR #123 pending-verification notes in Section 15 and its follow-up.

- Draft PR #123: https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/123
- Latest verified head: `bffdef263e17e9d45b986bef79ae5a765efd8f08`.
- Exact-head GitHub Actions run: `50497843144` — **success**.
- All workflow steps completed successfully: Node safety tests, isolated preview build, artifact upload, Playwright browser installation, website/browser regression tests, and test-report upload.
- The preceding code head `b7bb5812ba0fa6b21a2a0082699e1f8cd6645ef5` also passed exact-head run `50496653546`; the documentation-only follow-up was then tested independently on `bffdef2...`.
- Updated `docs/ORVANIA-MAINLINE-STATIC-PREVIEW.md` records the exact-head run, test coverage, preview boundaries and owner-only hosting setup.

**Interpretation:** PR #123 has green exact-head CI for its isolated static-preview builder and browser-test scope. This is not an independently reviewed hosted staging deployment, does not prove production readiness, and does not authorize merge or release. Keep PR #123 Draft until owner review and a separate staging-host review are completed.

**Next gate:** identify an owner-approved free preview host and have the owner connect/authorize it. No provider account is connected by this work. No hosting resources, DNS, custom domain, secrets, production data, database, storage, accounts, billing, merge or deployment were changed.

**Release decision remains NOT READY for production.**

## 17. Staging-host decision — Cloudflare Pages Direct Upload recommended, owner authorization required — 19 December 2026

A current official-documentation review compared the safe deployment paths for the static-only preview.

**Recommendation:** use a new, separate Cloudflare Pages project with **Direct Upload / dashboard drag-and-drop**, not Git integration, for this first visual staging review.

Rationale:
- Cloudflare documents Direct Upload as a way to deploy prebuilt static assets and supports drag-and-drop of a folder or ZIP. It serves the project on a provider-generated `<project>.pages.dev` hostname. (Official docs: https://developers.cloudflare.com/pages/get-started/direct-upload/)
- This avoids installing a Cloudflare GitHub App or granting Cloudflare repository access for a visual-only review. Git integration would authorize repository access and can automatically create preview deployments for branch/PR changes. (Official docs: https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
- Important trade-off: Cloudflare states that a Direct Upload project cannot later be converted to Git integration; a separate new project would be needed for that change. Decide before creating it.
- Drag-and-drop upload has documented limits of 1,000 files and 25 MiB per file; confirm the generated preview output fits before upload. (Official docs: https://developers.cloudflare.com/pages/get-started/direct-upload/)

**Owner-only setup checklist:**
1. Owner signs in to their Cloudflare account and creates a brand-new Pages project using Direct Upload / Drag and drop.
2. Use a neutral preview-only project name; do not use or attach `orvaniaglobal.com` or `www.orvaniaglobal.com`.
3. Upload only the contents of the `dist-preview/` artifact generated by PR #123 exact-head CI. Do not upload repository root, source repo, admin pages, functions, configuration, secrets, or manuscript data.
4. Keep the generated `pages.dev` hostname separate from production. Use synthetic/public content only.
5. Send the generated URL back for review. Then test the landing page, services page, responsive layouts, navigation, noindex/CSP headers, disabled forms/uploads, and blocked backend calls. Treat the result as **staging review only**, not a production release.

**Current state:** no Cloudflare account has been accessed or connected; no Pages project or deployment exists; no repository permission, API token, GitHub secret, DNS, custom domain, paid plan, production configuration, merge or deployment has been changed. The staging URL remains **NOT VERIFIED** until the owner completes the steps above and provides the generated URL.

**Release decision remains NOT READY for production.**

## 18. Parallel author-security and QA refresh — 20 December 2026

This addendum records exact-head checks performed during the latest parallel work session. It supersedes earlier pending labels only for the exact commits listed here.

| PR | Workstream | Exact head SHA | Exact-head CI | Current boundary |
|---|---|---|---|---|
| #87 | Author account/dashboard and project workflow | `d2273521851f95c7f67b6793b69ea0a735f7437c` | Run [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950): success | Login/signup/recovery and manuscript upload remain disabled; no Supabase SDK/API requests while disabled. |
| #104 | Private manuscript quarantine/clean bucket foundation | `74a0b5cb3d36476a5ab9b1703c755f5bb244640f` | Run [50471316291](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50471316291): success | Draft private buckets and restrictive browser-role deny policy; no trusted upload issuer or worker. |
| #106 | Upload transport security decision | `7165af7ef49c0c7b1bd442c3b5412a23d0d95c49` | Run [50474558273](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50474558273): success | Contract tests and transport decision only; no signed URL/S3 credentials/worker enabled. |
| #130 | Full-site QA matrix | `361df55c3bfa61c16b1e20581581d28ec058da0c` | Run [50529607074](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529607074): success | QA documentation CI only; no full-site or hosted acceptance implied. |
| #131 | Inventory and royalty prototype tests | `66559cef12af15a5fae4b8e7c2b167100cdd76cc` | Run [50529209125](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529209125): success | Ten synthetic browser-local prototype tests only. |

A QA-matrix documentation refresh was committed to branch `qa/orvania-full-site-acceptance-matrix` as `be9b2014f013093e0e1646d7cbd4f109d09fdd41`, adding the current author, quarantine and transport evidence. At the time of this hub update, no workflow run was returned for that new documentation commit; its exact-head CI is therefore **PENDING / NOT VERIFIED** until checked again.

### Next parallel work
1. Recheck exact-head CI for QA matrix commit `be9b2014f013093e0e1646d7cbd4f109d09fdd41`.
2. Review the manuscript-processing state machine and scanner/promotion boundaries against the new private-bucket and transport gates; do not activate an upload path.
3. Reconcile PR dependencies and branch ancestry before any integration. Keep every PR Draft/open.
4. Hosted preview smoke tests, accessibility, browser/device and performance checks remain blocked until the owner provides an isolated preview URL or explicitly authorizes the safe preview upload workflow.

**Release decision remains NOT READY.** No merge, deployment, DNS, production database, secrets, billing or live author/manuscript activity was performed.


## 19. Manuscript pipeline verification and QA reconciliation — 20 December 2026

Latest checked evidence:

- PR #15 `phase-2/manuscript-processing-security`, head `f7905f2d2b72d38bb8354197159650148c6e6ffe`, exact workflow [49622723962](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49622723962): **PASS**. The local scanner/parser harness, security tests, container smoke tests and in-memory job ledger are present. This is not a hosted processing service.
- PR #87 author-account gate, head `d2273521851f95c7f67b6793b69ea0a735f7437c`, exact workflow [50529438950](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529438950): **PASS**, all three jobs. Auth and uploads remain disabled.
- PR #104 private bucket migration contract, head `74a0b5cb3d36476a5ab9b1703c755f5bb244640f`, exact workflow [50471316291](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50471316291): **PASS** on ephemeral PostgreSQL migration/RLS tests. No live migration applied.
- PR #106 upload transport decision, head `7165af7ef49c0c7b1bd442c3b5412a23d0d95c49`, exact workflow [50474558273](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50474558273): **PASS** for contract tests only. No upload capability enabled.
- PR #130 QA matrix commit `be9b2014f013093e0e1646d7cbd4f109d09fdd41`, exact workflow [50529779517](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50529779517): **PASS**.
- A further QA evidence reconciliation commit was added to the same Draft branch as `7e9fdd9f5631b507a2e3774717d54859d05aa09b`. Its own exact-head CI must be checked before calling that latest documentation commit green.

### Security review notes / next implementation gates

1. Do not rebuild the local scanner/parser; it already exists in PR #15. Continue independent code review and extend tests only where a concrete gap is found.
2. A local ClamAV EICAR test and container smoke tests are CI evidence, not proof of production detection coverage, hostile-kernel isolation or hosted malware operations.
3. The local parser returns extracted text in its process output. The local orchestration runner captures it and prints only a sanitized summary; any future hosted worker/logging adapter must preserve that boundary and must never send parser stdout containing manuscript text to ordinary CI/service logs.
4. No durable database job ledger, trusted upload issuer, clean-object promotion service, artifact store, ready-state transition, or ready-only download endpoint is connected.
5. The browser-role restrictive policies in PR #104 have ephemeral PostgreSQL migration-chain coverage; the draft migration is not applied to any live Supabase project.
6. PR #15 is stacked on earlier manuscript workspace/storage dependencies. Reconcile branch ancestry and the full PR dependency chain before any merge.
7. Keep all PRs Draft/open. No merge, deployment, production migration, author activation, upload enablement, DNS, paid service or external manuscript processing.

**Release remains NOT READY.**


## 20 December 2026 — Latest in-progress heads at handoff

After the evidence reconciliation, GitHub shows newer exact heads for two open Draft PRs:

- PR #87 is now at `26ac1c9925f6468c0d0aeb7681756340c90faf24`; exact-head workflow [50530184998](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530184998) is **IN PROGRESS**. At last poll, the Author enquiry migration security and disposable ClamAV EICAR jobs had passed; the Playwright/test job was still running. The earlier PASS on `d227352...` does not apply to this newer head.
- PR #130 is now at `7e9fdd9f5631b507a2e3774717d54859d05aa09b`; exact-head workflow [50530263506](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530263506) is **IN PROGRESS**. Do not call the newest QA matrix commit green until this run completes.
- PR #15 remains at `f7905f2d2b72d38bb8354197159650148c6e6ffe`; exact-head workflow [49622723962](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49622723962) is **PASS**.

No source code was changed in this continuation. The QA matrix and hub received documentation updates only. Keep PRs Draft/open and recheck the two in-progress exact-head runs before further handoff.


## 20 December 2026 — Scanner diagnostic memory-bound regression

A test-first security regression was added to PR #15's manuscript worker:

- New test in `tests/manuscript-worker.test.mjs` uses a synthetic noisy ClamAV executable and asserts the worker's diagnostic output remains bounded.
- The test initially failed on commit `49b4de087ba6d0c3cffdd9939e7a5bc0a8793e1a` (run [50530371627](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530371627)): scanner stderr was appended by chunk, allowing unbounded diagnostic accumulation.
- A first handler cap was committed as `6d733b0542dd1c299e8c4c58bb315208ecd5555d`, but its exact-head CI [50530399854](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530399854) still failed the new assertion. Do not mark the fix accepted.
- The test now includes the observed diagnostic length in its assertion message, commit `99a5c1f817a5f9e6ce1e9762c71a487baa49ae8a`. Exact-head workflow [50530476157](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530476157) is **QUEUED** at this handoff.
- Next action: inspect the exact observed stderr length from run 50530476157, correct the test harness or implementation based on evidence, and rerun full PR #15 CI. Do not weaken the security bound merely to green the test.

Latest reconciled checks:
- PR #87 author security head `26ac1c9925f6468c0d0aeb7681756340c90faf24`: PASS, exact run [50530184998](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530184998).
- PR #130 QA matrix head `7e9fdd9f5631b507a2e3774717d54859d05aa09b`: PASS, exact run [50530263506](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530263506).
- PR #15's earlier prototype head `f7905f2d2b72d38bb8354197159650148c6e6ffe` remains historically PASS; that result does not cover the new test or changes.

All PRs remain Draft/open. No merge, production deployment, database migration, author activation or upload enablement.


## 20 December 2026 — Scanner stderr cap follow-up

- Exact-head run [50530476157](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530476157) on `99a5c1f817a5f9e6ce1e9762c71a487baa49ae8a` failed the new test and reported an actual `result.stderr.length` of 3,140 characters. This is recorded as an unresolved test failure, not a pass.
- Tightened the scanner child-stderr accumulator to a 512-character retained diagnostic cap and the test's complete stderr assertion to under 1,800 characters. Latest head: `3d979294706d88be06144942218d467540aada45`.
- Exact-head CI [50530555065](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530555065) is **IN PROGRESS**. The worker security test step has passed; pipeline integration tests have passed; the isolated container smoke test is running. Overall CI remains pending until all remaining steps finish.
- PR #87 exact head `26ac1c9925f6468c0d0aeb7681756340c90faf24` is PASS in [50530184998](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530184998).
- PR #130 exact head `7e9fdd9f5631b507a2e3774717d54859d05aa09b` is PASS in [50530263506](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530263506).

Do not mark PR #15's new stderr cap as accepted until run 50530555065 completes successfully. All PRs remain Draft/open; no deployment, merge or production manuscript processing.


## 20 December 2026 — Manuscript pipeline and migration-chain reconciliation

### Exact-head CI evidence

- PR #15 — manuscript scanner/parser worker: head `3d979294706d88be06144942218d467540aada45`, exact CI [50530555065](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530555065) **PASS**. Includes bounded ClamAV stderr diagnostics (512-character retained cap) and the noisy-scanner regression test. This is local prototype/integration CI, not a hosted worker.
- PR #29 — legacy Storage lockdown SQL tests: head `04bda3e6516962be0a7a2b2d3d4546c3d7524b89`, exact CI [49692331454](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49692331454) **PASS**. Synthetic PostgreSQL fixture tests anonymous and authenticated read/upload denial while preserving a broad permissive policy in the fixture. No live Supabase Storage API proof.
- PR #30 — author-project RLS test grants notes: head `378354d37ec5b70d03e9afdeaa81b5170249112c`, exact CI [49692374595](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49692374595) **PASS**. This PR is documentation-only; it does not itself change RLS grants.
- PR #33 — migration order and disposable workflow alignment: head `347f19980c5073b6d332c3719f29060fab3b89c4`, exact CI [49756235220](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49756235220) **PASS**. Migration filename/order and fixture alignment checks are synthetic CI only.
- PR #87 author workflow security: head `26ac1c9925f6468c0d0aeb7681756340c90faf24`, exact CI [50530184998](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530184998) **PASS**.
- PR #130 full-site QA matrix: head `7e9fdd9f5631b507a2e3774717d54859d05aa09b`, exact CI [50530263506](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530263506) **PASS**.

### Dependency and release boundary

- PRs #17–29 are an existing stacked control-plane, quarantine schema, fenced queue, worker identity/gateway, ownership-integrity, migration-chain and legacy Storage lockdown sequence. Do not duplicate their work. Verify the exact branch ancestry and each PR's base/head before any merge.
- PR #31/#32 define a manually gated disposable Supabase live-validation harness. PR #33 documents the migration order and live-test safety setup. The live workflow is not an automated CI job: it requires a manual dispatch from `main`, the exact `I_CONFIRM_DISPOSABLE_ONLY` acknowledgement, and a dedicated `orvania-disposable-supabase` GitHub Environment with synthetic-only secrets.
- The repository's disposable setup notes state that no disposable Supabase project has been created, no migrations or synthetic users have been applied/created, no Environment secrets have been configured, and the live workflow has not been run. These remain unverified external prerequisites; do not claim hosted validation.
- Synthetic PostgreSQL migration/RLS tests do not certify Supabase Auth, PostgREST or Storage service behavior. A confirmed existing dummy legacy object is required before a 404 can count as access denial.
- No production project migration, upload activation, real manuscript processing, service-role key, production credential, merge or deployment is authorized.

### Next engineering actions

1. Continue independent review of the stacked PR #17–33 migration/control-plane chain, especially base/head ancestry, SECURITY DEFINER search paths, grants, worker identity, lease fencing and storage policy behavior.
2. Keep disposable live validation blocked until the owner explicitly approves creation/use of a separate disposable project and the protected environment is verified. Never use production project ref `oorbdbpjfzypqhvjimfy`.
3. Keep author sign-in/project creation/upload and clean artifact downloads disabled until live evidence and the complete trusted processing/promotion path exist.
4. Keep all PRs Draft/open. A general “proceed” is not approval to merge, provision external services, apply migrations or enable uploads.


## 20 December 2026 — Dependency ancestry blocker found in worker-gateway stack

A fresh PR API reconciliation found that PR #21's target branch has advanced beyond the base snapshot recorded by PR #22:

- PR #21 current head: `e6906678a30098dd7bee52e0c9089fe39defcc43`.
- PR #22 still records base SHA: `a42da2f74c955c612de409d3b7e1367d889a2a6e` on branch `phase-2/worker-auth-gateway-prototype`.
- PR #22 head: `ba346790fd1534e6c86379f9b9841febe8087ae4`.
- PR #21 latest exact-head CI [50531067321](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531067321) is **IN PROGRESS**. Earlier exact-head attempts [50530992714](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530992714) and [50530940618](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530940618) failed on earlier heads.
- PR #22 CI [49625458344](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49625458344) passed for its own head, but that does not prove it includes the latest PR #21 changes.

**Decision:** Do not treat PR #22 or downstream PRs #23–29 as a fully validated sequential stack until the gateway branch ancestry is reconciled and affected downstream PRs are retested on the corrected base. No merge. The next engineering step is to inspect PR #21's latest changes and failing-run logs, wait for exact-head CI, then rebase/reconcile PR #22 and rerun its disposable PostgreSQL integration tests. Keep all branches Draft/open.


## 20 December 2026 — Worker gateway authorization-order regression

- Reviewed the existing manuscript queue/gateway stack (#17–29) rather than duplicating it. The SQL lease RPCs remain intentionally inert (no role grants); the worker gateway is an adapter-driven local prototype, not a deployed authenticator.
- Independent review found a concrete information-disclosure/abuse issue in PR #21: currentLease() queried the job store before authenticating the worker. This allowed unauthenticated requests to cause lookups for guessed job IDs and return different failure paths for existing vs missing leases.
- Added a regression test first on PR #21 branch. Exact-head run [50530886168](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530886168) failed as expected on commit 81af903d7b4936dd08d163a0f971610d3c2fe8d6.
- Reordered the gateway so transport authentication and active-principal resolution occur before any job lookup; invalid/revoked/capability failures now return a generic WORKER_ACCESS_DENIED response. The test also asserts the job store is not queried for unauthenticated requests.
- Latest PR #21 head: e6906678a30098dd7bee52e0c9089fe39defcc43. Exact-head CI [50531067321](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531067321) is IN PROGRESS at handoff. Gateway test step has passed; browser installation is running. Overall workflow is not yet green.
- The first implementation CI run [50530940618](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530940618) failed because existing tests expected detailed authorization messages; these assertions were updated to the new generic denial contract. Do not claim final pass until exact-head run 50531067321 completes.
- PR #15 scanner diagnostic cap is now fully green on exact head 3d979294706d88be06144942218d467540aada45, run [50530555065](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50530555065).

No PR was merged. No production database, upload, worker credentials, manuscript data or deployment was activated.


- Follow-up verification completed: PR #21 latest exact head e6906678a30098dd7bee52e0c9089fe39defcc43 passed full workflow [50531067321](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531067321), including worker gateway policy tests and the website Playwright suite. This is prototype-level evidence only; it does not authenticate real workers or validate PostgreSQL/Supabase role identity.


## 20 December 2026 — Worker identity revocation enforcement

- Reviewed the existing PR #22 disposable PostgreSQL worker-identity harness. It previously verified revocation only for future claims; it did not verify that an already leased worker was immediately blocked from heartbeat/renewal and completion.
- Added a test that gives scanner A a second active lease, revokes its principal, and then expects claim, lease renewal and completion all to fail.
- The test failed on exact head `b46cad73a2d362c24aef49dc55ee9ff14228d85f`, run [50531243776](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531243776), specifically because a revoked worker could still renew an existing lease.
- Added active-principal checks to both SECURITY DEFINER fixture functions `renew_lease` and `complete_job`. This is a disposable test harness, not the production RPC migration.
- Latest PR #22 head `2862a6af3f3ff3fbcf1e2fd9148b039e90d3ae69`: full CI **PASS**, including PostgreSQL 17 two-login integration tests and website Playwright suite, exact run [50531337749](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531337749).
- Limitation remains: PR #22 uses a minimal test schema and test-only SECURITY DEFINER functions; it does not execute the actual ORVANIA draft lease RPCs, validate Supabase pooler session_user semantics, or prove production role configuration. Keep that gate open.

PR #21 latest exact head `e6906678a30098dd7bee52e0c9089fe39defcc43`: full CI **PASS** in [50531067321](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531067321), including the unauthenticated lease-lookup regression test and Playwright suite.

No PR merged; no production credentials, Supabase migrations, uploads, worker deployment, or live manuscript data used.



## 20 December 2026 — Worker gateway and control-plane stack reconciliation

### Verified updates

- PR #21 worker-gateway authorization-order fix: exact head `e6906678a30098dd7bee52e0c9089fe39defcc43`, full CI [50531067321](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531067321) **PASS**.
- PR #22 worker identity revocation fix: added active-principal checks to the disposable PostgreSQL fixture's `renew_lease` and `complete_job` functions. The updated PR #22 branch now contains PR #21's gateway implementation as an explicit second parent in merge commit `b6b5e3cf906112565277c5e718a45745f4560941`. Exact-head CI [50531515037](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531515037) **PASS**, including worker gateway tests, PostgreSQL 17 identity tests, and 50 Playwright checks.
- PR #23 manuscript control-plane branch was reconciled on top of the updated PR #22 branch with merge commit `5e49ed70d4b7a3dca5d487929e884d6609cb776c`. Exact-head CI [50531674415](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531674415) **PASS**.
- PR #24 control-plane policy hardening branch is now based on updated PR #23 head `5e49ed70d4b7a3dca5d487929e884d6609cb776c`; its latest head is `1d009da31da54b32279cc9bfca859a39b95a9bc4`. Exact-head CI [50531829888](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50531829888) **PASS**, including gateway policy tests, manuscript control-plane policy tests, disposable PostgreSQL worker identity tests and website Playwright tests.

### Separate schema-integrity / migration-validation stack

- PR #25 cross-row integrity migration remains based on PR #18 quarantine-first schema head `72f12f27b72f9326ee1ecfa6a746e684cf596cae`; it adds composite ownership/project/version foreign-key constraints. Its own CI [49628859361](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49628859361) ran website checks only. PostgreSQL execution of this migration is covered downstream by PR #26.
- PR #26 exact head `2d10badafecd52ba8536d18ca950fabd62d26ec4`, CI [49629374923](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49629374923) **PASS**, including disposable PostgreSQL execution of the cross-row integrity migration and website tests.
- PR #27 exact head `c811143d125cdbe6aee87116f09a63d512e3bfe3`, CI [49689735685](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49689735685) **PASS**. Its migration-chain validation step was explicitly deferred because the downstream foundation migration was not yet present in that branch; cross-row PostgreSQL tests and website tests passed.
- PR #28 exact head `80eca435ac3be6f3378d3ff956af8ea06241643f`, CI [49692238496](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49692238496) **PASS**. The full migration-chain and RLS-isolation test step ran and passed (the workflow's deferred-validation step was skipped).
- PR #29 exact head `04bda3e6516962be0a7a2b2d3d4546c3d7524b89`, CI [49692331454](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49692331454) **PASS**, including migration-fixture contract checks, cross-row PostgreSQL tests, full migration-chain/RLS-isolation tests and website tests.
- The PR #25–29 branch bases form their own sequential schema chain (#25 on #18; #26 on #25; #27 on #26; #28 on #27; #29 on #28). They are not a direct child chain of PR #24; keep the two tracks distinct when reviewing dependencies.

### Remaining boundaries and next actions

- All PRs remain Draft/open; no PR was merged and no production deployment occurred.
- These GitHub Actions PostgreSQL jobs use disposable CI PostgreSQL 17 databases. They do not validate a hosted Supabase project's Auth, PostgREST, Storage API, pooler identity semantics, actual configured RLS service behavior or production data.
- PR #25's own workflow is website-only; rely on downstream PR #26's exact-head PostgreSQL run for migration execution evidence, not PR #25's CI badge alone.
- The disposable Supabase live-validation prerequisite remains unfulfilled: no separate disposable project, protected environment secrets, migrations or synthetic users have been provisioned/applied. Do not use production project ref `oorbdbpjfzypqhvjimfy`.
- Next: continue independent review of the schema chain's migration assumptions, grants/RLS semantics and storage denial evidence; reconcile any new commits before relying on CI. Keep all PRs Draft/open and do not enable author uploads, real manuscript processing or clean-artifact downloads until a trusted hosted pipeline and live evidence exist.


### 20 December 2026 — Anonymous Storage deny-test strengthening

- Independent review found the PR #29 disposable migration-chain fixture simulated a broad pre-existing permissive Storage policy for `authenticated` only, while it asserted anonymous denial too. The production restrictive policy already targeted both `anon` and `authenticated`, but the fixture did not prove the anonymous case against a conflicting broad permissive policy.
- Expanded `tests/supabase-migration-chain/setup.sql` to create separate broad permissive policies for both `authenticated` and `anon`, so the restrictive legacy-bucket policy must override both.
- The first exact-head CI [50532085492](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50532085492) failed in the static fixture-contract assertion because it still expected the old policy name. Updated `scripts/check-supabase-migration-fixture.mjs` to require both role-specific broad policies.
- PR #29 latest head: `8919f8e1b6a6e368911d76045777a38295e16968`. Exact-head CI [50532158028](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50532158028) **PASS**, including static fixture-contract checks, PostgreSQL cross-row migration execution, full migration-chain/RLS-isolation tests, and website Playwright tests.
- This is stronger synthetic PostgreSQL fixture coverage, not live Supabase Storage API proof. Existing objects are retained; the test validates browser-role SQL denial under the fixture's RLS/policy model.


## 20 December 2026 — Independent SECURITY DEFINER and live-project inspection

### PR #51 review
- PR #51 [Harden Phase 2 authorization helpers and RLS exposure](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/51) remains Draft/open. Exact head `7742488d7c6eb81b88ae4d3178c9f9eca176a862`; exact-head CI [49804352605](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49804352605) **PASS**.
- Reviewed the changed SQL for `public.is_orvania_account_manager()` and `public.set_manuscript_project_updated_at()`: both use empty `search_path`; browser roles do not receive INSERT/UPDATE/DELETE on `manuscript_versions`; migration and fixture tests assert that authors cannot manufacture version metadata.
- Supabase Security Advisor on the live disposable project reports callable SECURITY DEFINER helpers. `public.is_orvania_admin()` is intentionally executable by `anon` because current public-read RLS policies invoke it; it returns only a role boolean. The account-manager and admin-only helpers are authenticated-only. This is a least-exposure/API-surface review item, not evidence of confirmed privilege escalation. Do not blindly revoke the anon grant: doing so without redesigning public RLS could break public catalogue reads.
- The static migration-order script and fixture validate all migration files in isolated CI PostgreSQL, including the two draft-only migrations. Hosted disposable instructions explicitly exclude those two drafts. Synthetic fixture execution is not approval to apply them to hosted Supabase.

### Live Supabase inspection — ORVANIA-IP-TEST
- Connected project list confirms separate `ORVANIA-IP-TEST`, region `ap-south-1`, PostgreSQL 17, status `ACTIVE_HEALTHY`.
- Read-only inspection found baseline public tables, author account mapping, manuscript project/version tables, and Storage schema. Test-looking rows exist. Supabase migration history API returned an empty migration list, so source/order/provenance of the live schema is not verified. Do not assume this project is pristine or reapply SQL based only on empty history.
- Live `pg_policies` inspection confirmed author mapping ownership rules, author project isolation, no browser INSERT on manuscript version metadata, and a restrictive legacy Storage policy for both `anon` and `authenticated`. Permissive legacy Storage policies also exist; the restrictive policy is designed to override them.
- Live function privilege inspection confirmed `is_orvania_admin()` executable by `anon` and `authenticated`; account-manager and admin-only helpers executable by `authenticated` only. Function settings show empty search_path for the three inspected helpers.
- Security Advisor returned warnings for exposed SECURITY DEFINER helpers and disabled leaked-password protection. These require deliberate review/configuration; no live settings or grants were changed. Test direct RPC and public catalogue behavior before proposing grant changes.
- The disposable live-test workflow contract contains all four separate synthetic credentials (Author A, Author B, Editor, Admin), exact main-branch/manual-dispatch/environment gates and read-only workflow permissions. Exact CI was green on PR #51 head. Earlier note claiming missing Editor/Admin workflow variables is superseded and incorrect.
- No migrations, Auth settings, user provisioning, Storage objects, GitHub Environment secrets, or live integration workflow were changed/run in this review.

### Full-site acceptance status
- Current PR #130 matrix at head `7e9fdd9f5631b507a2e3774717d54859d05aa09b` lists 20 acceptance areas: 10 PARTIAL and 10 NOT VERIFIED. This is a coverage classification, not a project-completion percentage.
- Hosted preview, end-to-end enquiry, live Auth lifecycle, trusted manuscript pipeline, connected AI review, sandbox payments, actual audio/video production, integrated Agent runtime/marketplace, accessibility, browser/device and performance acceptance remain outstanding.
- Next: reconcile disposable project's exact schema/migration provenance; review helper exposure with tests that preserve anonymous public catalogue reads; enable leaked-password protection only after owner review; verify four synthetic identities and role grants; then run manually gated live validation only after prerequisites and protected GitHub Environment are confirmed. Keep PRs Draft/open and all production gates closed.


## 20 December 2026 — Private-schema staff authorization helpers

- Independent live-project inspection confirmed Supabase Security Advisor warnings for three exposed SECURITY DEFINER RPC helpers: `public.is_orvania_admin()` (callable by anon and authenticated), `public.is_orvania_admin_only()` and `public.is_orvania_account_manager()` (callable by authenticated). The anon-executable helper was required by combined anon/authenticated catalogue SELECT policies, so a blind revoke would break anonymous public reads.
- Extended Draft PR #51 with migration `20261216000400_private_admin_rls_helpers.sql`: creates a non-public `private` schema; installs three SECURITY DEFINER helpers with empty search_path and schema-qualified references; grants schema usage and function execution only to authenticated; splits public author/book SELECT policies so anon can read only public/published catalogue rows without invoking staff helpers; moves staff RLS policy calls to private helpers; then drops the legacy public helper functions.
- Added synthetic PostgreSQL fixture assertions for anon, normal Author A, Editor and Admin. Tests verify public catalogue reads remain available, draft/private catalogue rows remain hidden from anon and ordinary authors, editors can read all catalogue rows but cannot pass Admin-only checks, and Admin passes the Admin/account-manager checks.
- Test-first evidence: first run [50534001107](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50534001107) failed as expected because the test ran before the private-schema migration was included; the next run exposed a test assertion attempting to resolve a private-schema function as anon. The assertion was corrected to inspect catalog OIDs without granting schema access.
- Latest PR #51 head: `ca9b426383021d2d07b10619e01e05a67e33953e`. Exact-head CI [50534113951](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50534113951) **PASS**, including migration fixture contracts, migration filename/dependency order, full PostgreSQL 17 migration-chain/RLS integration, and website Playwright tests.
- This remains isolated CI PostgreSQL evidence only. The live `ORVANIA-IP-TEST` project has not received this migration; its schema provenance/migration history remains unresolved. Supabase Security Advisor warnings therefore remain present until a separately reviewed disposable migration run is explicitly approved. Do not apply to production.
- The separate leaked-password protection warning remains an owner-reviewed Auth setting; no Auth settings were changed. PR #51 remains Draft/open; no merge, deployment, live migration, grant change, user provisioning, or Storage object change occurred.

- PR #51 title and description were updated to reflect the expanded private-schema helper/RLS scope and the exact-head CI evidence. The PR remains Draft/open at `ca9b426383021d2d07b10619e01e05a67e33953e`.


## 20 December 2026 — Live disposable schema drift and browser ACL review

### Read-only findings — ORVANIA-IP-TEST
- The live project remains `ACTIVE_HEALTHY`, PostgreSQL 17, ap-south-1. No live writes were performed.
- The live database exposes the expected six ORVANIA public tables: `admin_users`, `author_accounts`, `authors`, `books`, `manuscript_projects`, and `manuscript_versions`. Foundation columns/check constraints and the private `orvania-manuscripts` bucket (50 MiB, allowlisted PDF/DOCX/ODT/RTF/TXT) are present. RLS is enabled on all six tables and Storage objects.
- Migration history API returns an empty list; the visible catalogue has no `supabase_migrations` schema/table. Thus existing schema provenance/order cannot be established from Supabase migration metadata. Treat it as drift/untracked schema until owner verifies its origin; do not replay the chain.
- Three staff SECURITY DEFINER helpers remain in `public`; the new `private` schema does not yet exist. The new #004 migration has not been applied.
- A concrete privilege issue was found: live `public.books` ACL grants `TRUNCATE`, `REFERENCES`, and `TRIGGER` to both `anon` and `authenticated`. RLS does not govern TRUNCATE. The table's ACL includes these extras because the live `postgres` default ACL for `public` also grants them on new tables. The baseline `supabase-schema.sql` grants intended SELECT and authenticated DML but does not explicitly revoke these default non-DML privileges.
- Other inspected ORVANIA tables did not expose those three privileges to browser roles. The manuscript bucket is private and browser Storage access is blocked by a restrictive policy for the legacy bucket. Existing objects were not touched.

### PR #51 ACL correction and test evidence
- Draft PR #51 now includes `20261216000500_revoke_browser_non_dml_table_privileges.sql`. It revokes TRUNCATE/REFERENCES/TRIGGER from `anon` and `authenticated` on ORVANIA public tables, and revokes those privileges from future public tables created by role `postgres`.
- Fixture now seeds the exact broad legacy ACL/default ACL before applying migration #005, creates a new post-migration table, and asserts that anon/authenticated have none of these three privileges on existing ORVANIA tables or the new table.
- RED proof: exact-head test run [50534682336](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50534682336) failed with `anon retains TRUNCATE on public.books`, reproducing the live issue.
- An intermediate run [50534896654](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50534896654) exposed fixture ordering (the broad ACL seed was applied after the fix); the fixture order was corrected so seed occurs before migration #005.
- GREEN: latest exact head `eb271caff6ec0ea086c31a9aaf39b90f52bac903`; exact-head CI [50534993864](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50534993864) **PASS**. Migration fixture contracts, migration filename/dependency order, full PostgreSQL 17 migration-chain/RLS integration (including the ACL regression), and website Playwright tests all passed.
- PR #51 remains Draft/open. No live grants, default privileges, migrations, Auth settings, Storage objects, or user records were changed. Production remains untouched.

### Next safe steps
1. Owner verifies the origin of the current `ORVANIA-IP-TEST` schema and supplies/approves a recoverable backup and rollback plan; only then consider a disposable-only migration run.
2. Before applying #004, verify Supabase Data API exposed schemas exclude `private`; the connector cannot read this Dashboard API setting.
3. Keep leaked-password protection as a separate owner-reviewed Auth configuration item.
4. Continue testing the hosted role/RLS flows only after provenance and prerequisites are reconciled. Keep PRs Draft/open and production release gates closed.
