# ORVANIA PUBLISHING — Repository Agent Instructions

## Project context
- Preserve the existing static HTML/CSS/JavaScript website and Supabase integration. Do not migrate frameworks or rebuild the site unless a separately approved plan proves it necessary.
- Keep public-site, Admin, Author and future Reader experiences backward-compatible.
- Never expose Supabase service-role keys or other secrets in browser code, commits, logs or documentation.
- Do not run experimental migrations, seed fixtures, destructive SQL, payment actions or production deployments without explicit owner approval.
- Treat manuscript content and author data as private; enforce server-side authorization and RLS, not just hidden UI.

## Free Frontend Skills
This repository includes selected MIT-licensed skills from https://github.com/dawidolko/frontend-skills under `.agents/skills/`.
Before relevant work, read the matching skill and its reference:
- HTML pages and semantic markup: `.agents/skills/fe-html/SKILL.md`
- Browser JavaScript and Supabase UI interactions: `.agents/skills/fe-javascript/SKILL.md`
- Responsive/mobile layout: `.agents/skills/fe-responsive/SKILL.md`
- Frontend security: `.agents/skills/fe-security/SKILL.md`
- Browser and frontend tests: `.agents/skills/fe-testing/SKILL.md`
- Initial project audit: `.agents/skills/fe-audit/SKILL.md`
- Learn project conventions: `.agents/skills/fe-learn/SKILL.md`
- Review changes: `.agents/skills/fe-review/SKILL.md`

## Required workflow
1. Inspect the relevant page, shared CSS/JS, schema assumptions, tests and current branch before editing.
2. Make the smallest backward-compatible change; avoid unrelated refactors.
3. Add or update automated tests for each behavior changed.
4. Run the available Playwright suite and frontend skill audit when the runtime is available.
5. Fix serious/critical findings before proposing merge.
6. Report exact changed files, tests actually run, results, known gaps and rollback notes. Never claim a test passed unless its result is visible.
7. Keep changes on a feature branch and open a reviewable PR. Do not merge or deploy without owner approval.
