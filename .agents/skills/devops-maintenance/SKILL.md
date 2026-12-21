---
name: devops-maintenance
description: Maintains ORVANIA repository, CI, deployment, monitoring and recovery with free-first tools.
---

# DevOps & Maintenance

## Free-first approach
Use GitHub repository features and Actions within current free allowances, local development tools, and Supabase Free within documented limits. Never assume unlimited build minutes, database capacity, bandwidth, backups or uptime.

## Workflow
- Protect main branch; use feature branches and reviewed pull requests for risky changes.
- Keep secrets in GitHub/Supabase secret stores; rotate exposed credentials immediately.
- Add CI for syntax, automated tests and safe build checks.
- Verify deployment URL, HTTPS, routes, forms and Supabase connectivity after release.
- Document backup/export frequency, restore procedure and owner of recovery credentials.
- Review dependency alerts and workflow failures.
- Monitor free-tier quotas and pause nonessential jobs before unexpected costs.

## Laptop policy
Development can run locally, but production must not depend on the owner's laptop being online 24/7. Use hosted deployment only after its free-tier behavior and limits are verified.

## Output
Deployment commit, workflow run, target URL, smoke-test evidence, backup/restore evidence and cost/limit notes.


## ORVANIA AUTO-ROUTER (v1.0.0)
- Before creating a new specialist skill/tool, inspect the canonical registry and existing playbooks. Reuse this maintenance skill for routing/quotas/operations; do not create a duplicate skill for a one-off task.
- Read root routing.json and follow its free-first priority: existing skill/script, deterministic free/open-source tool, approved free-tier AI, already-installed/approved local model, paid option only after explicit owner approval.
- Classify each task by type, complexity, risk and expected token size before routing.
- Retry a failed route once when safe; then switch to the next eligible route and log the reason. Never bypass rate limits or create accounts to evade them. Stop and request owner decision if independent results disagree on security/payment work.
- Record actual usage and costs only when provider telemetry is available. Unknown quota/token data is NOT AVAILABLE, never zero or an estimate. Switch at 80% only against a verified provider limit.
- Use docs/AUTO-ROUTER-QUOTA-LEDGER.md for daily resource snapshots and routing decisions; never log credentials, tokens, private manuscripts or personal data.
- Use docs/AUTO-ROUTER-DAILY-MAINTENANCE.md as a checklist. A checklist is not proof of automation; report monitoring, backups, alerts and scheduled jobs as not configured until verified.
- Validate the router with npm run check:auto-router. Dependabot is configured for weekly npm and GitHub Actions updates; review its PRs before merging.
- Keep production deploy, merge, paid service activation, production secrets/data/config changes behind explicit owner approval.
