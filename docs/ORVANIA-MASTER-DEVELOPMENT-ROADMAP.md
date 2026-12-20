# ORVANIA PUBLISHING — Master Website Development Roadmap

**Version:** 1.0  
**Date:** 2026-12-16  
**Repository:** https://github.com/mkguptaapl-pixel/ink-and-horizon  
**Product:** ORVANIA PUBLISHING — Where Every Story Begins

## 1. Product direction

Build the existing website into an author-first publishing platform and reader-facing book destination for India and international markets. The platform will support print, eBook, audiobook and video-book workflows over time.

The differentiator is an integrated, transparent author business workspace plus useful reader discovery and access services—not a claim that every individual feature is unique to ORVANIA.

## 2. Current repository baseline (verified 2026-12-16)

- Default development branch is `main`; existing public entry point is root `index.html`.
- `index.html` already presents ORVANIA branding and public publishing/book discovery content.
- `supabase-config.js` contains the browser-safe Supabase project URL and publishable key. Never add a service-role key or AI provider secret to browser files.
- The repository has a Playwright workflow and public-site tests in the Phase 1 pull request.
- Open development issues #2–#9 define coordinator, UX, frontend, backend/security, AI, publishing operations, QA/DevSecOps and integration workstreams.
- Open PR #1 is the Phase 1 English-only public-site baseline.
- Open Phase 2 PRs #10–#23 cover author portal, manuscript storage/workflow, isolation tests and a quarantine-first processing/control-plane prototype. These PRs are not assumed merged or production-ready.
- Several open PRs touch shared files such as `.github/workflows/playwright.yml` and `author-portal.html`. Integration must sequence these changes to avoid conflicts.
- Existing Supabase authentication, RLS and production data must be treated as protected until audited.

## 3. Non-negotiable rules

1. Preserve existing working public pages, authentication, Supabase records, RLS policies and deployment configuration.
2. Work on feature branches and use small pull requests. Do not commit feature work directly to `main`.
3. Do not merge PRs, deploy, change production data or run destructive migrations without owner approval.
4. Never expose service-role keys, payment secrets, storage secrets or AI provider credentials in frontend code, Git history, issues or logs.
5. Enforce author-level tenant isolation for every manuscript, book, order, asset, sales and royalty record.
6. Manuscript processing is private-by-default and quarantine-first. Untrusted files must not be executed or trusted as instructions.
7. AI output is advisory. Manuscript edits require explicit author approval. No unlimited/free AI usage promise; use quotas, metering and cost limits.
8. Show loading, empty, error, success and unavailable states. Never simulate a backend action or claim an integration exists before it is connected and tested.
9. Keep public website UI English-only for the current Phase 1 baseline. Hindi and other language editions are a later, explicit product phase.
10. Every delivery must include changed files, acceptance criteria, exact tests run/results, security impact, risks and rollback notes where applicable.

## 4. Product modules and scope

### A. Public website and trust
- Home, About, Books/Catalogue, Authors, Publishing Services, Packages/Pricing, How It Works, FAQs, Contact and legal pages.
- Responsive, accessible design and clear calls to action.
- Transparent package inclusions, exclusions, timelines, optional charges and refund/cancellation terms.
- No guaranteed sales, bestseller status, media coverage or unverified distribution claims.
- Public enquiry form with clear privacy notice. Manuscript upload is not advertised as available until secure storage and processing are live.

### B. Secure author portal
- Sign up/sign in, email verification, password recovery and secure sessions.
- Author profile and account settings.
- Manuscript submission, private file storage, status tracking and author-controlled downloads/deletion subject to legal retention.
- Service/package enquiries and order history.
- Notifications and support requests.
- Author can access only their own data.

### C. Manuscript intelligence
- Secure upload, quarantine, file validation and bounded processing jobs.
- Manuscript readiness report: structure, grammar signals, consistency, pacing, metadata and formatting checks.
- Findings are suggestions, not automatic changes.
- Author can accept/reject individual suggestions and retain original versions.
- Human editorial review option.
- No promise of definitive plagiarism/copyright clearance from an AI similarity scan.

### D. Publishing operations
- Transparent publishing packages and service catalogue.
- Book specification builder: trim size, page count, paper, colour, binding and finish.
- Print-cost estimator with assumptions clearly identified; supplier quotes must be verified.
- ISBN/edition metadata workflow and proof approval.
- Print order, fulfilment, shipment, return and damaged-copy status when provider integrations are verified.
- Book-wise cost, sales and royalty statements with gross sales, fees, printing, shipping, taxes, deductions and net payable.

### E. Cover and production studio
- Cover brief and concept generation workflow.
- Author approval and revision history.
- Print-ready export checks and specification validation.
- eBook cover and 3D preview.
- Do not claim professional print readiness until technical preflight is passed.

### F. Reader experience
- Public searchable catalogue with accurate format, language, price and availability.
- Book transparency card: genre, length, language, reading level and content notes where supplied/verified.
- Reader account and purchased digital library only after lawful digital fulfilment/licensing is implemented.
- Protected website-only reader for eBooks, audiobooks and video books; readers may keep encrypted offline copies in ORVANIA's website/PWA storage, but must not receive reusable plaintext EPUB/PDF/MP3/M4B/MP4 files.
- Enforce per-reader entitlements, device registration, expiring offline licences, revocation and online-only fallback where browser/device DRM is unsupported.
- See [Protected Digital Library & Website-Only Reader requirements](./ORVANIA-DIGITAL-READER-DRM-REQUIREMENTS.md).
- Reviews with clear moderation and verified-purchase indicators where purchase evidence exists.
- Reading clubs, author Q&A and recommendations as later modules.
- Accessibility metadata and EPUB/accessibility testing as a specialist service.

### G. AI Studio and media
- Provider-neutral AI service layer with server-side credentials.
- Manuscript diagnostics first; then metadata, marketing copy and cover concepts.
- Per-author quotas, credits, budget alerts, bounded queues, retries, timeouts and usage logs.
- Audiobook/video workflows only after rights, consent, voice licensing, quality control and cost model are defined.
- Human approval before publication or external distribution.

### H. Growth and differentiated services (later releases)
- Book Rescue & Relaunch audit for underperforming published books.
- Author Business Office: expenses, invoices, book-wise profit/loss and royalty reconciliation.
- Global Rights Exchange for translation/audio/adaptation rights, with verified parties and legal contracts.
- Book Discovery Intelligence and reader transparency.
- Adopt a Library / institutional procurement programme.
- Accessible Book Certification and accessibility audit.
- Author mentorship and creative collaboration marketplace.
- Preorders/crowdfunding only after payment, refunds, tax and fulfilment controls are implemented.

## 5. Sequenced delivery plan

### Phase 0 — Stabilise and establish the baseline (NOW)
**Goal:** Make the existing project safe to extend.

Tasks:
- Review current `main`, public site, Supabase configuration and deployment settings.
- Review PR #1 and its CI failures; fix the actual failing checks on its branch.
- Confirm public-site Playwright coverage on desktop and mobile.
- Record current auth behaviour and existing Supabase tables/RLS read-only.
- Resolve the current admin sign-in issue without weakening authentication.
- Confirm GitHub Pages/deployment target and live URL before claiming production availability.
- Establish a release checklist and protect main.

Acceptance:
- Phase 1 PR checks pass with evidence.
- Existing public pages and navigation work.
- No regression in existing login or Supabase configuration.
- Deployment is verified from the intended branch and path.
- Owner explicitly approves merge/release.

### Phase 1 — Public website and conversion foundation
**Goal:** Make the public site clear, credible and conversion-ready.

Tasks:
- Finalise English-only public UX and responsive design.
- Complete publishing services, packages, process, FAQs and legal/trust content.
- Make contact/enquiry behaviour explicit and functional.
- Add analytics only with appropriate privacy notice/consent.
- Add accessibility and performance checks.

Acceptance:
- No broken links or dead CTAs.
- Mobile and desktop checks pass.
- Pricing and service claims are accurate and transparent.
- Forms provide clear success/error behaviour.

### Phase 2 — Secure author portal and manuscript intake
**Goal:** Let authors submit and manage work safely.

Tasks:
- Review and sequence PRs #10–#23; do not merge them as a batch.
- Complete authentication/session hardening and author profile.
- Approve schema and RLS matrix before applying migrations.
- Implement private storage, quarantine, file validation and author-scoped access.
- Integrate manuscript workflow UI with real backend states.
- Complete cross-author access tests and storage permission tests.

Acceptance:
- Author A cannot read, alter or download Author B's records/files.
- No public manuscript URLs or secret credentials.
- Upload errors, processing states and deletion/retention are handled safely.
- Security tests run against isolated fixtures and pass.

### Phase 3 — Publishing services, packages and royalty ledger
**Goal:** Turn enquiries into transparent, trackable publishing work.

Tasks:
- Publish package comparison and service catalogue.
- Implement enquiry/quote/order workflow.
- Add print specification and cost estimator.
- Define payment ledger and refund handling before enabling checkout.
- Implement royalty calculation and statement audit trail.

Acceptance:
- Every charge and deduction is itemised.
- Calculations have unit tests and example reconciliation.
- No payment is marked successful without provider confirmation.
- No royalty is promised without a defined contract and sales source.

### Phase 4 — Manuscript AI and editorial workspace
**Goal:** Provide useful, cost-controlled manuscript assistance.

Tasks:
- Secure processing worker and job queue.
- Manuscript readiness score and chapter-level findings.
- Versioned reports and author acceptance/rejection.
- AI quotas, credit ledger, cost and failure reporting.
- Human editor handoff.

Acceptance:
- AI never overwrites the original manuscript.
- Author approval is required for changes.
- Job retries/timeouts and cost limits are tested.
- Sensitive manuscript content is not used for model training without explicit valid consent.

### Phase 5 — Cover studio and book production
**Goal:** Prepare books for production with author control.

Tasks:
- Cover brief, concepts, revisions and approval.
- Print/eBook specification validation.
- 3D book preview.
- Proof upload and approval.
- Production job tracking.

Acceptance:
- Correct trim/bleed/spine calculations are validated.
- Print-ready files pass preflight or are clearly marked as needing correction.
- Final approval is recorded.

### Phase 6 — Reader marketplace and protected digital library
**Goal:** Create a useful reader destination with website-only access to protected digital editions.

Tasks:
- Searchable catalogue and filters.
- Accurate book transparency cards.
- Secure purchase/fulfilment integration.
- Reader library and lawful access management.
- Implement the protected ORVANIA web/PWA reader for eBook, audiobook and video-book editions.
- Keep offline content encrypted in origin-managed storage; do not expose normal source files or public master URLs.
- Add entitlement/licence service, device limits, offline lease renewal, revocation and audit logging.
- Gate offline audio/video by real browser/device DRM capability; use online-only playback where secure offline DRM is unavailable.
- Test that protected content cannot be opened as a normal file in external reader/media apps.
- Review integrity and moderation.
- Accessibility metadata and accessible reading support.

Acceptance:
- Catalogue data is accurate and availability is not fabricated.
- Purchase and access rights are enforced.
- Refunds and account support are defined.
- Reader data is protected.

### Phase 7 — Audio, video and global rights
**Goal:** Expand each title into additional formats and markets.

Tasks:
- Audiobook production and quality review.
- Video-book / cinematic trailer production.
- Translation workflow and human review.
- Rights availability, licensing proposals and contracts.
- Verified distribution integrations.

Acceptance:
- Rights and voice permissions are recorded.
- Cost and author revenue share are transparent.
- No distribution channel is advertised before integration is verified.

### Phase 8 — Growth ecosystem
**Goal:** Add recurring value and defensible services.

Tasks:
- Book Rescue & Relaunch.
- Author Business Office.
- Book Discovery Intelligence.
- Adopt a Library.
- Accessible Book Certification.
- Author mentorship/collaboration marketplace.
- Reader clubs, Ask the Author and rewards.

Acceptance:
- Validate willingness to pay with authors/readers/institutions before building each marketplace.
- Measure repeat use, conversion, retention and contribution margin.
- Launch one validated service at a time.

## 6. Current GitHub workstream map

| Issue | Workstream | Required output |
|---|---|---|
| #2 | Coordinator | Milestones, dependencies, risks, status |
| #3 | UX | Sitemap, journeys, UX spec and acceptance criteria |
| #4 | Frontend | Reusable responsive UI and dashboard |
| #5 | Backend/security | Data model, RLS matrix, threat model, migrations |
| #6 | AI platform | Provider abstraction, queue, quotas, cost controls |
| #7 | Publishing operations | Packages, print workflow, costing, royalties |
| #8 | QA/DevSecOps | Test matrix, CI gates, release assurance |
| #9 | Integration | API contracts, end-to-end flow, release checklist |

## 7. Pull request integration policy

- Keep PR #1 as the isolated Phase 1 public-site baseline until its checks pass and the owner approves it.
- Review Phase 2 PRs individually in dependency order: architecture/security contract → storage and schema → author auth/portal → workflow UI → worker gateway/control plane → isolated integration tests.
- Do not merge multiple PRs that modify the same workflow or UI file without an integration owner resolving the combined diff.
- Prefer one authoritative migration per domain and explicit migration ordering.
- A prototype or draft migration is not production-ready merely because its tests pass.
- Every merged feature must have a rollback or disablement plan.

## 8. Release gates

A release is blocked by any of the following:
- Critical/high security vulnerability without an approved mitigation.
- Cross-author data or file access.
- Data loss, corrupted manuscript or unauthorised overwrite.
- Broken authentication or admin privilege escalation.
- Incorrect payment, refund or royalty calculation.
- Failed required CI or unverified deployment.
- Unclear copyright, licensing or consent for published content.

Release evidence must include commit/PR, CI run, test report, migration version, security review, deployment URL and rollback procedure.

## 9. Immediate next sprint

1. Audit PR #1 and its failed CI job; fix the actual test failure and rerun.
2. Confirm current deployment settings and verify the public site.
3. Resolve admin sign-in through diagnosis, not by bypassing auth.
4. Review PRs #10–#23 and classify each as design/specification, prototype, test or production candidate.
5. Complete the UX spec, backend security/RLS design and QA strategy before connecting more UI to production data.
6. Publish a dependency-ordered PR merge plan and keep all other work on feature branches.

**Definition of done:** A feature is complete only when its UI, backend contract, permissions, error states, tests, documentation and release evidence agree. A roadmap entry or prototype alone is not a completed product feature.
