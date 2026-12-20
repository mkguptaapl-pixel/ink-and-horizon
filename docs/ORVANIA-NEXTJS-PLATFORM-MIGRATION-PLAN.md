# ORVANIA PUBLISHING — Next.js Platform Migration Plan

Status: Architecture proposal / Draft workstream
Target: https://orvaniaglobal.com
Repository: mkguptaapl-pixel/ink-and-horizon
Proposed stack: Next.js App Router, TypeScript, Tailwind CSS, Supabase SSR, PostgreSQL, Supabase Storage.

This document does not authorize production database changes, domain/DNS changes, paid services, merge or deployment.

## 1. Executive decision

Migrate from the current static HTML site to a server-rendered Next.js application in controlled, reversible releases. Do not replace the existing site in one cutover. Keep the current public website available while the new application is built and validated on a separate preview deployment.

The supplied 12-route / 24-viewport requirement is a product acceptance target, not evidence that all 24 screens already exist. First capture the current prototype and create a route-by-route visual inventory. Preserve current brand assets and working cover/interior tools while porting them into typed components.

## 2. Existing baseline observed

- GitHub repository currently identifies as HTML; package.json contains Playwright only.
- Existing public pages include homepage, books, authors, publishing services, book design, interior formatter, admin and operational studio pages.
- Existing Playwright suites cover public pages, admin UI, book design and interior formatter.
- A Supabase project named ORVANIA-PUBLISHING is active in ap-south-1.
- Current database includes authors, books and admin_users; RLS is enabled on those tables. Existing admin model has only admin and editor values. Supabase migration listing returned no migration history.
- Existing schema and live RLS policies require a full read-only audit before additive migrations. Do not assume the SQL file matches the live project.
- Existing public Supabase configuration contains a publishable browser key. Never copy a secret/service-role key into this repository or any NEXT_PUBLIC variable.
- Current deployment uses GitHub Pages/static hosting. A full Next.js App Router application requires a Node-compatible host. Domain cutover and DNS changes are separate owner-approved release actions.

## 3. Required route inventory

| Route | Main capability | Release |
|---|---|---|
| / | Public editorial homepage | A |
| /bookstore | Public catalogue and discovery | A |
| /media | eBook, audiobook and video-book information; production studio entry points | B |
| /moodverse | Mood-based story discovery | B |
| /3d-world | Author Studio and Reader Bookstore previews | C |
| /packages | Packages, service comparison and manuscript enquiry | A |
| /academy | Author Academy | C |
| /auth | Sign in, registration, password recovery | D |
| /author | Author workspace and production tools | D |
| /reader | Reader library and reading room | E |
| /checkout | Multi-currency checkout and payment status | F |
| /admin | Role-scoped operations and audit views | G |

Each route needs desktop and mobile acceptance screenshots at agreed viewports. This produces 24 viewport checks, not 24 separate route implementations.

## 4. Proposed application architecture

- src/app: route segments, layouts, loading/error/not-found states, route handlers.
- src/components: accessible shared navigation, forms, dialogs, tables, status and editorial components.
- src/lib/supabase: browser and server clients using @supabase/ssr; cookie handling follows current Supabase SSR documentation.
- src/lib/auth: verified identity, profile lookup and server-side role checks.
- src/lib/permissions: centralized role/action matrix; UI visibility is not an authorization boundary.
- src/lib/validation: Zod schemas for untrusted API inputs.
- src/lib/payments: provider-neutral order state machine and idempotency contract; provider secrets only server-side.
- src/lib/ai: provider registry, entitlement/credit checks, bounded retry, deterministic local fallback and per-project metering.
- src/lib/media: background job contracts for audio/video processing.
- supabase/migrations: additive, versioned SQL; every exposed table has RLS.
- tests: unit, integration, RLS-negative and Playwright desktop/mobile suites.

## 5. Security and data model gates

### Identity and RBAC
Use Supabase Auth for identity. Store application roles in a server-controlled table or trusted app metadata; never authorize from user-editable user_metadata. Proposed roles: super_admin (MFA required for privileged actions), publishing_manager, designer, editor, audio_producer, video_producer, customer_support and finance_manager.

Define permissions by resource and action (read/create/update/approve/refund/allocate/export/manage-users). Deny by default. Role changes require an audited, server-authorized workflow. MFA enforcement must be verified on privileged server operations, not only through a UI prompt.

### Tenant isolation
Every author-owned manuscript, project, asset, design, job, contract, order and royalty statement must carry an immutable owner/tenant reference. RLS must deny Author A access to Author B data. Readers may access only public catalogue data and entitlements proven by verified payment/fulfilment records.

### Audit log
Sensitive audit entries are append-only for application roles. Capture actor, action, resource type/id, timestamp, request/correlation ID and minimal before/after metadata. Prevent normal application roles from UPDATE/DELETE. Avoid secrets, full manuscripts, card data and unnecessary personal information in audit payloads. Describe this as application-level append-only plus privileged database controls, not mathematically immutable storage.

### Manuscript files
Private Storage bucket, upload size/type allowlist, server-side file signature validation, quarantine state, malware scanning before processing, short-lived authorized download URLs, retention/deletion policy and cross-tenant storage tests. Scanned PDF OCR is separately scoped. Never send manuscript content to an external AI provider without explicit author consent and provider/privacy review.

## 6. Core engines — staged contracts

### Design My Book
Keep the existing local-first cover/interior prototype functioning during migration. Introduce a typed project model and versioned design brief. Treat the 9-signal analysis as advisory and explain each signal. Cover concepts must be editable and author-approved. Spine width uses printer-specific page count, paper caliper and binding specifications; never label a generic estimate print-ready. 3D mockups are previews. Preflight reports exact pass/fail rules for trim, bleed, resolution, embedded fonts and PDF properties.

### AI provider manager
Use server-only provider adapters. Registry discovery is configuration-driven; connectivity tests must not leak credentials. Before dispatch, enforce package entitlement, per-user/project credits, budget caps, rate limits and consent. Retry at most twice for retryable failures, then use a deterministic internal engine. Log provider/model, project, usage, latency, outcome and cost estimate. Do not promise free or unlimited third-party inference.

### Audiobook studio
Model chapter scripts, voice/consent rights, language, speaker assignment, pronunciation dictionary, generation status and human approval. -16 LUFS is a target requiring measured loudness verification, not a UI-only claim. Silence, clipping, sample rate, codec and chapter-boundary checks need automated QA. MP3/M4B packaging runs in background workers.

### Video-book studio
Support cinematic story, illustrated video book, motion comic and knowledge video book; aspect ratios 16:9, 9:16 and 1:1; EN/HI narration and SRT/VTT subtitle tracks. Store render jobs and source assets privately. Rendering belongs in workers with progress, retry, cost cap and human review.

### Checkout
Do not enable live payments until commercial terms, taxes, refunds, digital fulfilment, royalty rules and provider accounts are approved. Implement server-side order state transitions, idempotency, webhook signature verification, replay protection and reconciliation. Currency conversion records source, rate and timestamp; never silently recalculate paid orders. Stripe/Razorpay secrets are server-only. Test mode first.

## 7. Delivery phases and gates

### Phase 0 — Baseline and visual parity
Inventory existing pages, assets, scripts, links and deployed behavior. Capture desktop/mobile screenshots for the 12 target routes. Map each HTML feature to its future route/component. Establish visual tokens and shared layout without changing production hosting. Acceptance: inventory reviewed; no existing feature silently dropped.

### Phase 1 — Next.js foundation and public routes
Create a Next.js App Router + TypeScript + Tailwind application on a separate migration branch. Add lint/typecheck/build/Playwright CI and .env.example placeholders only. Port homepage, bookstore and packages first; preserve SEO metadata, canonical URLs and accessibility. Acceptance: preview build succeeds; public route E2E and mobile/desktop visual checks pass.

### Phase 2 — Supabase SSR and secure identity
Read-only audit live schema, grants, RLS policies, auth settings and Storage buckets. Agree role-permission matrix and data model before writing migrations. Use an isolated test project or disposable branch. Implement SSR cookie clients, verified server identity and role checks. Acceptance: signup/recovery/login/logout and negative cross-user RLS tests pass.

### Phase 3 — Author and reader foundations
Implement author project dashboard, private file lifecycle and reader catalogue/library contracts. No live uploads or purchased-library claims until storage, scanning, rights and fulfilment tests pass.

### Phase 4 — Design and AI engines
Port cover/interior tools; implement design briefs, analysis and preview workflow. Add AI adapters only after budget, consent and entitlement controls.

### Phase 5 — Media production
Implement audio/video job APIs and UI; processing workers and quality gates separately.

### Phase 6 — Checkout and finance
Implement test-mode payment integration, webhook replay tests, reconciliation, refunds and royalty ledger. Live payments require explicit owner approval and provider account configuration.

### Phase 7 — Admin, audit and launch readiness
Implement 8-role admin matrix, audited sensitive actions, support workflows and operational dashboards. Complete independent security review, load/performance, accessibility, backup/restore and incident runbook. Production host/domain cutover only after explicit approval and rollback plan.

## 8. Environment variable contract

Create .env.example with placeholders only:

    NEXT_PUBLIC_SUPABASE_URL=
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
    SUPABASE_SECRET_KEY=
    NEXT_PUBLIC_SITE_URL=http://localhost:3000
    STRIPE_SECRET_KEY=
    STRIPE_WEBHOOK_SECRET=
    RAZORPAY_KEY_ID=
    RAZORPAY_KEY_SECRET=
    RAZORPAY_WEBHOOK_SECRET=
    AI_PROVIDER_REGISTRY_JSON=

Never prefix secrets with NEXT_PUBLIC_. Prefer a deployment secret manager. Do not add real values to GitHub Actions logs or repository files. Fail closed for missing server secrets and keep optional integrations disabled until configured.

## 9. Hosting and domain decision

GitHub Pages cannot host the required Next.js server runtime, authenticated route handlers, webhook endpoints or background jobs. A Node-compatible host is required. Select the host only after checking free-tier limits, region, data processing terms, build minutes, bandwidth, function duration and storage strategy. Keep the existing domain on the current site until preview acceptance, backup and rollback are verified and the owner separately approves DNS cutover.

## 10. Explicit non-goals for this planning change

- No production Supabase schema, RLS, Auth, Storage or data changes.
- No real author registration or manuscript upload activation.
- No live Stripe/Razorpay payments, refunds or payouts.
- No paid AI/media provider subscription.
- No DNS, domain, hosting or production deployment change.
- No merge to main.

## 11. First implementation slice

The first code PR after this plan should be limited to the Next.js foundation, design tokens, shared shell, homepage, bookstore and packages, with the existing static site untouched. Include pinned dependencies/lockfile, typecheck, lint, build, Playwright smoke tests and desktop/mobile screenshot coverage. Only after that is stable should auth and data migrations begin.
