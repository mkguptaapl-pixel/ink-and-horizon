# ORVANIA PUBLISHING — Central Project Hub

**Purpose:** This is the single coordination point for every ChatGPT window, AI agent, contributor and GitHub workstream working on ORVANIA PUBLISHING. Read this file before starting work. Update it when work, ownership, branch, PR, test evidence or blockers change.

**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Brand:** ORVANIA PUBLISHING — “Where Every Story Begins”  
**Website copy:** English. Owner collaboration: Hindi/Hinglish.  
**Current hub branch:** `feat/orvania-command-center-dashboard`  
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
| [#92](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/92) | Supabase Admin Helper Execution Hardening | `security/restrict-admin-helper-execution` | `cdd317e` | Mergeable |
| [#93](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/93) | Command Center, specialist agents, MX Reader and 3D prototype | `feat/orvania-command-center-dashboard` | `6e0283a` | Draft · mergeable |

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


## 9. Command Center dashboard — new workstream (19 Dec 2026)
- Feature branch: `feat/orvania-command-center-dashboard`, based on PR #87 head `0341ddeac98fc7e256b077eac78ba1bffedcc83e`.
- New page: `command-center.html`. It provides a responsive, noindex, read-only operational view with links to the current publishing modules, public GitHub pull requests, visible repository branches, recent Actions runs and the repository's reusable agent-skill registry.
- New Playwright acceptance suite: `tests/command-center.spec.js` covers module/agent/PR/CI rendering, PR filtering and API-unavailable fallback. Browser tests use mocked GitHub responses and do not mutate repository state.
- Data is sourced from anonymous public GitHub REST endpoints and the raw public registry file. No token, Supabase connection, private author data, manuscript data, conversation synchronization, code mutation, merge, deployment or agent execution is included.
- Important: `noindex` is not access control. This is a public read-only dashboard preview and must not display secrets or private project information. A later authenticated control plane requires a separately reviewed identity, authorization and server-side API design.
- Verified local module destinations against the repository root listing before adding links: services, author dashboard, editorial, cover, production, 3D preview, audio, video, marketing/distribution, rights/translation, bookshop, royalties, fulfilment, finance, support and project workflow.
- PR #87 exact-head run #50440197821 failed only the Playwright public author-account notice assertion on desktop/mobile (294 passed, 2 failed); the notice correctly says registration/login remain disabled, while the old assertion expected the previous phrase "test preparation". The test assertion was updated in commit `0341dde`; new exact-head run #50441368142 is pending at hand-off. PostgreSQL security and ClamAV jobs passed on the preceding head.
- Command Center acceptance tests and page are committed on this branch; CI will begin after the Draft PR is opened. Do not claim browser tests pass until the exact PR head run completes.
- Next: open Draft PR against `feat/orvania-author-project-contract-workflow`, review CI, refine failures, then extend the dashboard with hub-derived roadmap/task summaries only after confirming robust parsing and source-of-truth rules.


## 10. Expanded AI Agent Team, MX Reader and 3D experience (19 Dec 2026)

The canonical registry now contains 32 reusable agent profiles and 29 skill playbooks, including 10 new dedicated specialists: Payments & Commerce Engineer; Legal & Compliance Agent; Localization & Language Quality Agent; Brand & Cover Design Agent; MX Reader Experience Agent; Immersive Web & 3D Experience Agent; Publishing Integrations Agent; Community & Reviews Agent; Email & Lifecycle Marketing Agent; and Documentation & Knowledge Agent. Each profile maps to a dedicated skill with required inputs, outputs, acceptance criteria and guardrails. Existing Editorial & Manuscript Agent is extended to include proofreading/copy-editing QA, book blurbs, synopses, sample-chapter review and tone/continuity checks; existing customer-support, SEO, finance/royalties and publishing-operations roles are reused rather than duplicated.

**MX Reader prototype implemented:** `mx-reader.html` opens local EPUB and PDF files without uploading them. EPUB text chapters are parsed in-browser, with chapter navigation, Hindi/Devanagari text rendering, font-size/theme controls, local bookmarks, notes and reading progress. Imported chapter markup is sanitized; executable/embedded content is discarded. PDF uses the browser's built-in viewer. Current limitations: no cloud sync, DRM, purchases, offline entitlement, embedded EPUB images/audio, PDF page-level bookmarks or cross-device progress. This is an ORVANIA-branded feature, not an affiliation with a third-party product.

**3D prototype implemented:** `3d-book-preview-studio.html` already renders a CSS 3D book with front/spine/back/page block; this work adds direct pointer drag rotation and tilt while preserving keyboard-accessible range controls and reduced-motion support. The broader futuristic direction remains responsive 360-degree book previews, 3D covers, immersive editorial scenes and a virtual bookshelf. Progressive enhancement is mandatory: 2D fallback and no WebGL-only core navigation.

**Safety:** payment providers, legal documents, external integrations, email campaigns and community moderation remain planning/design only until separately approved. No live payments, paid services, legal sign-off or production changes are activated.

## Command Center Task Feed
The Command Center reads this owner-visible queue to show current work. GitHub PRs and CI remain the authoritative execution evidence.

- [complete] First Command Center exact-head CI run #50441643058 passed 3/3 jobs on `9f669dd`; later commits require a new exact-head run.
- [complete] PR #87 author-access regression CI passed all 3 jobs on exact head `0341dde` in run #50441368142.
- [complete] Exact-head CI run #50443253738 passed all 3 jobs on `6e0283a`: Playwright 310 passed / 2 skipped, PostgreSQL security passed, ClamAV EICAR passed.
- [blocked] Resolve stacked PR branch-divergence blockers (#88, #89 and #90) without force-push or history rewriting.
- [pending] Extend MX Reader with accessibility audit, EPUB navigation edge cases and PDF page-level progress after format/library review.
- [in progress] Homepage virtual bookshelf: CSS 3D shelf, catalogue search/filter integration, keyboard selection, responsive fallback and reduced-motion support; 360-degree cover preview remains a later phase.
- [pending] Complete private manuscript quarantine, storage authorization and cross-author security review using synthetic data and disposable environments only.

## 11. Latest hand-off — expanded agent team / Command Center
- PR #93 / branch `feat/orvania-command-center-dashboard`.
- Added 10 dedicated specialist skill playbooks and profiles; canonical registry now maps 29 skills to 32 profiles.
- Extended the existing Editorial & Manuscript skill/profile to cover proofreading, book blurbs, synopses, sample chapters and tone/continuity QA without creating a duplicate agent.
- Added `mx-reader.html`: local-only EPUB/PDF reader prototype with synthetic EPUB tests, chapter navigation, local bookmarks, notes and progress; no upload or account sync.
- Added pointer-driven 3D rotation to `3d-book-preview-studio.html`; keyboard range controls and reduced-motion support remain available.
- Linked the MX Reader from the Command Center and Reader Library; added dedicated Playwright suites for EPUB, PDF, sanitization and 3D interaction.
- Earlier expanded-registry run #50442360905 failed because its mocked registry omitted the two new specialist profiles; 300 other tests passed and both security jobs passed. Fixture corrected.
- Run #50442897987 passed 308 tests but exposed the missing reduced-motion rule in the 3D studio; the rule was added.
- Run #50443148671 passed all 3 jobs on `60d18d7` (310 Playwright passed / 2 skipped).
- Final exact-head run #50443253738 passed all 3 jobs on `6e0283a` after the Editorial & Manuscript content-QA update: 310 Playwright passed / 2 skipped, PostgreSQL security passed, ClamAV EICAR passed.
- No live payment, external email, third-party integration, legal publication, production data or deployment was enabled.
- Next: verify exact-head CI, then improve EPUB accessibility and 3D bookshelf/cover-preview experience.

| 2026-12-19 | Homepage virtual bookshelf / immersive discovery / #93 | Current coordinating session | `feat/orvania-command-center-dashboard` / `c8c396f` implementation, `858008d` tests | Added CSS 3D shelf, catalogue search/filter integration, keyboard selection, responsive fallback and reduced-motion support. Runs #50444011284 / #50444048234 / #50444064726 pending exact-head result. `index.html` overlaps with divergent PRs #88/#90 and requires conflict review. No production or database changes. |

## 12. Latest hand-off — homepage virtual bookshelf / immersive discovery
- PR #93 / branch `feat/orvania-command-center-dashboard`; base remains #87.
- Added a CSS-only perspective bookshelf around the existing homepage catalogue in `index.html`; book cards receive subtle 3D transforms, shelf depth and hover/focus/selection states. No WebGL or new dependency.
- Existing catalogue search and Fiction filter remain the source of truth; dynamic public catalogue cards are decorated as shelf volumes after safe DOM text construction.
- Keyboard-accessible Preview book buttons expose `aria-pressed`; mobile layout collapses to one column and reduced-motion disables transitions. The semantic book cards remain readable if CSS effects are unavailable.
- Added `tests/virtual-bookshelf.spec.js` with isolated empty Supabase configuration and a stubbed CDN SDK so CI does not query production catalogue data.
- Implementation commit: `c8c396f9456ea878f5b40d3582a171e45d45082b`; test isolation commit: `858008d0efd86a161a0a3c5385dc84c6bba482a1`; visible-card assertion fix: `2c73b2f209b629e32b64f97d691109e4219273cf`.
- Initial CI run #50444064726 failed 2 new assertions because Playwright counted hidden cards; 316 tests passed, and both security jobs plus ClamAV passed. The test now counts only visible cards in commit `2c73b2f209b629e32b64f97d691109e4219273cf`.
- Runs #50444011284 and #50444048234 were earlier snapshots; their failures are superseded by the corrected assertion. Run #50444315512 on `2c73b2f` is validating the corrected test and was in progress at last poll; no green result is claimed yet.
- `index.html` is also touched by divergent PRs #88 and #90; review the overlap and reconcile branch history before any integration. No merge or deployment.
- Next: obtain exact-head Playwright/PostgreSQL/ClamAV results, resolve any failures, then consider a separate 360-degree cover preview without adding a paid or heavy runtime.


## 13. Phase 1 — Living Library home hero / future-platform prompt
- Scope: one page/module per delivery; this turn starts Phase 1 with the public homepage hero and progressive design layer. Author authentication and database/RLS remain separate modules and stay disabled until isolated security validation.
- Applied ORVANIA project rules: preserve existing static HTML/CSS/JS, reuse the ivory/navy/gold design tokens, no new runtime dependency, no paid service, no production database/config changes, and maintain a non-3D content path.
- Added a CSS-only spatial scene to `index.html`: three decorative orbit book volumes, a perspective ring, layered lighting, subtle ambient float and featured-cover depth. Existing hero copy, catalogue and CTAs remain unchanged. Decorative orbit cards are hidden from assistive technology; mobile hides the top orbit volume and scales the side volumes; reduced-motion disables animation.
- Added `tests/living-library-hero.spec.js` covering scene visibility, three orbit volumes, decorative semantics, reduced-motion and 360px mobile overflow. Test-first commit: `67411cf33be7b899e3ac5df443e595c257d0fafd`; implementation commit: `20e2b55b0048563f7daf6c20dfcfde401640c69e`.
- Test-first run #50444845062 on the test-only commit was in progress at last check. Exact implementation-head run #50444885110 on `20e2b55` was queued/running at last check; do not claim pass until it completes. Previous exact-head run #50444406167 on `1a59c3e` passed all 3 jobs (Playwright, PostgreSQL security, ClamAV EICAR).
- Architecture decision: do not migrate the currently working multi-page static site to Next.js/Vercel in one cutover. First complete feature/route parity and an isolated auth/RLS design; adopt server-rendered routes only where server-side sessions, protected content and AI endpoints require them. WebGPU/Three.js stays optional/lazy and is not a dependency of navigation, reading or checkout.
- Security boundaries: production Supabase config remains unchanged; author auth config remains disabled; no AI keys, private book files, payments, uploads, or personal data were added. Anti-copy protections are deterrence, not guarantees; client-visible content can still be captured. Any watermark must use a pseudonymous transaction/session token, not raw account identifiers.
- Next: confirm exact-head CI; then implement the design-token layer as a shared module and separately plan author Auth + RLS against the disposable project only. No merge/deploy.

## 14. ORVANIA AUTO-ROUTER v1.0.0 — free-first resource management
- Existing canonical skill reused: `.agents/skills/devops-maintenance/SKILL.md`; TDD guidance loaded for the config validator. No new skill or paid tool was created.
- Added root `routing.json` with task classification, free-first priority, retry-once/fallback rules, 80% verified-quota switch, high-risk disagreement stop, explicit paid-service approval gate, and secret-safe logging rules.
- Added `scripts/check-auto-router-config.mjs` and `npm run check:auto-router`; website CI now validates the routing policy.
- Added `.github/dependabot.yml` for weekly npm and GitHub Actions dependency update PRs. These PRs still require review; no auto-merge enabled.
- Added `docs/AUTO-ROUTER-DAILY-MAINTENANCE.md` and `docs/AUTO-ROUTER-QUOTA-LEDGER.md`; linked both from `docs/AGENT-MAINTENANCE-RUNBOOK.md`.
- Free-first resources: existing repository skills/scripts; GitHub Actions; Node.js/npm; Playwright; ephemeral PostgreSQL; ClamAV EICAR CI; disposable Supabase test project; Dependabot. Lighthouse/accessibility CLI and local LLM are candidates only, not confirmed installed or connected.
- Actual AI token quotas, ChatGPT usage, GitHub Actions remaining minutes, Supabase free-tier usage and actual service charges are not available through the current repository tools. Ledger marks these NOT AVAILABLE / NOT MEASURED; no fabricated quota or savings.
- The daily checklist is a runbook, not an always-on service. Daily uptime, production error logs, provider backup verification, restore automation and production alerts are not configured/verified. No scheduled daily workflow was enabled because no approved health endpoint, backup-status integration or alert destination is defined.
- Paid services remain blocked; no account/rate-limit evasion; no production config/data change; no merge or deployment.
- Configuration validator was added to the PR CI workflow. Await exact-head run before claiming its result.


## 15. Verified latest CI and active work — 19 Dec 2026
- PR #93 exact head: `0e1cabc271762f3af8c9caab4d150cbc3c8921cc`; GitHub reports open, Draft and mergeable. No merge/deployment.
- Exact-head workflow run [#50445322015](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50445322015) completed successfully. All three jobs passed: website/registry/AUTO-ROUTER/Edge Function/Playwright tests; author enquiry, author identity, private storage, quarantine, milestones, admin controls and rate-limit checks on ephemeral PostgreSQL; disposable ClamAV EICAR integration.
- This run supersedes the earlier pending status recorded in sections 13–14. The test suite passed on the exact PR head; do not infer production readiness from CI.
- Production remains untouched; author auth config and live author intake remain disabled; no secrets, paid services, merge or deployment.

| 2026-12-19 | Homepage bilingual metadata accessibility / #93 | Current coordinating session | `feat/orvania-command-center-dashboard` / starting from `0e1cabc271762f3af8c9caab4d150cbc3c8921cc` | Active: add Hindi/English document title and meta description synchronization to the existing language toggle; write Playwright regression tests first. Only `index.html`, `tests/public-site.spec.js` and this hub are in scope. No production/data changes. |


## 16. Bilingual metadata and mobile navigation verification — 19 Dec 2026
- Latest branch head: `0bf057c09d6a7fab64a6d78d5e8546c9f53bb790`; PR #93 remains open, Draft and mergeable. No merge or deployment.
- `index.html`: language switch now synchronizes the document title and meta description with the selected Hindi/English language, in addition to visible page copy and the document `lang` attribute.
- `tests/public-site.spec.js`: added bidirectional language/metadata regression coverage and extended the mobile navigation test to verify Escape closes the menu, resets `aria-expanded` and restores the “Open menu” label.
- Exact-head workflow run [#50445837889](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50445837889) is queued for head `0bf057c`; not yet green. Earlier exact implementation run [#50445699812](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50445699812) on `a8024c1` completed the PostgreSQL security and ClamAV jobs successfully; website Playwright job was still running at last check.
- Previous exact-head run [#50445322015](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50445322015) on `0e1cabc` passed all three jobs; this does not validate later commits.
- No production code/config/data, credentials, DNS, paid service, author private data, or live submission flow changed. PR remains Draft.

| 2026-12-19 | Hindi/English metadata + mobile-menu Escape regression | Current coordinating session | `feat/orvania-command-center-dashboard` / `0bf057c09d6a7fab64a6d78d5e8546c9f53bb790` | Implemented; exact-head CI #50445837889 queued. Next: wait for full Playwright/security/ClamAV result, fix any failure, then continue public-site accessibility and responsive checks. |


## 17. Parallel Orchestrator v1 — 19 Dec 2026
- Added Draft PR [#94](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/94), branch `agent/command-center/orchestrator-v1`, based on the current Command Center branch.
- New files: `docs/ORVANIA-PARALLEL-ORCHESTRATION.md`, `config/orvania-parallel-task-board.json`, `config/orvania-resource-locks.json`.
- Task board contains 8 bounded tasks; initial lock ledger contains 13 resource records. Both JSON files parsed successfully; task statuses and required lock fields validated.
- Live PR changed-file checks identified shared-file conflicts: `index.html` and `tests/public-site.spec.js` across PRs #87/#88/#90/#91/#93; `.github/workflows/playwright.yml` across #92/#93; `tests/author-project-contract-workflow.spec.js` across #87/#89; and `author-dashboard.html` across #87/#88. These resources are write-frozen for integrator reconciliation.
- PR #90 SEO assets, PR #92 isolated SQL migration/test files and PR #89 payments architecture document have distinct review-only ownership for parallel review. Their shared files remain excluded from those review scopes.
- This is a coordination ledger, not an atomic distributed lock service. It does not prove that autonomous background agents are running. Only tool-supported work actually performed will be reported as executed.
- No application code, production database, DNS, credentials, paid service or live workflow was changed. PR #94 is Draft; no merge/deployment.

| 2026-12-19 | Parallel orchestration protocol and lock registry | command-center-orchestrator | `agent/command-center/orchestrator-v1` | Draft PR #94 created. Next: validate task plan, finish PR #93 exact-head CI, perform read-only reviews of PRs #90/#92/#89, then integrate contested files sequentially. |


## 18. Parallel review findings and Playwright failure triage — 19 Dec 2026
- PR #93 workflow [#50445837889](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50445837889) completed with Playwright failure: 324 passed, 2 failed, 2 skipped; PostgreSQL security/migration and ClamAV jobs passed. Both failures were the same Hindi meta-description assertion on desktop/mobile; the configured Hindi description was correct but the expected regex used different wording.
- Integrator corrected only the assertion in `tests/public-site.spec.js` on PR #93, commit `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91`. Exact-head rerun pending. Shared test file remains write-frozen for all non-integrator tasks.
- Parallel read-only reviews of PRs #90, #92 and #89 were performed. PR90 has documented contrast/static checks but full manual WCAG and Nu HTML validation remain open; crawler policy requires owner approval; homepage/tests overlap PR93. PR92 migration design pins SECURITY DEFINER search_path, revokes anon/PUBLIC execution and preserves authenticated access; final sign-off waits for exact-head CI/schema compatibility; workflow YAML overlaps PR93. PR89 is architecture-only with no live provider; its currency formatting test edit overlaps PR87 and needs owner review.
- These were coordinator-led read-only inspections, not separate autonomous agents. No PR90/#92/#89 branch files were modified.
- PR #94 adds the protocol, 9-task board and 16-resource lock registry. JSON parsing/status/required-lock checks passed. PR #94 remains Draft; no merge/deploy.


## 19. Owner-facing parallel review hand-offs — 19 Dec 2026
- Posted read-only review findings to PR #90 (comment 7861215921): AI crawler policy needs owner approval; full manual WCAG and HTML validation remain open; shared homepage/test files stay frozen.
- Posted read-only security findings to PR #92 (comment 7861216278): migration has useful least-privilege controls, but add authenticated non-admin/admin runtime policy tests before security sign-off; verify parent schema/helper signatures. Workflow remains integrator-owned.
- Posted architecture findings to PR #89 (comment 7861216613): keep jurisdiction-specific legal/accounting gates; confirm currency formatting/rounding expectation with PR #87 owner because the author workflow test is shared.
- Updated task board with findings and comment IDs. No PR #89/#90/#92 files were modified.
- Latest observed PR #93 run #50446135365: PostgreSQL security and ClamAV jobs passed; Playwright remained in progress. PR #94 run #50446169327: same two jobs passed; Playwright remained in progress. Recheck exact-head jobs before any green status claim.


## 20. Exact-head QA and current orchestration CI — 19 Dec 2026
- PR #93 exact-head workflow [#50446135365](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446135365) on commit `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91` completed successfully: Playwright, ephemeral PostgreSQL security/migration and disposable ClamAV EICAR all passed. The Hindi metadata assertion fix is therefore verified on the exact PR93 head.
- PR #94 earlier workflow [#50446169327](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446169327) passed all three jobs on `ce1bc396`; however, the current PR94 head is `bcb6f80454014d326218c86babfcff5bfc6caf8b`, for which exact-head workflow [#50446320045](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446320045) is still running. PostgreSQL job passed; Playwright and ClamAV were in progress at last check.
- PR #93 and PR #94 are both still Draft. GitHub currently reports both mergeable; this does not authorize merge. PR #94 remains stacked on the Command Center branch and must preserve dependency order.
- Task board marks QA-PR93-001 and QA-PR93-FIX-001 done based on the exact-head successful run. Shared homepage, tests and workflow locks remain frozen for integrator-only reconciliation; no other PR branch was changed.
- Security boundary unchanged: no production database, DNS, secrets, paid services, author intake, payment activation, merge or deployment.


## 21. Dependency-aware PR integration queue — 19 Dec 2026
- Added `docs/ORVANIA-PR-INTEGRATION-QUEUE.md` in commit `cbd1d501f7fadbdcb15d36daf64cef2038d41bb0`.
- Re-queried live PR #87–#93 metadata and exact changed-file lists. Document records dependency graph (#87 parent; #88/#89/#90/#93 children; #91/#92 children of #90; #94 stacked on #93), current GitHub mergeability snapshot, and exact shared-file clash matrix.
- Identified #88 as non-mergeable and requiring its owner to repair/reconcile; #89 currency test belongs to #87 owner; #90 manual WCAG/crawler approval remains open; #92 needs authenticated runtime authorization matrix/schema compatibility; #91 must follow #90; #92/#93 workflow edits require integrator reconciliation.
- No PR branches were modified, no shared application file was edited, and no merge/rebase/force-push/deployment was performed. Added INT-QUEUE-001 to task board and released its single-file lock after commit.


## 22. Shared-file owner hand-offs — 19 Dec 2026
- PR #88 comment 7861255194: requested owner-led resolution of its non-mergeable mobile interaction delta on its own branch; no force-push or edits by integrator.
- PR #91 comment 7861255541: requested tablet overflow work remain isolated pending integrator-owned homepage/test reconciliation and exact-head responsive/keyboard evidence.
- PR #87 comment 7861255927: confirmed originating ownership for author dashboard and author-project contract test changes; PR #88/#89 changes should arrive through owner-approved hand-offs.
- Updated task board evidence. No source branch was modified. Shared resources remain write-frozen; all PRs remain Draft.


## 23. Exact-head validation of PR #94 — 19 Dec 2026
- PR #93 remains open, Draft and GitHub-reported mergeable. Its exact-head workflow #50446135365 on `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91` completed successfully across Playwright, ephemeral PostgreSQL security/migration checks and disposable ClamAV EICAR integration.
- PR #94 remains open, Draft and GitHub-reported mergeable. Current head: `f19574fe323cbb3c697edcabe48f425bc303f7b2`; exact-head workflow [#50446638891](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50446638891) completed successfully. GitHub reports the website test workflow green; this run contains the consolidated website/CI test workflow.
- Earlier PR94 status notes referring to `bcb6f804`, `4ec1c4a` or pending run #50446562243 are historical and superseded by the exact-head evidence above.
- PR #94's current branch is reported mergeable against its configured base. This is not merge approval; both PRs remain Draft and unmerged.
- Orchestrator and Release Auditor profiles/skills were read from the repository registry. No specialist background workers are claimed to be running.
- No production database, DNS, credentials, paid services, author intake, payments, deployment or merge was touched.

| 2026-12-19 | PR #94 exact-head CI verification | command-center-orchestrator | `agent/command-center/orchestrator-v1` / `f19574fe` | Exact-head workflow #50446638891 successful; PR #93 exact-head workflow #50446135365 successful. Next: proceed with one-owner-at-a-time integration planning; shared files remain frozen pending owner hand-offs. |


## 24. Full backlog sweep — legacy PRs and current work (19 Dec 2026)
- The user clarified that prior work must be completed alongside new work. The integrator therefore refreshed exact-head GitHub Actions runs for PR #80–#94 and branch topology for #88.
- PR #80–#93: each current head has a completed successful ORVANIA Website Tests workflow. This is CI evidence only; all PRs remain Draft and no merge is authorized.
- PR #94 current head `bc78214c6d3fae4ac6e39da19b147ffe60e93eb1`: exact-head run [#50447492253](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50447492253) — PostgreSQL security/migration and disposable ClamAV jobs passed; Playwright test job remains in progress.
- PR #88 compare against PR #87 base: 13 commits ahead, 17 behind, diverged. It modifies four shared paths: `author-dashboard.html`, `index.html`, `tests/author-project-contract-workflow.spec.js`, and `tests/public-site.spec.js`. Its last exact-head test run passed (292 passed, 2 skipped), but the branch must be reconciled with explicit owner hand-off; no force-push/rebase/copying of patches was performed.
- PR #89/#90/#92 reviews remain open despite green CI. Required follow-ups: #89 currency rounding hand-off; #90 manual WCAG and owner decision on crawler policy; #92 authenticated non-admin/admin runtime policy matrix and parent schema compatibility.
- Updated the integration queue and task board with the full sweep and blockers. No production changes, merge, deployment, paid services or live workflows activated.

| 2026-12-19 | Full backlog CI sweep | command-center-integrator | PR #80–#94 | Exact-head runs #80–#93 green; PR #94 partial pending Playwright; PR #88 divergence explicitly tracked. |


## 25. Full historical backlog audit — PR #1 through #94 (19 Dec 2026)
- User requested that previous work be completed together with new development. The audit therefore expanded from #80–#94 to every open Draft PR returned by GitHub (#1–#94, including gaps where no PR exists).
- Added [docs/ORVANIA-FULL-BACKLOG-AUDIT.md](docs/ORVANIA-FULL-BACKLOG-AUDIT.md) with exact-head CI evidence, workstream grouping, stale/diverged branch comparisons and ordered follow-ups.
- Exact-head CI status: PR #1–#93 runs are mostly green; exceptions include PR #59 (30 passed, 6 failed), and no run found for #10, #12, #37, #39, #43 and #71. PR #94 previous head `bc78214c` passed all 3 jobs; latest head `111d692` has run #50447731129 queued.
- Branch divergence tracked: #1 (126 ahead / 45 behind), #32 (15/17), #43 (23/43), #45 (5/11), #56 (12/45), #88 (13/17). These are not safe to integrate by blind merge/cherry-pick. #88 also touches four shared files.
- PR #59 exact-head failure logs show pointer interception from the homepage authors section/enquiry textarea. A review comment was posted to PR #59 (comment #7861440818) requesting owner-controlled reconciliation with the later verified PR #88 fix; no contested source file was edited.
- All PRs remain Draft. No merge, deploy, production database/DNS/secrets, live author intake, payment, payout, distribution or email activation occurred.

| 2026-12-19 | Historical backlog sweep #1–#94 | command-center-integrator | PRs #1–#94 | Full audit recorded; PR59 and six diverged branches tracked as blockers; PR94 latest exact-head CI queued. |


## 26. Legacy architecture and editorial-studio reviews (19 Dec 2026)
- Completed read-only reviews of PR #10, #12, #37, #39 and #71; posted precise owner hand-offs.
- PR #10: author identity mapping must be DB-enforced and child/project ownership protected by composite constraints before implementation; manuscript upload stays blocked until identity/RLS Slice A passes.
- PR #12: add explicit legacy DOC macro/embedded-object parser tests, upload-capability expiry/replay tests and quarantine denial checks through both Storage and application download routes.
- PR #37: QA agent policy is acceptable as a draft, but the existence of an agent profile does not prove execution; require dated verdict artifacts.
- PR #39: specialist specs are acceptable planning material; require canonical versioned contracts and cross-workstream contract tests before implementation.
- PR #71: exact-head CI evidence is missing for `490e817`; owner requested to attach Playwright evidence. Keep browser-only/no-upload boundary.
- PR #94 current head `57981e0`: ClamAV and PostgreSQL security jobs pass; Playwright remains in progress.

| 2026-12-19 | Architecture/editorial review | command-center-integrator | PR #10/#12/#37/#39/#71 | Five owner comments posted; no source code or production settings changed. |


## 27. PR #94 latest exact-head CI refresh (19 Dec 2026)
- Latest PR #94 head: `2e0fae43c5820828b30cfa366cefa62bcc5b2baa`; GitHub reports Draft and mergeable against the command-center dashboard base.
- Exact-head workflow [#50448198222](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448198222) is active. At the latest check, Playwright, disposable ClamAV EICAR and PostgreSQL migration/security jobs were all in progress. Earlier head run evidence is not substituted for this latest SHA.
- PR #94 branch compares as 30 commits ahead / 1 behind; no force-push, rebase, merge or deployment performed.

| 2026-12-19 | PR94 latest exact-head CI refresh | command-center-integrator | `2e0fae43` | Workflow #50448198222 active; all three jobs in progress. |


## 28. Public enquiry anti-abuse P1 and PR94 exact-head QA completion (19 Dec 2026)
- PR #43 P1: honeypot requests currently return 202 before trusted-IP extraction and atomic per-IP rate-limit consumption. This lets repeated honeypot requests bypass the existing quota. Owner hand-off [#7861519539](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/43#issuecomment-7861519539) requests rate-limit-before-honeypot ordering plus no-insert/quota regression tests. Exact-route IP provenance remains a separate release gate; PR #43 remains blocked.
- PR #45 anti-abuse review independently records this P1 and correctly distinguishes Origin allowlisting from authentication. Its document is review guidance, not a runtime remediation.
- PR #94 exact head `eb2ea0efd37f3fe382b7e014389381dc6d392756` passed workflow [#50448273127](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448273127): Playwright, disposable ClamAV EICAR, and PostgreSQL enquiry-migration security jobs all succeeded. The QA task is marked done for that exact SHA only; later commits must be revalidated.
- PR #59/#88 owners received explicit integration hand-off comments. Shared homepage and public-site tests remain untouched by this coordinator.

| 2026-12-19 | PR43 honeypot rate-limit bypass finding | command-center-integrator | PR #43 / #45 | P1 owner comment posted; implementation and regression test remain blocked pending branch ownership. |
| 2026-12-19 | PR94 exact-head QA | command-center-integrator | `eb2ea0e` / run #50448273127 | All three jobs passed; evidence recorded for this SHA only. |


## 29. Isometric Virtual Agent Office — Draft PR #120 (19 Dec 2026)

- Created Draft PR [#120](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/120), branch `feat/orvania-virtual-agent-office`, stacked on PR #117 / `feat/orvania-agent-performance-summary`. Preserve the existing dependency chain #117 → #116 → #115 → #114 → #113 → #112 → #111 → #110 → #109 → #108 → #94 → #93.
- Added `virtual-agent-office.html`: responsive isometric-style department floor, clickable Agent desks, department/activity filters, Agent detail view, task board, runtime health and latest recorded activity. Added a navigation link from `agent-office.html`.
- Added `tests/virtual-agent-office.spec.js` for disabled-by-default behavior, Owner-only access, directory/task rendering, activity evidence, department filtering and unassigned task attribution.
- The UI reuses the existing feature flag, Supabase Auth, Owner RPC and JWT/RLS-scoped Agent Office API. It does not create a second Agent registry, run workers, execute tools, create tasks or issue credentials.
- Truthfulness rule: only a verified Agent with a healthy runtime-health record is labelled Connected; stale records are labelled Stale heartbeat; missing verification/health evidence is Not connected. A task without an Agent ID remains Unassigned.
- Automatic refresh is on-demand and every 30 seconds while the page is visible. This is polling of recorded API data, not a real-time event stream or proof of autonomous execution.
- Feature flag remains disabled by default. No production Supabase deployment/configuration, secrets, credentials, author/customer data, DNS, payments or distribution changed.
- Exact-head workflow passed for PR head `4452a6cc2009a282dc86050b9a45b1d4270005c2`: [run #50493197796](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50493197796). The main test job (including Playwright desktop/mobile projects, Edge Function type checks and Agent Office/runtime security contracts), Author enquiry migration security checks and disposable ClamAV EICAR integration all completed successfully. Automated CI is not a substitute for an Owner visual review on staging.
- Next: review exact-head CI, fix any failures, inspect desktop/mobile/keyboard/accessibility behavior, then request owner review. Do not merge or deploy automatically.
