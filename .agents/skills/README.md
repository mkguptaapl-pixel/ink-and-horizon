# ORVANIA Agent Skills

Reusable project-owned skill playbooks for the ORVANIA AI-assisted development team. Each skill is stored at `.agents/skills/<skill-id>/SKILL.md`.

## Skill library (29)
### Engineering foundation
- command-orchestrator
- product-manager
- ui-ux-accessibility
- frontend-engineering
- supabase-backend
- application-security
- quality-assurance
- devops-maintenance
- performance
- release-auditor
- free-toolkit

### Publishing domain specialists
- publishing-operations
- finance-royalties
- editorial-manuscript
- media-rights-distribution
- customer-support-operations
- payments-commerce
- legal-compliance
- localization
- brand-cover-design
- mx-reader-experience
- immersive-3d-experience
- integrations
- community-reviews
- email-marketing
- documentation-knowledge
- ai-platform

### Growth and measurement
- seo-content
- analytics

## Agent loading
`config/orvania-agent-skill-registry.json` is the canonical mapping from every `.github/agents/*.md` profile to one or more skills. Load `AGENTS.md` first, then the mapped skills for the selected role. Use the smallest relevant set; use an independent reviewer for authentication, RLS, manuscript privacy, finance, rights and releases.

## Validation
Run `npm run agents:check` to verify:
- every registered skill has a matching `SKILL.md` and correct frontmatter name;
- every registered agent profile exists;
- every profile references valid skill IDs;
- no skill or agent profile is left unregistered.

## Free-first tool policy
Prefer tools already in the repository and free/open-source options: Git/GitHub, GitHub Actions within account limits, Node.js, Playwright, Python standard library, PostgreSQL disposable fixtures, Supabase CLI/local development, Lighthouse, axe-core and npm audit. Verify current licenses, privacy terms and free-tier limits before adoption. Free does not mean unlimited or production-suitable.

## Runtime reality
Agent profiles and skills do not start autonomous workers. Execution requires a supported coding-agent runtime, explicit permissions, bounded tasks, queues, monitoring and human approval for consequential actions. Never claim background agents are active without runtime evidence.
