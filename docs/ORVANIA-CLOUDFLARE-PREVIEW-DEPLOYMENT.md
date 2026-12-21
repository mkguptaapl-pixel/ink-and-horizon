# ORVANIA — Cloudflare Pages Direct Upload Preview

**Status:** Draft deployment path; no Cloudflare project or deployment has been created.  
**Source branch:** \`preview/orvania-cloudflare-pages\`  
**Cloudflare project:** \`orvania-preview\`  
**Production branch:** \`main\`  
**Preview branch alias:** \`preview\`  
**Expected preview URL:** https://preview.orvania-preview.pages.dev

## Safety and privacy

This is a separate Cloudflare Pages Direct Upload project, not the ORVANIA production site.

- The preview contains 22 static pages and browser-only publishing studio prototypes. Real author login, registration, admin, manuscript upload, enquiries, payments, payouts and distribution are disabled or excluded.
- The build job checks out the fixed preview source branch, runs tests and creates the static artifact. It has no Cloudflare credentials.
- The deploy job downloads only the tested artifact; it does not check out or execute source-branch code.
- The workflow has no push or pull-request deployment trigger. It is manually dispatched from \`main\`.
- The workflow requires a mode-specific confirmation string and uses the protected \`orvania-preview\` GitHub Environment.
- The Pages project is Direct Upload, has production branch \`main\`, and must have no custom domain. The deploy command always uses \`--branch=preview\`, never \`main\`.

**Important privacy point:** Cloudflare Pages preview URLs are public by default. \`noindex\` is not access control. Anyone who knows the URL can view a public preview. Cloudflare Access can protect preview deployments; configure it before deployment if the preview must be private. Official guide: https://developers.cloudflare.com/pages/configuration/preview-deployments/

## Step 1 — Prepare the empty Pages project

After the workflow PR is reviewed and merged to \`main\`, create the GitHub Environment and secrets below. Then run:

- Workflow: **ORVANIA Cloudflare Pages Preview (manual)**
- Mode: \`prepare\`
- Confirmation: \`PREPARE_PREVIEW\`

This creates/verifies the empty Direct Upload project \`orvania-preview\` with production branch \`main\`. It does not upload website files or create a deployment.

If the project already exists, the workflow refuses it if it is Git-integrated, has a different production branch, or has a custom domain.

## Step 2 — Choose preview access

Before uploading content, decide how the preview should be protected:

- **Private:** In Cloudflare, open Workers & Pages → \`orvania-preview\` → Settings → General → enable Access policy for preview deployments. Configure an allowlist for the intended reviewers. Confirm that the preview URL requires authentication.
- **Public:** Only choose this if anyone with the preview URL may view the unpublished design. The workflow prints a public-preview warning and requires explicit confirmation.

Cloudflare documents preview deployments as public by default and supports protecting them with Cloudflare Access. The workflow does not inspect Access policies automatically: selecting `private` is an owner attestation. Before deploying in private mode, open the preview URL in a signed-out/private browser session and confirm that Access blocks unauthenticated viewing. Official guide: https://developers.cloudflare.com/pages/configuration/preview-deployments/

## Step 3 — Deploy the tested preview

Run the workflow again:

- Mode: \`deploy\`
- Access mode: \`private\` only after Access has been configured, or \`public\` if public viewing is explicitly acceptable.
- Confirmation:
  - Private: \`DEPLOY_PRIVATE_PREVIEW\`
  - Public: \`DEPLOY_PUBLIC_PREVIEW\`

The workflow rebuilds/tests the fixed source branch, downloads the tested artifact in the deploy job, re-verifies the project boundaries, and uploads only to branch alias \`preview\`.

Expected URL: \`https://preview.orvania-preview.pages.dev\`.

## One-time Cloudflare credential setup

Create a Cloudflare API token with minimum product permission:

- **Account → Cloudflare Pages → Edit**
- Scope the token to the one Cloudflare account that owns the preview project.

Add these as **environment secrets** in GitHub repository Settings → Environments → \`orvania-preview\`:

- \`CLOUDFLARE_API_TOKEN\`: the secret token value, not a token ID.
- \`CLOUDFLARE_ACCOUNT_ID\`: the Cloudflare account ID.

Cloudflare shows the token value when it is created. If the value was not saved, create a replacement token and revoke the unused one. Never paste the token into ChatGPT, an issue, a commit or a normal text file. If available, add an Owner/reviewer approval rule to the GitHub Environment.

Official token/CI guide: https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/

## Explicitly prohibited

- Do not attach \`orvaniaglobal.com\` or \`www.orvaniaglobal.com\`.
- Do not change DNS, GitHub Pages, production hosting, production secrets or Supabase.
- Do not deploy with \`--branch=main\`.
- Do not enable Pages Functions, Workers, live forms or backend integrations.
- Do not treat a successful preview deployment as production approval.

Production remains BLOCKED pending independent review, hosted smoke tests, rollback/restore evidence and explicit exact-SHA Owner approval.
