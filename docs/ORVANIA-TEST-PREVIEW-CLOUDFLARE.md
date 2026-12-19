# ORVANIA PUBLISHING — Isolated Static Test Preview

**Status:** Draft preview infrastructure; not deployed.  
**Source branch:** `preview/orvania-cloudflare-pages`  
**Output directory:** `dist-preview/`  
**Purpose:** Let the owner review the current public-facing website and browser-only studio prototypes on a separate test hostname without touching `orvaniaglobal.com`.

## 1. Safety contract

The preview build is deliberately not a production mirror.

It:
- Copies only the explicit public-page allowlist and `assets/`.
- Excludes `admin.html`, Supabase configuration, author-auth config files, `CNAME`, repository documentation, migrations, workflows, scanner services, tests and other source internals.
- Removes production canonical and Open Graph URL metadata.
- Adds `noindex,nofollow` and a visible non-production banner.
- Replaces author auth configuration with a disabled, empty stub.
- Removes Supabase SDK/config script tags and blocks Supabase network calls through `fetch`, XHR and `sendBeacon`.
- Blocks all form submissions and disables file inputs / submit controls.
- Keeps browser-only studio interactions and local sample data where the page itself supports them.

The preview must never be used for real author registration, login, manuscript upload, enquiry submission, admin access, payments, payouts or distribution. It is not a staging backend and has no database.

## 2. Build locally or in CI

Requirements: Node.js 20+; no additional package is needed by the preview builder.

```bash
node scripts/build-preview.mjs
```

The script writes the static site to `dist-preview/`. It refuses output paths outside the repository-local directory.

Run the safety tests:

```bash
node --test tests/static-preview-build.test.mjs
```

The generated directory is a build artifact and must not be committed.

## 3. Cloudflare Pages — owner setup

Cloudflare Pages is selected for a separate static preview hostname. Use the Free plan only; this build uses static assets and no Pages Functions, Workers, database or paid add-ons.

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Create a new Pages project and connect the GitHub repository `mkguptaapl-pixel/ink-and-horizon`.
3. Name the project `orvania-test-preview` if that name is available.
4. Set the production branch to exactly `preview/orvania-cloudflare-pages`.
5. Set the build configuration:
   - Framework preset: **None**
   - Root directory: `/`
   - Build command: `node scripts/build-preview.mjs`
   - Build output directory: `dist-preview`
6. Save and wait for the first deployment. Cloudflare will display the project's own `*.pages.dev` URL.

### Do not configure

- Do not attach `orvaniaglobal.com`, `www.orvaniaglobal.com`, or any production custom domain.
- Do not change the existing GitHub Pages configuration, CNAME, DNS or production hosting.
- Do not add Supabase, payment, email, AI-provider or other production secrets/environment variables.
- Do not enable Pages Functions or connect a database for this preview.

Setting the preview branch as the Pages project's production branch makes the separate `pages.dev` project serve only this test branch. It does not make it the ORVANIA production website.

## 4. Updating the preview

After the Cloudflare project is connected, each push to `preview/orvania-cloudflare-pages` triggers a new preview build. Changes from other PRs are not included unless deliberately integrated into this branch and reviewed.

The branch is intentionally based on PR #87's author-workflow feature stack. The preview shows that branch's public site and UI prototypes, not all unmerged PRs in the repository.

## 5. Release and review boundary

- Cloudflare account connection and first deployment are owner actions; no provider account or external hosting settings are changed by this PR.
- A successful static build or Pages deployment does not prove production readiness, backend integration, authentication, storage security or service fulfilment.
- Keep this PR Draft until the owner has opened the preview URL and confirmed the visible pages.
- Production deployment remains a separate decision requiring explicit owner approval.
