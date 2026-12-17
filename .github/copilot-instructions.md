# ORVANIA PUBLISHING — Copilot Instructions

Follow the repository's `AGENTS.md` for product context, safety rules and required workflow.

For frontend work, read the matching free MIT-licensed skill under `.agents/skills/` before editing:
- HTML: `.agents/skills/fe-html/SKILL.md`
- JavaScript: `.agents/skills/fe-javascript/SKILL.md`
- Responsive UI: `.agents/skills/fe-responsive/SKILL.md`
- Frontend security: `.agents/skills/fe-security/SKILL.md`
- Testing: `.agents/skills/fe-testing/SKILL.md`
- Audit/review: `.agents/skills/fe-audit/SKILL.md`, `.agents/skills/fe-review/SKILL.md`

Preserve existing static-site architecture and Supabase behavior. Never put service-role keys in frontend code. Do not run production migrations, destructive actions or deployments without explicit approval. Run the relevant Playwright tests and report only verified outcomes.
