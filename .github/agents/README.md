# ORVANIA Copilot Custom Agents

All active custom-agent profiles in this folder use the `.agent.md` format and include YAML frontmatter with `name` and `description`.

## How skills are loaded
1. Read repository `AGENTS.md`.
2. Read `config/orvania-agent-skill-registry.json`.
3. Load all skills mapped to the selected profile from `.agents/skills/<skill-id>/SKILL.md`.
4. Follow each skill's guardrails and task-specific acceptance criteria.

## Validation
Run `npm run agents:check`. The check verifies the 29 skill playbooks, all 32 active agent profiles, frontmatter and registry mappings.

These profiles can be selected in compatible GitHub Copilot environments once the branch is merged into the default branch and the user's Copilot plan/features support custom agents. Creating a profile does not start a background worker or guarantee that every profile is available in every product surface.
