# ORVANIA Platform Foundation

**Product:** ORVANIA Publishing — Stories Beyond Pages  
**Domain:** https://orvaniaglobal.com  
**Status:** Phase 1 architecture baseline (planning and repository inspection only)

## 1. Verified repository baseline

The current mainline is a static HTML/CSS/JavaScript site, not a Next.js application. The repository contains:
- Public pages including `index.html` and `publishing-services.html`.
- Existing author/admin-facing pages and tools including `admin.html`, `authors.html`, `book-design-studio.html`, `interior-formatter.html`, `sales-royalty-analytics-studio.html`, and `print-inventory-fulfilment-studio.html`.
- A Playwright E2E setup (`package.json`, `playwright.config.js`, `tests/`).
- A browser Supabase configuration file (`supabase-config.js`) containing a project URL and publishable key.
- Manual GitHub workflows for disposable-project RLS validation.

The current package manifest only defines Playwright test scripts and does not yet define Next.js, React, TypeScript, or Tailwind dependencies. Existing static pages and workflows must be preserved while migration is introduced incrementally.

## 2. Product outcomes

ORVANIA will serve two connected experiences:
- **Author workspace:** projects, manuscript intake and analysis, cover/interior design, media production, publishing orders, approvals, rights and royalties.
- **Reader experience:** discovery, mood-led recommendations, eBook reading, audiobook listening, video-book watching, bookmarks and synchronized progress.

A book project is the canonical parent record. Manuscripts, editions, cover/interior designs, audio/video outputs, publication records and sales are separate linked assets.

## 3. Target architecture (subject to compatibility validation)

- Web: Next.js App Router, React, TypeScript, Tailwind CSS.
- Backend: Next.js server routes/actions for application orchestration; Supabase Auth, PostgreSQL and Storage for managed identity/data/assets.
- Authorization: database-enforced RLS plus server-side role/permission checks. Never trust client-supplied role claims or user-editable metadata.
- Files: private object storage, strict ownership policies, short-lived signed downloads, upload limits and content-type validation. Malware scanning is a deployment dependency until implemented and verified.
- Document processing: isolated, bounded DOCX/PDF parsing; original uploads immutable/recoverable.
- Media: provider adapters and manual upload fallback; generation must report actual provider capability, status and cost.
- Payments: provider-hosted checkout where possible, verified server webhooks, idempotent ledger updates.
- QA: preserve Playwright coverage and add unit, integration, RLS and workflow tests.
- Hosting: deploy preview/staging first; production host and DNS cutover are a separate approval-gated activity.

## 4. Migration principles

1. Preserve current live website and working static tools during migration.
2. Introduce Next.js alongside the static baseline; migrate route-by-route.
3. Reuse proven business logic only after extracting and testing it.
4. Avoid broad rewrites and avoid changing production Supabase data during local/CI development.
5. Keep all secrets server-side; only publishable Supabase configuration may be exposed to browsers.
6. Every database change must be a reviewed, version-controlled migration with RLS enabled for exposed tables.
7. Do not claim a feature is production-ready until its end-to-end workflow, authorization and failure paths are tested.
8. Do not enable payments, public manuscript uploads, production AI generation or domain cutover without required credentials, policies, legal terms and explicit approval.

## 5. Delivery roadmap and gates

| Phase | Scope | Exit evidence |
|---|---|---|
| 1 | Repository audit, architecture baseline, route and dependency inventory | Baseline documented; existing test suite and deploy workflow identified |
| 2 | Next.js foundation, shared design tokens, route shell, accessibility | Preview build; route parity checklist; visual regression |
| 3 | Supabase Auth and profile model | Registration/login/reset tests; session and RLS verification |
| 4 | Author projects and private manuscript intake | Ownership isolation; upload limits; recoverable source files |
| 5 | Manuscript analysis and interior studio migration | DOCX/PDF fixtures; pagination/content-preservation tests |
| 6 | Cover studio, 3D previews and print preflight | Printer-specific calculations and export validation |
| 7 | Reader catalogue, library and reading progress | Access control, progress persistence and responsive tests |
| 8 | Mood discovery and recommendations | Explainable rules, privacy controls and clear/reset controls |
| 9 | Audiobook studio and playback | Supported voice/provider matrix, manual upload and playback tests |
| 10 | Video-book studio and playback | Format-specific pipeline, subtitle and render validation |
| 11 | Orders, checkout, royalties and payouts | Sandbox payment/webhook/idempotency tests; reconciled ledger |
| 12 | Admin RBAC, support, audit and moderation | Eight-role permission matrix and negative authorization tests |
| 13 | Security, performance, accessibility and operational readiness | RLS/storage audit, backup/restore drill, monitoring and release sign-off |
| 14 | Hosting, custom domain and production launch | Verified host, TLS, DNS, smoke tests and rollback plan |

## 6. Eight-role administration model

Roles: Super Admin (MFA), Publishing Manager, Designer, Editor, Audio Producer, Video Producer, Customer Support, Finance Manager.

Permissions must be action- and resource-scoped, not just page-scoped. Sensitive operations (role changes, ISBN allocation, refunds, royalty adjustments, AI credit overrides and payout actions) require server-side authorization and append-only audit records. Finance permissions must not imply manuscript access; creative roles must not imply payment access.

## 7. Initial data model domains

Identity: profiles, role assignments, role permissions.  
Publishing: book_projects, manuscripts, chapters, metadata, revisions, approvals.  
Design: interior_designs, cover_designs, preflight_reports, generated_assets.  
Media: audio_projects, audio_chapters, video_projects, video_scenes, media_assets.  
Catalogue: published_books, book_formats, pricing, availability.  
Reader: libraries, reading/listening/viewing progress, bookmarks, mood preferences, recommendations.  
Commerce: packages, orders, order_items, payments, refunds, royalty_ledger, payouts.  
Operations: ai_provider_configs, ai_usage, support_tickets, notifications, audit_logs.

All tables exposed through Supabase Data API require deliberate grants and RLS policies. Authorization attributes must be stored in trusted server-managed app metadata or normalized role tables, never user-editable profile metadata.

## 8. Hosting and domain readiness

The domain is available, but hosting has not yet been selected/configured. Development, local testing and GitHub preview workflows can proceed without production hosting. Before launch, select a Next.js-compatible host, configure environment variables, add the domain, verify DNS/TLS, test redirects and establish rollback/monitoring. Do not change registrar DNS until the target host is provisioned and verified.

## 9. Known dependencies and explicit non-claims

- A Supabase project configuration exists in the repository; its production suitability, schema, RLS coverage, storage policies, MFA enforcement and backups have not been proven by this inspection.
- Payment gateway accounts and webhook secrets are not verified.
- AI provider credentials, usage pricing, commercial rights and language/voice capabilities are not verified.
- Audio/video rendering infrastructure and licensed media catalogues are not verified.
- Malware scanning, OCR for scanned PDFs, professional print preflight and production-grade media rendering are not assumed to exist.
- Hosting is not configured; no production deployment is claimed by this document.

## 10. Immediate next engineering tasks

1. Inventory all routes, scripts, shared styles, local storage usage and current Playwright coverage.
2. Run the existing test suite against an unchanged baseline.
3. Define a Next.js route-by-route migration map and design-token extraction.
4. Add a non-production Next.js scaffold in an isolated branch; do not replace the live site yet.
5. Add CI build/typecheck/lint checks and visual smoke tests before migrating the first route.
