# ORVANIA — Cloudflare Pages Direct Upload Preview

**Status:** Draft deployment path; no Cloudflare project or deployment has been created.  
**Source branch:** \`preview/orvania-cloudflare-pages\`  
**Cloudflare project:** \`orvania-preview\`  
**Production branch:** \`main\`  
**Preview branch alias:** \`preview\`  
**Expected preview URL:** https://preview.orvania-preview.pages.dev

## Safety model

This is a separate Cloudflare Pages Direct Upload project. It is not the ORVANIA production site.

- The build job checks out only the fixed preview source branch, runs the preview safety tests and builds the allowlisted static pages.
- The build job has no Cloudflare credentials.
- The deployment job downloads the tested artifact only; it does not check out or execute source-branch code.
- The workflow has no push or pull-request deployment trigger. It runs only by manual dispatch from \`main\`, and requires the exact confirmation text \`DEPLOY_PREVIEW\`.
- The deploy job uses the \`orvania-preview\` GitHub Environment. Configure the credentials there, not in source files.
- Before uploading, the workflow verifies that the Pages project is Direct Upload, has production branch \`main\`, and has no custom domain. It refuses a Git-integrated project, a different production branch, or a custom domain.
- The Wrangler command always deploys with \`--branch=preview\`; it never deploys to the project's production branch.

The preview contains static public pages and browser-only UI prototypes. Author login, real registration, manuscript upload, enquiries, admin, payments, payouts and distribution are disabled or excluded.

## One-time Cloudflare credential setup

Create a Cloudflare API token with this minimum product permission:

- **Account → Cloudflare Pages → Edit**
- Scope the token to the one Cloudflare account that owns the preview project.

The workflow needs two values:

- \`CLOUDFLARE_API_TOKEN\`: the secret token value, not a token ID.
- \`CLOUDFLARE_ACCOUNT_ID\`: the account ID.

Cloudflare shows the token value when it is created. If the value was not saved, create a new token and revoke the unused one. Do not paste the token into ChatGPT, an issue, a commit, or a normal text file.

In GitHub:
1. Open repository **Settings → Environments**.
2. Create an environment named \`orvania-preview\`.
3. Add environment secrets \`CLOUDFLARE_API_TOKEN\` and \`CLOUDFLARE_ACCOUNT_ID\`.
4. If available, add an Owner/reviewer approval protection rule to the environment.

## One-time project creation and deployment

The manual workflow creates the project if it does not exist, using Direct Upload and production branch \`main\`. If a project with that name already exists, it must already be Direct Upload, have production branch \`main\`, and have no custom domain. Otherwise the workflow stops without uploading.

After the deployment workflow has been reviewed and merged to \`main\`:
1. Open **GitHub → Actions → ORVANIA Cloudflare Pages Preview (manual)**.
2. Select **Run workflow** on branch \`main\`.
3. Enter exactly \`DEPLOY_PREVIEW\`.
4. The workflow runs preview tests/build first, then waits for the \`orvania-preview\` environment gate and deploys the tested artifact to branch alias \`preview\`.

Cloudflare Pages branch aliases follow \`<branch>.<project>.pages.dev\`, so the expected URL is \`https://preview.orvania-preview.pages.dev\`.

## Explicitly prohibited

- Do not attach \`orvaniaglobal.com\` or \`www.orvaniaglobal.com\`.
- Do not modify DNS, GitHub Pages, the production site, production branch, Supabase, email, payment or AI-provider secrets.
- Do not deploy with \`--branch=main\`.
- Do not enable Pages Functions, Workers, databases or live forms for this preview.
- Do not treat a successful preview deployment as production approval.

Production remains BLOCKED until independent review, hosted smoke tests, rollback/restore evidence and explicit exact-SHA Owner approval.
