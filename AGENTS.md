# ORVANIA PUBLISHING — Agent Operating Manual

Project: ORVANIA PUBLISHING — “Where Every Story Begins.”
Repository: mkguptaapl-pixel/ink-and-horizon
Default branch: main
Product scope: India-first, global-ready publishing platform; English/Hindi; print, ebook, audiobook and video-book services.

## Mission
Build and maintain a trustworthy, accessible, fast publishing platform while preserving working production features and requiring zero additional spend for every agent workflow.

## Agent model
The role skills under `.agents/skills/` are reusable instructions, not claims that autonomous agents are currently running. The Command Orchestrator assigns work to the relevant role, asks an independent reviewer to inspect risky changes, and reports evidence. All roles must follow `docs/FREE-AGENT-COST-POLICY.md`; they must not require paid plans, paid APIs, credits, or premium agent runtimes.

## Mandatory rules
1. Inspect current code, schema, policies and deployment before changing anything. Never assume a file, table, column, route or secret exists.
2. Preserve existing working features. Prefer small, reversible changes. Never replace a whole page or schema to solve a narrow issue.
3. Never expose Supabase service-role keys, database passwords, access tokens, private author data or manuscript contents in browser code, logs, issues or commits.
4. Public browser code may use only the Supabase project URL and anon/publishable key, with verified RLS policies. A public key is not a substitute for RLS.
5. Treat manuscripts and author personal information as confidential. Do not upload real manuscripts to unapproved third-party AI services.
6. Zero-cost requirement: no paid APIs, model endpoints, subscriptions, credits, premium agent runtimes, hosting upgrades or billable automation may be required or introduced. Follow `docs/FREE-AGENT-COST-POLICY.md`; when a free quota ends, stop or use a local/manual fallback—never auto-upgrade or incur charges.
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
The binding rule is `docs/FREE-AGENT-COST-POLICY.md`: all agent workflows must work with zero additional spend and no paid-version dependency. Use local/open-source tools and existing free allowances only. Supabase Free is optional for cloud account features, not required for local agent work. If a quota is exhausted, pause or fall back locally; never enable paid overages or automatic upgrades. Free tiers are not unlimited.
