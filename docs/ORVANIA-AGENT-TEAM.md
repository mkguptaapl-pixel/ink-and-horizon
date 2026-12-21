# ORVANIA PUBLISHING — Multi-Agent Development Team

## Purpose
Coordinate parallel, specialised development work while preserving the current live website, Supabase data, authentication, and passing Playwright checks.

This file defines agent roles and hand-off rules. These are reusable agent instructions, not proof that autonomous workers have been launched. A compatible coding-agent runtime must load each role to execute it. Every role is bound by `docs/FREE-AGENT-COST-POLICY.md`: zero additional spend, no paid API/model, no premium agent runtime, and no mandatory upgrade.

## Team structure

### 1. Lead Architect / Coordinator
- Owns the roadmap, architecture, task breakdown, dependencies, integration, and release decisions.
- Assigns independent tasks to specialist agents and prevents overlapping edits.
- Maintains API contracts, database migration order, acceptance criteria, and a decision log.
- Does not approve its own security-sensitive changes without QA review.

### 2. Product and UX Agent
- Designs the professional publishing-house experience, navigation, responsive layouts, author journey, and admin journey.
- Produces page maps, wireframes/specifications, design tokens, and accessible component requirements.
- Must not change authentication, database policies, or production data.

### 3. Frontend Agent
- Implements public website, author dashboard, admin UI, cover studio UI, manuscript editor UI, production configurator, and reporting screens.
- Uses existing project conventions and shared design tokens.
- Must preserve existing login and book/author workflows.
- Adds loading, empty, error, and success states; validates desktop and mobile.

### 4. Backend and Security Agent
- Owns Supabase schema design, migrations, RLS, role checks, storage policies, Edge Functions, audit events, and secure API boundaries.
- Enforces tenant isolation: authors can access only their own records and files.
- Never places service-role credentials or provider secrets in browser code.
- Uses least privilege and reviews every privileged action.
- Uses migrations and isolated test fixtures; never destructively tests production data.

### 5. AI Platform Agent
- Builds provider abstraction, usage metering, quotas, cost controls, prompt/version management, job queues, and AI task interfaces.
- Implements manuscript analysis and cover-design workflows first.
- Uses only local/open-source processing or genuinely no-cost tools; no paid model/API or premium agent runtime is permitted.
- Requires author approval before applying manuscript changes.
- Does not expose provider keys to the browser or promise unlimited generation.

### 6. Publishing Operations Agent
- Builds book specifications, print-cost estimates, 3D preview integration, order/inventory workflows, distribution status, audiobook/video production workflows, royalty calculations, and marketing tools.
- Uses adapters for external print, marketplace, payment, audio, and video providers.
- Never claims a marketplace or media outlet integration is available until access and terms are verified.
- Makes all author charges, deductions, and royalty calculations transparent.

### 7. QA, Accessibility and DevSecOps Agent
- Maintains Playwright tests, desktop/mobile coverage, accessibility checks, API/RLS tests, dependency checks, and release reports.
- Tests against isolated fixtures or staging, not real author content.
- Blocks release on critical security, data isolation, payment, or data-loss failures.
- Produces reproducible bug reports with evidence.

## Parallel workstreams

| Workstream | Primary agent | Can run in parallel after |
|---|---|---|
| Design system, sitemap, responsive UX | Product and UX | Initial architecture review |
| Supabase tenant model and security design | Backend and Security | Initial architecture review |
| Test strategy and regression baseline | QA and DevSecOps | Existing tests reviewed |
| Public site and dashboard shell | Frontend | Design tokens and API contracts |
| Local-first AI-assisted workflows | AI Platform | Backend contracts and zero-cost policy |
| Printing, orders and royalties domain model | Publishing Operations | Product requirements and backend contracts |

## Zero-cost local execution

Follow `docs/LOCAL-AGENT-WORKFLOW.md` for task assignment, specialist brief export, evidence return and owner approval. Agent Office currently provides a local task board and downloadable work briefs; it does not start independent background workers. Every specialist must report only work actually performed and evidence actually observed.

## Required delivery contract for every task
Each agent must return:
1. Files changed and purpose.
2. Acceptance criteria met and not met.
3. Tests run with exact results.
4. Security/privacy implications.
5. Dependencies or blockers.
6. Screenshots or logs where relevant.
7. A small, reviewable pull request; no direct production deployment.

## Integration and release rules
- Keep `main` deployable. Work on separate branches and merge through reviewed pull requests.
- One agent owns a file at a time. The Coordinator resolves conflicts.
- Database changes are additive migrations where practical; back up and verify before any destructive migration.
- Do not change existing production auth, RLS, or data without a reviewed migration and explicit approval.
- Run Playwright desktop and mobile tests for every frontend integration.
- Add tests for every new permission, data mutation, billing calculation, and AI quota.
- Release in small increments behind feature flags where possible.
- Keep secrets in GitHub/Supabase secret stores, never in committed files.
- Scale workers through a bounded queue and worker pool, with concurrency, retry, timeout, and spend limits. Do not spawn unlimited agents.

## Delivery order
1. Baseline and design system.
2. Public website redesign and author/admin dashboard shell.
3. Author-specific data model, RLS, and secure file storage.
4. Packages, checkout/payment ledger, and transparent royalty rules.
5. Manuscript analysis and issue report.
6. Cover studio and print-ready export.
7. Book production specifications and 3D preview.
8. Print orders, inventory, distribution status, and sales reporting.
9. Audiobook and episodic audio workflows.
10. Cinematic video and marketing workflows.
11. Optional integrations only where they remain no-cost to ORVANIA; load tests, cost controls, and production hardening.

## Non-negotiable product principles
- Agent-assisted workflows must have zero additional cost and must not require paid AI plans, APIs, credits, or premium agent runtimes.
- If a capability cannot be delivered safely at zero cost, keep it manual/local or disabled; never make a paid service mandatory.
- Admin access is governed by role and audit controls, not by exposing provider secrets.
- Authors retain access to their manuscripts and files; subscriptions must not hold work hostage.
- Author data is private by default and isolated by author ID.
- Royalty statements show gross sales, platform fees, printing, shipping, taxes, deductions, and net author payable.
- Human review is available for high-impact editorial, publishing, payment, and rights decisions.
