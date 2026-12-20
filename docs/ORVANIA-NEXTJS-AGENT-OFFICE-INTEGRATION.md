# ORVANIA Agent Office — Next.js Integration Plan

**Status:** Design and integration gate only. No runtime is activated by this document.
**Parent platform:** Draft PR #156 — `feat/nextjs-platform-shell`
**Agent Office foundation:** Draft PRs #108–#120
**Owner rule:** No merge, deployment, credential issuance or production activation without explicit Owner approval.

## 1. Objective

Bring the existing ORVANIA Agent Office into the Next.js platform without creating a second Agent registry, permission system, runtime or audit trail.

The canonical registry remains `config/orvania-agent-skill-registry.json`. The existing Agent Office backend and API remain authoritative for Agent identity, departments, permissions, tasks, approvals, runtime health, execution history and audit events.

The Next.js application is a user interface and authenticated API client only. It must not become a worker runtime or a tool-execution gateway.

## 2. Dependency and release order

The current Agent Office work is a stacked Draft PR chain. Preserve its parent order:

`#108 → #109 → #110 → #111 → #112 → #113 → #114 → #115 → #116 → #117 → #120`

The chain represents:
- #108: governance, RBAC, canonical registry seed and Agent Office API foundation.
- #109: verified runtime identity and event ingestion.
- #110: exact-scope tool authorization preflight.
- #111: heartbeat freshness and rate limits.
- #112: Owner-controlled department manager assignments.
- #113: L2 draft creation and Owner review.
- #114: signed runtime requests and nonce replay protection.
- #115: runtime incident telemetry and Owner triage.
- #116: Owner-triggered stale runtime incident scan.
- #117: RLS-scoped seven-day performance summaries.
- #120: isometric Virtual Agent Office UI.

All listed PRs are currently Draft and unmerged. Their recorded exact-head CI checks have passed, but this does not authorize merge or deployment. Review each PR at its current head, retain dependency order, and re-run CI after any changes.

## 3. Next.js route and access boundary

Proposed route: `/admin/agent-office`.

- Require a valid Supabase Auth session on the server.
- Require the backend's non-delegable Owner check for the Owner control plane. Do not infer Owner from a client-side role string or a normal admin role.
- Keep the route unavailable while the Agent Office feature flag is false.
- Never expose the service-role key, runtime bearer tokens, tool-provider secrets or Owner bootstrap material to the browser.
- Do not issue, reveal or revoke runtime credentials from the first integration slice.
- Do not allow direct browser calls to GitHub, email, payment, publishing, storage or other external tools.
- Use the existing Agent Office authenticated API and its JWT/RLS scope. Do not query Agent Office tables directly from a broad client-side service key.

## 4. UI behavior

Reuse the existing backend records and status vocabulary. The Next.js view should show:
- Departments and Agent directory entries.
- Permission level and verification state.
- Runtime health and last heartbeat with freshness labels.
- Assigned tasks and approval-required indicators.
- Seven-day execution summaries, clearly labelled as derived from recorded history.
- Incident and audit history within the Owner's authorized scope.

Truthfulness rules:
- A profile is not a connected worker.
- Only verified identity plus a healthy, fresh runtime record may be labelled Connected.
- Missing evidence is Not connected; old evidence is Stale, not Connected.
- A task without an Agent ID is Unassigned.
- Execution summaries are historical records, not proof of current worker activity.
- Empty, loading, unavailable, forbidden and error states must be explicit. Never show fabricated Agent activity or placeholder success.

## 5. Integration slices

### Slice A — Read-only Owner dashboard
- Owner authentication and authorization.
- Feature flag off by default.
- Department/Agent directory, task list, runtime health, execution history, performance summaries.
- No mutations, no credentials, no external tools.

### Slice B — Governance actions
Only after Slice A security tests pass:
- Task assignment and scoped task management according to L4/L5.
- Approval request review by Owner.
- Audit event visibility.
- Explicit confirmation for each privileged change.

### Slice C — Runtime operations
Only after a separate security review:
- Credential issue/revoke by Owner through server-only APIs.
- Store runtime credentials only in an approved secret manager.
- Runtime health and incident triage.
- No plaintext credentials in source control, browser storage, logs, chat or issue comments.

### Slice D — Tool execution gateway
Separate project and security review required. Every call must verify Agent identity, status, department scope, exact tool/resource grant, expiry/revocation, task binding and approval state. Direct connector access must not bypass the gateway.

## 6. Required tests

- Unauthenticated user cannot load the route or API data.
- Authenticated non-Owner is denied Owner-only views and controls.
- Department members see only their authorized scope through the backend.
- Feature flag off means no Agent Office data is fetched or rendered as live.
- Stale heartbeat is never rendered as Connected.
- Unverified Agent is never rendered as Connected.
- Missing Agent assignment is rendered as Unassigned.
- Performance cards match server-derived execution summaries and show the seven-day time window.
- No runtime token, service-role key or provider secret appears in HTML, browser bundles, local/session storage or logs.
- No external action can execute from the dashboard without the future trusted gateway and required approval.
- Desktop, mobile, keyboard and screen-reader paths are tested.

## 7. Current blockers and non-goals

- The Agent Office PR chain is not merged.
- The Agent Office migrations and Edge Functions are not deployed to `ORVANIA-IP-TEST` or production.
- No real runtime worker is connected and no runtime credential has been issued.
- The Next.js platform PR #156 still has failing desktop/mobile E2E tests; TypeScript, lint, production build and the legacy website test job passed on its recorded head.
- This integration plan does not change Supabase schemas, deploy functions, turn on feature flags, issue credentials, change DNS, purchase hosting or touch the existing live site.

## 8. Exit criteria

The integration is ready for Owner review only when:
1. The dependency chain has been reviewed and integrated in order.
2. Agent Office migrations and Edge Functions pass isolated test-project deployment and security verification.
3. The Next.js read-only route passes authorization and data-isolation tests.
4. The existing Next.js E2E failures are resolved with exact-head CI evidence.
5. Desktop/mobile visual, keyboard and accessibility checks pass.
6. No production deployment or live runtime activation occurs before separate explicit approval.
