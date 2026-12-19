# ORVANIA Mainline Static Preview

**Status:** Build-and-test preparation only; no hosting project or deployment exists.
**Source:** Current `main` baseline at the time this branch was created.
**Output:** repository-local `dist-preview/`.

## Purpose and boundaries

This preview is intentionally limited to the current mainline public website. It copies only (and skips an optional page if that file does not exist on the source branch):
- `index.html`
- `publishing-services.html`
- `404.html`
- `assets/`

It excludes author accounts, dashboards, admin pages, Supabase configuration, database migrations, functions, manuscripts, private data and repository internals. Navigation links to excluded admin pages are removed from the preview so the public-only artifact does not contain dead admin routes. The builder removes canonical/OG URL metadata and Supabase SDK/config script tags, adds `noindex,nofollow` plus a visible preview banner, blocks form submissions and disables file uploads, including dynamically inserted upload and submit controls. It also blocks requests to Supabase hostnames through fetch, XHR and sendBeacon.

This is a visual review preview only. It has no backend, login, enquiry submission, manuscript upload, payment, royalty, or distribution capability. Use synthetic/public content only.

## Build and test locally

Requires Node.js 20+.

```bash
node --test tests/mainline-static-preview.test.mjs
node scripts/build-mainline-preview.mjs
npx playwright test tests/mainline-static-preview.spec.js
```

The Node test suite checks the explicit public-file allowlist, metadata/script sanitization, early guard insertion, disabled controls and output-path restriction. The Playwright browser suite checks the rendered preview marker, noindex/CSP metadata, dynamically inserted file-upload disabling, form-submit prevention, and blocked Supabase fetch/XHR requests.

The builder writes only to the repository-local `dist-preview/` directory and refuses an alternate output path. Do not commit generated output.

## Verification record

Exact-head GitHub Actions run for commit `b7bb5812ba0fa6b21a2a0082699e1f8cd6645ef5`:
- Workflow: **ORVANIA Website Tests**
- Run ID: `50496653546`
- Result: **success**
- Node safety tests, preview build, artifact upload, Playwright browser tests and test-report upload: all successful.

This evidence applies to the exact commit above only. Any subsequent commit requires its own exact-head CI verification.

## Hosting setup — owner action only

No provider account is connected by this change. Once this PR is reviewed and the owner explicitly chooses an approved free-tier host, create a completely separate preview project and use:
- Build command: `node scripts/build-mainline-preview.mjs`
- Output directory: `dist-preview`
- Branch: `feat/orvania-mainline-static-preview` (or a separately reviewed successor branch)

Do not attach `orvaniaglobal.com` or `www.orvaniaglobal.com`, change DNS, alter GitHub Pages, add production secrets, connect Supabase, enable server functions, or configure payment/email/AI providers. The host-generated preview hostname must remain separate from the production domain.

## Release boundary

A passing builder test or CI run is not a hosted staging review and is not production readiness. The owner must inspect the deployed preview before it can be treated as staging evidence. Production remains a separate release requiring explicit owner approval for the exact immutable commit SHA.
