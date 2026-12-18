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
