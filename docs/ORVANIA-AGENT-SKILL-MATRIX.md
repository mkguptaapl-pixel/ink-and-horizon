# ORVANIA Agent-to-Skill Coverage Matrix

**Registry:** `config/orvania-agent-skill-registry.json`  
**Validation:** `npm run agents:check`

The registry maps every checked-in agent profile to one or more reusable skills. Legacy/overlapping profiles are retained for compatibility; the coordinator should select one owner per task and avoid duplicate work.

| Agent profile | Required skills |
|---|---|
| `.github/agents/orvania-ai-platform.md` | `ai-platform`, `application-security`, `quality-assurance` |
| `.github/agents/orvania-analytics.agent.md` | `analytics`, `performance`, `application-security` |
| `.github/agents/orvania-backend-security.md` | `supabase-backend`, `application-security`, `quality-assurance` |
| `.github/agents/orvania-coordinator.md` | `command-orchestrator`, `product-manager`, `release-auditor` |
| `.github/agents/orvania-devops.agent.md` | `devops-maintenance`, `free-toolkit`, `application-security` |
| `.github/agents/orvania-frontend.agent.md` | `frontend-engineering`, `ui-ux-accessibility`, `quality-assurance` |
| `.github/agents/orvania-frontend.md` | `frontend-engineering`, `ui-ux-accessibility` |
| `.github/agents/orvania-orchestrator.agent.md` | `command-orchestrator`, `release-auditor` |
| `.github/agents/orvania-performance.agent.md` | `performance`, `frontend-engineering` |
| `.github/agents/orvania-product-manager.agent.md` | `product-manager`, `command-orchestrator` |
| `.github/agents/orvania-publishing-ops.md` | `publishing-operations`, `finance-royalties`, `media-rights-distribution` |
| `.github/agents/orvania-qa-devsecops.md` | `quality-assurance`, `application-security`, `release-auditor` |
| `.github/agents/orvania-qa.agent.md` | `quality-assurance`, `application-security` |
| `.github/agents/orvania-release-auditor.agent.md` | `release-auditor`, `application-security`, `devops-maintenance` |
| `.github/agents/orvania-security.agent.md` | `application-security`, `supabase-backend` |
| `.github/agents/orvania-seo.agent.md` | `seo-content`, `analytics`, `performance` |
| `.github/agents/orvania-supabase.agent.md` | `supabase-backend`, `application-security`, `quality-assurance` |
| `.github/agents/orvania-ui-ux.agent.md` | `ui-ux-accessibility`, `frontend-engineering`, `quality-assurance` |
| `.github/agents/orvania-ux.md` | `ui-ux-accessibility`, `product-manager` |
| `.github/agents/orvania-finance-royalties.agent.md` | `finance-royalties`, `application-security` |
| `.github/agents/orvania-editorial-manuscript.agent.md` | `editorial-manuscript`, `ai-platform`, `application-security` |
| `.github/agents/orvania-media-rights.agent.md` | `media-rights-distribution`, `publishing-operations`, `application-security` |
| `.github/agents/orvania-customer-support.agent.md` | `customer-support-operations`, `application-security`, `quality-assurance` |

## Skill coverage
- `command-orchestrator`
- `product-manager`
- `ui-ux-accessibility`
- `frontend-engineering`
- `supabase-backend`
- `application-security`
- `quality-assurance`
- `seo-content`
- `performance`
- `devops-maintenance`
- `analytics`
- `release-auditor`
- `free-toolkit`
- `ai-platform`
- `publishing-operations`
- `finance-royalties`
- `editorial-manuscript`
- `media-rights-distribution`
- `customer-support-operations`

## Role execution contract
1. Read `AGENTS.md` and current task issue/PR.
2. Load only the mapped skills relevant to the task.
3. Define one implementation owner, one independent reviewer for high-risk work, acceptance criteria and non-goals.
4. Work on a feature branch; do not touch production data or secrets.
5. Run the relevant tests and record exact commit SHA, workflow run and outcome.
6. Mark work as implemented, tested, deployed or live only when the corresponding evidence exists.

## Human approval gates
Explicit owner approval is required before production deployment/migrations, destructive data changes, paid services, real invoices/payments/refunds/payouts, rights transfers, public distribution or other irreversible external actions.

## Runtime and scale
This is a skill/profile catalogue, not an active multi-agent runtime. Use a small orchestrator with event-triggered tasks, least-privilege permissions, bounded queues, concurrency/retry/spend limits and auditable handoffs. Do not create unlimited always-on agents.
