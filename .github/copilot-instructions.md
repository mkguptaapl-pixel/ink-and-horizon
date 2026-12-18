# ORVANIA PUBLISHING — GitHub Copilot Instructions

Before any task:
1. Read `/AGENTS.md`.
2. Read `config/orvania-agent-skill-registry.json`.
3. Identify the active agent profile under `.github/agents/` (or the closest matching specialist role).
4. Load every skill listed for that profile from `.agents/skills/<skill-id>/SKILL.md`; also load any additional skill explicitly required by the task.
5. Read the current issue, PR, architecture contract and relevant tests before editing.

## Engineering rules
- Preserve the existing ORVANIA design and working website flows.
- Inspect code and database state before edits; never invent schema or environment configuration.
- Keep the project free-first; do not introduce paid dependencies or recurring costs without owner approval.
- Never expose Supabase service-role keys, database passwords, private manuscripts or author data.
- Require RLS and cross-author authorization tests for data changes.
- Use focused changes, tests, rollback notes and independent security review for high-risk work.
- Do not claim deployment, tests, backups or monitoring succeeded without evidence.
- Report changed files, test commands/results, security impact and remaining risks.

## Agent execution
The registry is authoritative for role-to-skill mapping. Load only the relevant skill set; do not run duplicate agents on the same task. Agent profiles and skills are reusable instructions, not evidence of active background workers. Use bounded tasks, least-privilege tools, review handoffs and explicit human approval for production, financial, legal, rights or irreversible actions.
