# ORVANIA PUBLISHING — GitHub Copilot Instructions

Read `/AGENTS.md` before making changes. Use the role-specific playbooks under `.agents/skills/`.

- Preserve the existing ORVANIA design and working website flows.
- Inspect code and database state before edits; never invent schema or environment configuration.
- Keep the project free-first; do not introduce paid dependencies or recurring costs without owner approval.
- Never expose Supabase service-role keys, database passwords, private manuscripts or author data.
- Require RLS and cross-author authorization tests for data changes.
- Use focused changes, tests, rollback notes and independent security review for high-risk work.
- Do not claim deployment, tests, backups or monitoring succeeded without evidence.
- Report changed files, test commands/results, security impact and remaining risks.
