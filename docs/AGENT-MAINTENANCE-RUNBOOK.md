# ORVANIA Agent & Maintenance Runbook

## Current repository
- Repository: https://github.com/mkguptaapl-pixel/ink-and-horizon
- Frontend: static HTML/CSS/JavaScript.
- Browser tests: Playwright in `tests/`.
- Supabase security tests: `scripts/test-author-rls.mjs` against the dedicated disposable test project only.

## How to use the specialist agents
The profiles in `.github/agents/*.agent.md` are GitHub Copilot custom-agent definitions. In a supported Copilot environment, open the repository and select the required agent from the agent picker, or invoke it by name in a task. The profile points to its full reusable playbook in `.agents/skills/<skill>/SKILL.md`.

Cloud-agent availability and custom-agent invocation depend on the user's Copilot plan and enabled features. Creating files in this repository does not itself start agents or create background workers.

## Automated checks
- On pushes to `main`: Playwright desktop and mobile Chromium tests.
- On pull requests: the same Playwright checks.
- Weekly: scheduled public-site smoke/regression checks.
- Manual: `workflow_dispatch` for browser and disposable-project RLS workflows.
- Test reports are uploaded as workflow artifacts when the Playwright job runs.

## Safe Supabase test requirements
The live RLS workflow is deliberately restricted to the dedicated disposable project host `amxedgyomoyylifblzxv.supabase.co`. It must never be repointed to production. Configure these GitHub Actions secrets only with synthetic test accounts:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `ORVANIA_DISPOSABLE_SUPABASE` set to the exact string `true`
- `ORVANIA_TEST_ADMIN_EMAIL`, `ORVANIA_TEST_ADMIN_PASSWORD`
- `ORVANIA_TEST_EDITOR_EMAIL`, `ORVANIA_TEST_EDITOR_PASSWORD`
- `ORVANIA_TEST_AUTHOR_A_EMAIL`, `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL`, `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_SUSPENDED_EMAIL`, `ORVANIA_TEST_SUSPENDED_PASSWORD`

The RLS script performs read-only checks and obtains short-lived JWTs at runtime. Never store JWTs or service-role keys as GitHub secrets for these tests. The workflow validates the project host and explicit disposable-project marker before running.

## Maintenance cadence
- Every pull request: run browser tests and inspect the diff.
- Weekly: review scheduled Playwright results and dependency/security alerts.
- Before each release: run browser tests, review RLS/security changes, verify backups/restore instructions and smoke-test the deployed site.
- Monthly: review Supabase quotas, storage, bandwidth, email limits, GitHub Actions usage and dependency updates.
- On every incident: preserve evidence, restrict access if needed, rotate exposed credentials, restore from a verified backup and document the root cause.

## Current limitations
- RLS live tests are not automatically run on every push; they require dedicated test accounts and manual dispatch.
- The existing Playwright suite does not prove all production Supabase roles or payment flows work.
- No always-on laptop is required for GitHub-hosted Actions. Scheduled checks use hosted runners within the account's available Actions allowance.
- A green CI run is not equivalent to a complete production security audit or launch approval.


## ORVANIA skill registry
- Canonical profile-to-skill mapping: `config/orvania-agent-skill-registry.json`.
- Skill playbooks: `.agents/skills/<skill-id>/SKILL.md`.
- Coverage matrix: `docs/ORVANIA-AGENT-SKILL-MATRIX.md`.
- Run `npm run agents:check` locally and in CI to detect missing/unregistered skills or profiles.
- The registry contains specialist skills for AI platform, publishing operations, finance/royalties, editorial/manuscript, media/rights/distribution and customer support, in addition to core engineering, security, QA, SEO, analytics and release roles.
- Profiles remain reusable instructions. They do not launch autonomous workers. A real runtime needs approved tool permissions, bounded queues, spend limits, monitoring and human approval gates.


## ORVANIA AUTO-ROUTER v1.0.0
- Machine-readable routing policy: repository-root routing.json.
- Daily checklist: docs/AUTO-ROUTER-DAILY-MAINTENANCE.md.
- Quota/routing ledger: docs/AUTO-ROUTER-QUOTA-LEDGER.md.
- Validation command: npm run check:auto-router (also run in the website CI workflow).
- Weekly dependency update configuration: .github/dependabot.yml (npm and GitHub Actions).
- Existing devops-maintenance skill is the canonical reusable skill for this work; no duplicate skill was created.
- Token usage, ChatGPT quota and provider balances are not connected to this repository. Record NOT AVAILABLE until a supported provider usage source is authorized.
- A daily checklist is not an always-on monitoring system. Daily external uptime checks, production error logs, provider backup verification, restore automation and incident alerts are not active/verified in this change.
- No new scheduled daily workflow is enabled. Add one only after a real health endpoint, provider backup-status source, alert destination, access policy and owner-approved schedule are defined.
