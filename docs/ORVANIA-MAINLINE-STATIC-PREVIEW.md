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

It excludes author accounts, dashboards, admin pages, Supabase configuration, database migrations, functions, manuscripts, private data and repository internals. The builder removes canonical/OG URL metadata and Supabase SDK/config script tags, adds `noindex,nofollow` plus a visible preview banner, blocks form submissions and disables file uploads. It also blocks requests to Supabase hostnames through fetch, XHR and sendBeacon.

This is a visual review preview only. It has no backend, login, enquiry submission, manuscript upload, payment, royalty, or distribution capability. Use synthetic/public content only.

## Build and test locally

Requires Node.js 20+.

```bash
node --test tests/mainline-static-preview.test.mjs
node scripts/build-mainline-preview.mjs
```

The builder writes only to the repository-local `dist-preview/` directory and refuses an alternate output path. Do not commit generated output.

## Hosting setup — owner action only

No provider account is connected by this change. Once this PR is reviewed and the owner explicitly chooses an approved free-tier host, create a completely separate preview project and use:
- Build command: `node scripts/build-mainline-preview.mjs`
- Output directory: `dist-preview`
- Branch: `feat/orvania-mainline-static-preview` (or a separately reviewed successor branch)

Do not attach `orvaniaglobal.com` or `www.orvaniaglobal.com`, change DNS, alter GitHub Pages, add production secrets, connect Supabase, enable server functions, or configure payment/email/AI providers. The host-generated preview hostname must remain separate from the production domain.

## Release boundary

A passing builder test or CI run is not a hosted staging review and is not production readiness. The owner must inspect the deployed preview before it can be treated as staging evidence. Production remains a separate release requiring explicit owner approval for the exact immutable commit SHA.
