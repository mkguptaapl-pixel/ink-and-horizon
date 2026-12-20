# ORVANIA Executive Office — Cross-Department Coordination Design

**Status:** Draft design for the next Agent Office implementation slice. This document grants no access, permission, membership, runtime credential or deployment authority.

## 1. Purpose

The Executive Office is the central planning and coordination layer between the Owner and the eight departments. It coordinates outcomes and dependencies without becoming a superuser and without taking over department execution.

The three canonical Executive Office profiles remain:
- `ORV-EXEC-001` — Coordinator: company work queue, status consolidation, blocker escalation and Owner reporting.
- `ORV-EXEC-002` — Orchestration Specialist: dependency sequencing, routing proposals and cross-department handoff coordination.
- `ORV-EXEC-003` — Product Manager: product scope, requirements, priorities, acceptance criteria and release-readiness inputs.

These designations do not themselves grant permissions or prove that a runtime is connected.

## 2. Authority boundary

Executive coordination must be a distinct, narrow capability — not a global department membership and not L5.

Executive Office Agents may:
- Read a minimized company-wide coordination snapshot: department name, assigned manager, task counts by status/priority, blockers, due-date bands, handoff state and approved milestone summaries.
- Create and update Executive-owned coordination plans, work packages, dependency proposals and handoff requests.
- Link a coordination work package to department task IDs after those tasks exist.
- Request status updates and propose cross-department sequencing.
- Consolidate evidence-backed reports and escalate decisions to the Owner.

Executive Office Agents may not:
- Read full department task descriptions, manuscript contents, private drafts, author/customer records, payment data, legal case files, secrets or raw tool outputs through the cross-department view.
- Create, assign, reassign, cancel or complete another department's tasks.
- Change department task status or manager assignments.
- Grant memberships, permission levels, skills, tools or runtime credentials.
- Verify, suspend or reactivate Agents.
- Approve their own requests, Owner-gated actions, spending, legal decisions, releases or production deployments.
- Bypass QA, Legal & Compliance, Finance or Owner review gates.

The human Owner retains all non-delegable Owner powers. Existing L0–L5 permissions and department RLS remain authoritative for department work.

## 3. Coordination records (proposed)

Implement a separate coordination domain rather than weakening `agent_office_has_access(department_id, level)`.

Proposed records:
1. **Coordination plan** — Owner-approved objective reference, business priority, scope summary, status, created/updated timestamps and audit identity.
2. **Work package** — one department-scoped outcome request with acceptance criteria, priority, requested-by Executive Agent, target department and status.
3. **Dependency link** — typed relation between work packages (blocks, depends_on, informs, QA_review_of); prevent cycles and cross-tenant references.
4. **Handoff request** — bounded summary, linked work package/task IDs, requested action, due date and manager response (accepted, declined, needs_information).
5. **Coordination event** — append-only record of proposals, manager responses, status changes and escalations.

A work package is a planning object, not an executable department task. A department manager or authorized department member must explicitly accept it and create/assign the real task under existing department-scoped authorization. The execution task remains owned by that department and its Agent.

## 4. Proposed capability checks

Use dedicated SQL helpers/RPCs for coordination. Do not grant Executive Office broad membership in all departments.

- Executive Agent identity must be Owner-verified and currently healthy before machine-originated write actions.
- Executive capability must be explicitly granted by the Owner and separately revocable.
- Executive writes are limited to coordination tables and allowed lifecycle transitions.
- Department managers can respond only to work packages addressed to their own department, and only when they have the required department membership/permission.
- Department Agents cannot accept work packages on behalf of their manager unless separately authorized.
- Cross-department snapshot reads return only an explicit allowlist of aggregated fields.
- Every proposal, response, rejection, escalation and Owner decision is append-only audited.
- All access checks fail closed; missing identity, membership, capability, task link or approval means deny.
- Existing department task RLS, tool-grant checks, runtime identity checks and Owner approval remain unchanged.

## 5. Lifecycle

1. Owner defines the objective, business priority, scope, budget boundary and approval constraints.
2. Executive Office drafts a coordination plan and proposes department work packages and dependencies.
3. The Owner approves the plan where required; approval does not execute work.
4. Each department manager reviews only the work packages addressed to that department and accepts, declines or requests clarification.
5. On acceptance, an authorized department user creates a normal department task and assigns it to an eligible Agent.
6. The department runtime executes only through existing identity, task, grant, expiry/revocation and approval gates.
7. Department evidence and status are summarized into the coordination record using minimized fields.
8. QA and control functions independently review deliverables in their own scopes.
9. Executive Office consolidates verified progress, blockers and unresolved decisions for the Owner.
10. Only the Owner authorizes budget exceptions, legal commitments, release and production deployment.

## 6. Dashboard requirements

The Owner dashboard should distinguish:
- Company coordination plans and cross-department dependencies.
- Department work packages awaiting manager response.
- Accepted work packages linked to real department tasks.
- Department execution status backed by runtime events.
- Blockers and escalations awaiting Owner decisions.
- Evidence freshness and last update time.

Never show a proposed work package as an assigned task, an accepted package as running work, or a historical event as live presence.

## 7. Security and acceptance tests

Before implementation can be accepted, add test-first coverage proving:
- Executive capability is Owner-granted, scoped and revocable; no self-grant or inheritance from title.
- Executive Agents can create coordination records but cannot write department task tables.
- A department manager can respond only to work packages for their department.
- A manager cannot read another department's private task description or raw artifacts through coordination APIs.
- Aggregated company snapshots expose only the allowlisted fields.
- Executive roles cannot change membership, L0–L5, manager assignment, verification, credentials, tool grants, approval decisions or task execution status.
- Owner-only approvals remain non-delegable and cannot be self-approved.
- Dependency cycles and invalid/cross-department references are rejected.
- Runtime writes require verified identity, healthy status, valid credential and replay protection.
- Every allowed and denied management action is auditable.
- Feature flag defaults off; no browser secret exposure; no direct external tool execution.

## 8. Delivery sequence

1. Add isolated SQL tests and API contract tests (RED).
2. Implement coordination tables, narrow RLS, Owner grant/revoke RPCs and department-manager response RPCs.
3. Add a minimal coordination API using verified caller JWT for human actions and the existing signed runtime contract for Agent actions.
4. Add read-only Owner dashboard views before enabling write controls.
5. Add manager response and handoff UI with clear acceptance states.
6. Run the full existing Agent Office, RLS, runtime, replay, Playwright and malware-scanner CI suite.
7. Obtain independent security review and explicit Owner approval before any hosted test deployment.
8. Keep production, DNS, hosting, live site and paid services untouched until separately approved.

## 9. Current non-claims

This design does not mean the Executive Office is currently running, connected or authorized. No manager has been assigned by this document. No database migration, Edge Function, feature flag, credential, membership, runtime worker or production setting is changed here.
