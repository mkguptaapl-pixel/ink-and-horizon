# ORVANIA PUBLISHING — Agent Operating Manual

Project: ORVANIA PUBLISHING — “Where Every Story Begins.”
Repository: mkguptaapl-pixel/ink-and-horizon
Default branch: main
Product scope: India-first, global-ready publishing platform; English/Hindi; print, ebook, audiobook and video-book services.

## Mission
Build and maintain a trustworthy, accessible, fast publishing platform while preserving working production features and keeping early-stage operating costs close to zero.

## Agent model
The role skills under `.agents/skills/` are reusable instructions, not claims that autonomous agents are currently running. The Command Orchestrator assigns work to the relevant role, asks an independent reviewer to inspect risky changes, and reports evidence.

## Mandatory rules
1. Inspect current code, schema, policies and deployment before changing anything. Never assume a file, table, column, route or secret exists.
2. Preserve existing working features. Prefer small, reversible changes. Never replace a whole page or schema to solve a narrow issue.
3. Never expose Supabase service-role keys, database passwords, access tokens, private author data or manuscript contents in browser code, logs, issues or commits.
4. Public browser code may use only the Supabase project URL and anon/publishable key, with verified RLS policies. A public key is not a substitute for RLS.
5. Treat manuscripts and author personal information as confidential. Do not upload real manuscripts to unapproved third-party AI services.
6. No paid APIs, subscriptions, hosting upgrades or external purchases without explicit owner approval. Prefer free/open-source tools and free tiers; check current limits before depending on them.
7. Never claim tests, deployment, backups, monitoring or security controls passed unless evidence exists.
8. Use synthetic test accounts and data. Do not run destructive tests against production.
9. Every database change needs a migration, rollback notes, RLS review and verification queries.
10. Every UI change must be checked at mobile and desktop widths, keyboard navigation and basic accessibility.
11. Do not commit generated secrets, .env files, credentials, private data, build outputs or dependency folders.
12. Keep user-facing product copy in English by default, with Hindi support where already designed. Technical collaboration with the owner may be in Hindi.

## Required delivery format
For each task report: objective, files changed, implementation summary, tests run with results, security/data impact, remaining risks, and exact next step. Separate completed work from proposed work.

## Definition of done
- Requirements and acceptance criteria met.
- Existing flows still work (regression checks).
- Relevant automated/manual tests pass.
- RLS and authorization checked for data-related changes.
- No secrets or private data exposed.
- Responsive/accessibility checks completed where UI changed.
- Documentation and rollback notes updated.
- Deployment status verified separately from code completion.

## Cost policy
Use built-in browser/devtools, GitHub repository features and GitHub Actions free allowance where available; local Node.js, npm and Playwright for development; Supabase Free only within its current limits. Avoid always-on laptop requirements. Free tiers can change and are not guaranteed unlimited.


## Canonical agent skill loading
The canonical mapping is `config/orvania-agent-skill-registry.json`. Before assigning or executing a specialist task, identify the active profile in `.github/agents/` and load every mapped `.agents/skills/<skill-id>/SKILL.md`. Run `npm run agents:check` when the registry or profiles change. The mapping defines reusable instructions only; it does not start background workers.


## Central project coordination — mandatory for every window
Before starting any ORVANIA task, read the latest repository-root `ORVANIA-PROJECT-HUB.md` from the active hub branch `feat/orvania-author-project-contract-workflow`. It is the shared coordination ledger for all ChatGPT windows, agents and contributors. Check the PR register, dependencies, active work and latest test evidence before editing. Do not duplicate another window's work. Record a workstream hand-off before overlapping changes, and update the hub with exact commit SHA, files changed, CI run/status, risks and next action. If working on another branch, update the hub through a separate documented commit/PR or coordinate a safe hand-off; never force-push or overwrite another branch. All existing safety rules and the prohibition on merge/deployment remain in force.
