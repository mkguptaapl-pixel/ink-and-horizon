# ORVANIA PUBLISHING — Screen & Feature Inventory

**Baseline reviewed:** 2026-12-20  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Scope:** Read-only inspection of `main`; no application code, database, DNS, hosting or production changes.

## 1. Executive finding

The repository is an established static HTML/CSS/JavaScript prototype with useful publishing tools and a Playwright suite. It is **not yet** the Next.js + TypeScript + Tailwind application described in the platform master brief. The correct migration is incremental: preserve the live static experience while building the new application separately, then cut over only after acceptance and explicit owner approval.

## 2. Verified current routes and capability status

| Current file / route | Verified purpose | Current state | Important boundary |
|---|---|---|---|
| `index.html` | Public homepage, book highlights, publishing introduction, author/contact sections | Existing page; English/Hindi toggle | Static content; no verified CMS |
| `books.html` | Public catalogue | Existing page with title cards and availability labels | No verified search, filters, reader accounts, checkout or digital fulfilment |
| `authors.html` | Public author directory/profile content | Existing page | No verified author self-service profile management |
| `publishing-services.html` | Publishing service explanation and enquiry entry points | Existing page | No verified quote/order/payment workflow |
| `admin.html` | Admin sign-in and book/author management UI | Existing UI; Playwright uses mocked Supabase | Mock tests do not prove production authorization or RLS |
| `book-design-studio.html` | Paperback wrap dimensions, cover text/palette, PNG/project JSON and PDF proof exports; DOCX/PDF source import | Existing browser-side prototype | PDF is a 96-PPI proof, not verified press-ready artwork; no connected generative AI or 3D scene |
| `interior-formatter.html` | Manuscript text import, layout controls, preview, HTML/EPUB export and print-to-PDF flow | Existing browser-side prototype | Browser-local processing; no professional print preflight or OCR for scanned PDFs |
| `sales-royalty-analytics-studio.html` | Sales statement rows, review status and royalty estimate workspace | Existing prototype | No verified accounting ledger, provider sales feed or payment settlement |
| `print-inventory-fulfilment-studio.html` | Edition, stock movement and fulfilment job workspace | Existing prototype | No verified print vendor, shipping or live inventory integration |

### Route integrity issue to verify
The two operations studios link to `author-dashboard.html`, but that route was not present in the inspected `main` tree. Treat those links as unresolved until the author dashboard is implemented or the links are redirected to an existing destination.

## 3. Existing test coverage (verified from test source)

- Public site: homepage sections, skip links, main landmark/navigation, focus visibility, muted-text token assertion, canonical URL/structured data, robots/sitemap/llms files, Hindi toggle, internal links, catalogue availability labels and public navigation.
- Admin UI: role presentation, editor-vs-admin controls, mocked edit flow and unknown-role denial.
- Book Design Studio: spine/wrap calculations, even-page validation, trim selection, PNG/project JSON downloads, DOCX/PDF import, title suggestion interaction, overflow warning and PDF export behaviour.
- Interior Formatter: safe text rendering, chapter/word/page counts, HTML/EPUB export, Hindi/English EPUB navigation, print workflow and trim-size print rules.

**Test limitation:** Admin tests stub Supabase and use synthetic records. They are useful UI tests, not proof of real authentication, server authorization, database policies, storage isolation or cross-tenant security. Browser tests also do not establish production hosting or external provider integrations.

## 4. Requested 12-screen responsive product map

The master brief's 24-screen target is interpreted as 12 logical screen families, each designed and tested for desktop and mobile (12 × 2 = 24 responsive screen variants). This is a product target, not a claim that these screens already exist.

| # | Logical screen family | Desktop + mobile variants | Existing basis | Target capability / status |
|---:|---|---|---|---|
| 1 | Public Home | Home D / Home M | `index.html` | Preserve brand and current content; improve responsive conversion and accessibility |
| 2 | Discover Books | Discover D / Discover M | `books.html` | Search, genre/language/format filters, mood discovery; not implemented |
| 3 | Book Detail & Formats | Detail D / Detail M | Catalogue cards only | Metadata, sample, format availability, content notes, lawful purchase/access; missing |
| 4 | Authors & Publishing Services | Authors/Services D / M | `authors.html`, `publishing-services.html` | Author profiles, transparent packages, enquiry flow; partial static content |
| 5 | Author Dashboard | Dashboard D / M | No dashboard route found | Project status, tasks, orders, alerts and approvals; missing |
| 6 | Manuscript Workspace | Manuscript D / M | DOCX/PDF import in design tools | Private upload, quarantine, versioning, review findings and approval; secure backend missing |
| 7 | Book Design Studio | Design D / M | `book-design-studio.html` | Editable concepts, layered artwork, 3D preview and preflight; current prototype partial |
| 8 | Interior Formatter | Interior D / M | `interior-formatter.html` | Typography/layout, accessible export, professional preflight; current prototype partial |
| 9 | Audio & Video Studio | Media D / M | No routes found | Narration, chapter audio, video-book formats, subtitles and QA; missing |
| 10 | Reader Library & Player | Reader D / M | No routes found | Owned/licensed library, reading/listening/watching progress, bookmarks; missing |
| 11 | Checkout, Orders & Royalties | Commerce D / M | Sales/royalty prototype only | Payment, refunds, order tracking, reconciled statements and royalties; missing backend |
| 12 | Admin & Operations Console | Admin D / M | `admin.html`, inventory and analytics studios | 8-role RBAC, audit log, moderation, jobs, finance and operational controls; partial prototypes |

## 5. Additional supporting routes and shared surfaces

These are required product capabilities but need not all count as separate top-level screens in the 12-family target:
- About, contact, FAQ, package/pricing, submission guidelines, privacy, terms, copyright/licensing and refund policies.
- Account registration, sign-in, verification, password reset, profile and notification settings.
- Mood-based discovery, recommendation preferences, book sample/preview and reading/listening settings.
- Author project detail, manuscript version history, editorial feedback, proof approval and revision requests.
- AI provider/credit status, job history, retry/failure states and project-level cost visibility.
- Audio pronunciation dictionary, voice consent/licence records, chapter review and loudness/silence checks.
- Video storyboard, aspect-ratio exports, subtitle editor and media rights review.
- Support tickets, moderation queue, audit log, finance reconciliation and role/permission management.

## 6. Critical gaps before a real platform launch

1. **Application architecture:** no Next.js App Router, React, TypeScript or Tailwind dependency is present in the inspected `package.json`.
2. **Author identity/workspace:** no verified author dashboard route or end-to-end author project workflow.
3. **Backend assurance:** a browser-safe Supabase config exists, but this inspection does not establish schema completeness, RLS coverage, MFA, private storage policy, backup or recovery readiness.
4. **File security:** no verified malware scanning/quarantine worker or bounded asynchronous processing pipeline.
5. **AI services:** no verified provider adapter, entitlement/credit ledger, budget cap, cost telemetry or deterministic fallback service.
6. **Audio/video rights and production:** no verified voice consent/licensing, audio/video processing, subtitle or quality-control pipeline.
7. **Commerce:** no verified payment provider, signed webhook verification, idempotency, refund workflow, tax handling or royalty ledger.
8. **Reader access:** no verified reader authentication, licensed digital delivery, DRM/access policy or progress synchronisation.
9. **Operations/security:** no demonstrated eight-role production RBAC, immutable audit events, security monitoring or recovery drill.
10. **Hosting:** the existing GitHub Pages deployment must not be assumed capable of hosting Next.js server routes, private server actions or background workers. A compatible host decision is a later approval gate.

## 7. Recommended migration sequence

### Track A — Preserve and stabilise current site
- Keep the existing static site and its current deployment workflow intact.
- Resolve broken/unimplemented route references, beginning with `author-dashboard.html`.
- Keep current browser-only tools available while documenting their export and print limitations.
- Retain existing Playwright coverage and add tests for any changed routes.

### Track B — Build the new application in isolation
- Create a separate Next.js App Router + TypeScript + Tailwind application in a dedicated feature branch or clearly isolated app directory.
- Extract the current design tokens and shared navigation before rebuilding page families.
- Implement public pages first, then secure authentication and author workspace.
- Add Supabase schema/RLS only through reviewed migrations and isolated test fixtures; do not change production policies by assumption.
- Implement manuscript intake/quarantine before any AI processing.
- Add commerce, reader entitlements, audio/video and advanced admin only after their security, rights, cost and operational acceptance criteria are defined.

### Track C — Release readiness
- Run desktop/mobile Playwright tests, accessibility checks, unit tests for calculations/ledger logic and real isolated RLS/storage tests.
- Verify backup/restore and operational logging.
- Select a Next.js-compatible host and complete a staging deployment.
- Test domain/DNS cutover plan and rollback.
- Obtain explicit owner approval before production migration, DNS change, merge or deployment.

## 8. Acceptance checklist for the 24 responsive variants

- [ ] 12 logical screen families have agreed wireframes and route ownership.
- [ ] Each family has desktop and mobile layouts (24 variants total).
- [ ] All interactive controls have real behaviour and loading/empty/error/success states.
- [ ] Keyboard navigation, labels, focus visibility and contrast pass accessibility checks.
- [ ] No placeholder payment, AI generation, upload, purchase or download success states.
- [ ] Private manuscript and reader data access is tested across separate accounts.
- [ ] External integrations are labelled unavailable until connected and verified.
- [ ] Existing static pages remain usable until the replacement passes release acceptance.

## 9. Explicit non-actions in this inventory

This document does not merge PRs, alter production code, modify Supabase, upload or delete manuscripts, create credentials, select a paid host, change DNS, enable payments or deploy a new application.
