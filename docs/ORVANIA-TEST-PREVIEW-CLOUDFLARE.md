# ORVANIA PUBLISHING — Cloudflare Pages Direct Upload Preview

**Status:** Draft; no Cloudflare project or deployment has been created.  
**Source branch:** `preview/orvania-cloudflare-pages`  
**Build output:** `dist-preview/`  
**Pages project:** `orvania-preview`  
**Production branch:** `main`  
**Preview branch alias:** `preview`  
**Expected preview URL:** `https://preview.orvania-preview.pages.dev`

## 1. What this preview contains

The isolated builder produces 22 public HTML pages and the public logo asset. It is static-only:
- no real author login or registration;
- no admin page or Supabase configuration;
- no manuscript upload or enquiry submission;
- no payments, payouts or distribution;
- no production backend, secrets or database.

Every page receives a visible NON-PRODUCTION banner, `noindex,nofollow` and a restrictive Content Security Policy. The builder refuses symlinked public pages/assets and does not publish hidden asset files.

## 2. Cloudflare deployment method

Use **Cloudflare Pages Direct Upload** through the manually gated GitHub Actions workflow in PR #125. Do not connect this Pages project to GitHub.

The workflow:
1. Runs only on manual dispatch from `main`, requiring the exact text `DEPLOY_PREVIEW`.
2. Checks out the fixed preview source branch `preview/orvania-cloudflare-pages` on a GitHub Ubuntu runner.
3. Runs the preview security tests and builds `dist-preview/`.
4. Uploads the tested artifact to the deployment job; the deploy job does not check out or execute preview-branch code.
5. Creates the Direct Upload project `orvania-preview` if absent, with production branch `main`.
6. Refuses deployment if the project is Git-integrated, has a different production branch, or has a custom domain.
7. Deploys only with `--branch=preview`, not `main`.

Cloudflare Direct Upload is intended for prebuilt assets and can use Wrangler. A Direct Upload project cannot later be switched to Git integration; choose Direct Upload deliberately. Official guide: https://developers.cloudflare.com/pages/get-started/direct-upload/

## 3. One-time GitHub secret setup

After PR #125 has been reviewed and merged to `main`:

1. Open GitHub repository **Settings → Environments**.
2. Create an environment named `orvania-preview`.
3. Add these environment secrets:
   - `CLOUDFLARE_API_TOKEN`: the Cloudflare API token **value**.
   - `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.
4. If available, configure an Owner/reviewer approval rule for the environment.

The API token must be a custom token with **Account → Cloudflare Pages → Edit** permission, scoped only to the ORVANIA Cloudflare account. Cloudflare's official CI guide: https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/

**Important:** Wrangler needs the token value, not the token ID. Cloudflare displays the token value only when it is created. If it was not saved, create a replacement token and revoke the unused one. Never paste the token into ChatGPT, a GitHub issue, a commit or a normal text file.

## 4. Owner-triggered preview deployment

Once PR #125 is merged and the environment secrets are configured:

1. Open **GitHub → Actions → ORVANIA Cloudflare Pages Preview (manual)**.
2. Select **Run workflow** on branch `main`.
3. Enter exactly `DEPLOY_PREVIEW`.
4. Wait for the build/test job and the `orvania-preview` environment gate.
5. Open `https://preview.orvania-preview.pages.dev` and review the pages.

The preview branch alias is separate from the Pages project's production branch. The workflow must always deploy with `--branch=preview`.

## 5. Explicitly prohibited

- Do not attach `orvaniaglobal.com` or `www.orvaniaglobal.com`.
- Do not change DNS, GitHub Pages, production hosting, production Supabase or production secrets.
- Do not deploy with `--branch=main`.
- Do not enable Pages Functions, Workers, live forms or backend integrations.
- Do not treat a successful preview deployment as production approval.

No Cloudflare project, deployment, custom domain or DNS change has been made. Production remains BLOCKED pending independent review, hosted smoke tests, rollback/restore evidence and explicit exact-SHA Owner approval.
