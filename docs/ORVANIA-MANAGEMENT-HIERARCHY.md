# ORVANIA Management Hierarchy & Operating Model

**Status:** Management model specification for the existing Agent Office. This document does not deploy migrations, assign real managers, grant permissions, connect runtimes or authorize production actions.

## 1. Canonical organization

The single source of truth remains `config/orvania-agent-skill-registry.json`. It contains 32 Agent profiles, 29 distinct skill playbooks and 83 Agent-to-skill mappings across eight departments.

| Department | Registered profiles |
|---|---:|
| Executive Office | 3 |
| Technology Department | 10 |
| Quality Assurance Department | 4 |
| Publishing Department | 5 |
| Creative Studio | 2 |
| Marketing Department | 4 |
| Finance Department | 2 |
| Legal & Compliance Department | 2 |
| **Total** | **32** |

These counts are registry-derived directory counts, not active-worker counts. Every profile remains Idle/Unverified/Not Connected until the existing runtime verification process proves otherwise.

## 2. Organizational hierarchy

### Level A — Owner (non-delegable)

The human Owner retains final authority for the company and Agent Office. Owner authority is separate from Agent levels L0–L5 and cannot be inherited by an Executive Office Agent, department manager, Admin, or another user.

Owner-only decisions include:
- Granting and revoking department memberships.
- Creating Agent records and changing Agent permission levels.
- Verifying Agent identity and setting runtime identity/health evidence.
- Assigning or clearing each department's manager profile.
- Approving or rejecting Owner-gated requests.
- Global suspension and other explicitly Owner-only governance actions.
- Approving releases, environment deployments and production changes.

No Agent may approve its own request or promote itself.

### Level B — Executive Office

The canonical registry has three Executive Office profiles:
- `orvania-coordinator.agent.md`
- `orvania-orchestrator.agent.md`
- `orvania-product-manager.agent.md`

Their management responsibilities are:
- **Coordinator:** maintain the company-wide work queue, coordinate cross-department handoffs, track blockers and prepare management reports for the Owner.
- **Orchestrator:** sequence work, resolve task dependencies, route work to the correct department and maintain execution coordination.
- **Product Manager:** maintain product scope, requirements, priorities, acceptance criteria and release-readiness inputs.

These are coordination responsibilities, not an automatic security role. Executive Office profiles receive no Owner powers, department membership, L5 permission, runtime verification or tool access merely because of their designation. Each action remains subject to its explicit Agent permission, task assignment, approval and trusted execution controls.

### Level C — Department Managers

There is at most one assigned Manager Agent profile per department. The Owner assigns or clears the manager using the existing `agent_office_assign_department_manager` RPC.

A Department Manager is responsible for:
- Translating approved department goals into scoped tasks and deliverables.
- Coordinating the department's assigned Agents and workload.
- Tracking task status, blockers, quality findings and dependencies.
- Coordinating handoffs with the Executive Office and other departments.
- Preparing department status, risk and capacity reports.
- Escalating scope, security, financial, legal, release or resource decisions that exceed its authority.

**Manager assignment is organizational metadata only.** It does not grant L5, department membership, a tool grant, runtime credentials, verification or permission to approve Owner-only actions. A manager must separately possess the required membership and L0–L5 permission for each operation.

The manager profile must belong to the same department. Only the Owner can assign or clear it. The database constraint and audit event in Draft PR #112 enforce this rule.

### Level D — Department Agents

Department Agents perform assigned work using their registered skills. They must:
- Work only within the assigned task and authorized department scope.
- Use only explicitly granted tools/resources through a future trusted execution gateway.
- Record truthful task outcomes and evidence.
- Raise blockers instead of bypassing approvals.
- Hand off completed work with the required evidence and acceptance notes.

A profile or skill mapping is not proof of an active worker. No Agent may call an external service directly around the gateway.

## 3. Security permission levels (L0–L5)

Organizational title and database permission are separate dimensions. The existing governance permission model remains authoritative:

| Permission | Name | Allowed scope |
|---|---|---|
| L0 | View Only | Read department-scoped directory, tasks and approval requests. |
| L1 | Analyze | L0 plus scoped tool-grant, execution and audit-history reads. |
| L2 | Draft | Reserved for the draft/artifact service; no general direct-write privilege. |
| L3 | Request Approved Action | Submit an approval request; cannot execute an external action. |
| L4 | Manage Assigned Resources | Create/update tasks within assigned departments, subject to Agent/department consistency checks. |
| L5 | Department Administrator | Manage ordinary Agent operational status, skill mappings and tool-grant records within assigned departments; cannot grant memberships, verify Agents, approve Owner-only actions, alter immutable runtime evidence or reactivate terminal-state Agents. |

Owner is outside this ladder. L5 is not equivalent to Owner and cannot be used to delegate Owner authority.

## 4. Management and execution workflow

1. Owner sets the company objective, constraints, budget/approval boundaries and release decision.
2. Executive Office converts approved objectives into a coordinated plan, dependencies and department work packages.
3. The Owner-assigned Department Manager coordinates work within its department, subject to its actual permissions.
4. Tasks are assigned to eligible Agent profiles with a defined scope, expected output and acceptance criteria.
5. A trusted runtime may execute only after identity, status, task assignment, exact tool/resource grant, expiry/revocation and approval requirements are checked.
6. The Agent reports success/failure with bounded evidence. The system records append-only execution and audit events.
7. QA independently checks deliverables. Security, Legal & Compliance and Finance review work in their respective control areas.
8. Executive Office consolidates verified outcomes, unresolved risks and cross-department dependencies for the Owner.
9. Only the Owner authorizes Owner-gated actions, production release and deployment.

An approval record alone does not execute an external action. A tool-authorization preflight alone is not a durable execution permit. The final trusted gateway must revalidate immediately before every external call.

## 5. Department management responsibilities

| Department | Management responsibility |
|---|---|
| Executive Office | Company planning coordination, prioritization, dependency management, cross-department handoffs and Owner reporting. |
| Technology | Architecture, application engineering, infrastructure, integrations and technical delivery. |
| Quality Assurance | Independent test strategy, verification, defect reporting and release evidence. |
| Publishing | Manuscript, editorial, reader, publishing operations and customer-support workflows. |
| Creative Studio | Brand, cover design and immersive/3D creative production. |
| Marketing | SEO, analytics, email marketing and community/review workflows. |
| Finance | Payments, commerce, royalties and financial controls. |
| Legal & Compliance | Legal, rights, licensing and compliance review. |

Department managers coordinate their own departments; they do not override the independent QA, Legal, Finance or Owner approval gates.

## 6. Management dashboard requirements

The existing Owner-only Agent Office should show:
- Executive Office and all eight departments, with registry-derived profile counts.
- The Owner-assigned Manager profile for each department, or Unassigned.
- Each Agent's designation, department, skill mappings, permission level, operational status, verification status and runtime freshness as separate fields.
- Department task queues, ownership, blockers, handoffs and acceptance evidence.
- Pending Owner approvals, audit history, runtime incidents and verified performance summaries.
- Clear distinctions between Registered, Assigned, Verified, Connected, Busy, Idle, Stale and Not Connected.

Never infer live presence from a profile, manager assignment, skill mapping, historical performance record or stale heartbeat. Show unknown or missing evidence as such.

## 7. Implementation status and boundaries

- Canonical registry: 32 profiles, 29 skills, 83 mappings, eight departments.
- L0–L5 permission model and separate non-delegable Owner authority: specified in Draft PR #108.
- Owner-controlled one-manager-per-department assignment: implemented in Draft PR #112; not deployed.
- L2 draft/artifact service and Owner review: separate Draft PR #113; not deployed.
- Runtime identity/event ingestion and freshness controls: Draft PRs #109–#111; not deployed and no real worker is connected.
- Isometric Virtual Agent Office: Draft PR #120; not merged.
- Next.js integration design: Draft PR #158; not implemented as a live route.
- Supabase test project has no Agent Office migrations or Edge Functions deployed.

No manager is assigned by this document. No permissions, credentials, memberships, runtime connections or production settings are changed by this document.

## 8. Acceptance criteria

- [ ] Registry counts and department mapping pass the canonical registry validation.
- [ ] Each department has either one Owner-assigned manager or an explicit Unassigned state.
- [ ] Manager assignment is same-department, Owner-only and audit-logged.
- [ ] L0–L5 authorization tests pass for each boundary.
- [ ] Owner authority cannot be delegated or self-granted.
- [ ] Executive Office coordination cannot bypass department scope or approval gates.
- [ ] Task assignment, execution, handoff and failure reporting are backed by real runtime events.
- [ ] QA and control functions retain independent review authority.
- [ ] Dashboard status is evidence-based and never fabricates live activity.
- [ ] Isolated test deployment, security review and Owner acceptance are complete before activation.
