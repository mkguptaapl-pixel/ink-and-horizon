# ORVANIA Agent Office — Governance Foundation

**Status:** Implemented in Draft PR #108 as a backend governance foundation. Not deployed and not yet connected to a live agent runtime.

## Product decision

Extend the existing Command Center (PR #93) and orchestration/resource coordination layer (PR #94). Reuse the canonical `config/orvania-agent-skill-registry.json`, the 32 existing agent profiles and 29 skill playbooks. Do not create a second profile or skill registry.

The canonical registry maps all 32 existing agent profiles to one of eight departments and gives each a stable Agent key and designation. The migration seeds all 32 profile directory rows and 83 profile-to-skill assignments from that canonical mapping. Every seeded row starts at L0, Idle, Unverified and Not Connected. These are directory entries, not proof of a connected runtime worker; registry synchronization must preserve that distinction.

The eight database departments are seeded as:
1. Executive Office
2. Technology Department
3. Quality Assurance Department
4. Publishing Department
5. Creative Studio
6. Marketing Department
7. Finance Department
8. Legal & Compliance Department

The department code is a stable machine identifier. Agent profile-to-department mapping is a separate registry synchronization task; a profile's existence does not create a connected runtime agent.

## Runtime identity and event ingestion — Draft PR #109

The runtime control plane is a separate machine-to-machine endpoint. It is deliberately not an external tool execution gateway.

### Credential lifecycle
- Only the non-delegable Owner can issue or revoke a runtime credential.
- Each credential is a cryptographically random 256-bit bearer token with the prefix `orv_rt_`. The database stores only its SHA-256 hash and a short display prefix; plaintext is returned once by the Owner API and never appears in the directory/list response.
- Credential lifetime is constrained to 1 hour–30 days. Only one non-revoked credential may exist per Agent; an expired credential is retired when the Owner issues a replacement.
- The Owner workspace masks the one-time token by default, allows explicit reveal/copy, and shows only safe metadata for existing credentials. Store the plaintext only in an approved server-side secret manager. Never place it in browser config, source control, logs, tickets or chat.
- Owner revocation is immediate at the next request. Suspended, disabled or failed Agents cannot report events even if a credential remains unexpired.

### Runtime endpoint
- `supabase/functions/agent-runtime/index.ts` accepts POST JSON only, a bounded 4 KiB body, a strict bearer-token shape, UUID event IDs, a fixed event-type allowlist and bounded summary/error fields. Browser-origin requests are rejected; no CORS access is offered.
- `verify_jwt = false` is set only for this function because its machine credential is not a Supabase Auth JWT. The function independently validates the token by SHA-256 hashing it and calling the ingestion RPC with a server-only `SUPABASE_SERVICE_ROLE_KEY`. The key is never returned to or used by browser code.
- The ingestion RPC is executable only by `service_role`, validates credential expiry/revocation and Agent state, locks the credential for serialized event handling, and enforces per-Agent event-ID idempotency.
- Supported events: `heartbeat`, `task_started`, `task_succeeded`, `task_failed`. Heartbeats update liveness but do not verify an Agent. Task events require Owner-verified runtime identity, an exact task assignment, an eligible task state and Owner approval where `approval_required` is true.
- Runtime task start creates a server-side execution row and marks the Agent busy. Success/failure closes the execution, updates the task and returns the Agent to idle. Agent rows are locked before credential rows in both ingestion and suspension/issuance paths to avoid lock-order deadlocks. Runtime event history stores only bounded summaries and error codes, not arbitrary payloads, credentials or manuscript content.
- The database trigger permits the trusted service-role path to update only runtime liveness fields and busy/idle operational state. It still prevents the runtime from changing Agent identity, permission level, verification status, verification evidence or reactivating a suspended/disabled/failed Agent.

### Limitations and next gates
- No worker is connected, no runtime credential has been issued, and no Supabase migration or function has been deployed. All current tests use synthetic users and ephemeral PostgreSQL.
- This slice does not execute GitHub, email, payment, publishing, storage or other external tools. Tool grants remain governance records. A separate execution gateway must later check exact tool/resource grants, expiry/revocation, task binding and approval for every tool call.
- Automatic stale-heartbeat detection, worker rate limiting, challenge/response rotation, alert delivery and multi-runtime scheduling are not implemented. Until stale-heartbeat handling is added, a last healthy heartbeat is historical evidence, not proof that a worker is online now.
- The Owner credential issue/revoke UI is gated by the existing disabled-by-default Agent Office feature flag and the Owner membership check.

### Rollback
- Do not apply this migration to either hosted Supabase project as part of this Draft PR.
- If an isolated test deployment is later approved: stop the Agent Runtime Edge Function first, revoke all issued runtime credentials through the Owner RPC, export only required synthetic evidence, then apply a reviewed rollback that drops the runtime RPCs, event/credential tables and related indexes/policies. Do not drop the shared Agent Office guard function override without restoring the prior Owner-only guard from the parent migration.
- No rollback is needed for the current repository-only Draft PR.

## Permission model

| Level | Meaning | Current database behavior |
|---|---|---|
| L0 | View Only | Read department-scoped directory, tasks and approval requests. |
| L1 | Analyze | L0 plus scoped tool-grant, execution and audit-history reads. |
| L2 | Draft | Reserved for a future draft/artifact service; no direct write privilege is granted by this migration. |
| L3 | Execute Approved Actions | Can submit an approval request. It cannot execute an external action. A future trusted runtime must independently verify the approved request before execution. |
| L4 | Manage Assigned Resources | Can create/update tasks within assigned departments, with agent/department consistency checks. |
| L5 | Department Administrator | Can update ordinary agent operational status, skill mappings and tool-grant records within assigned departments. Cannot grant memberships, verify agents, approve owner-only actions, change immutable runtime evidence or reactivate a suspended/disabled/failed agent. |

**Owner is separate from L0–L5.** Owner identity is non-delegable and is not equivalent to L5. Only the explicit Owner can grant/revoke department memberships, create agent records, set verification/permission/runtime identity fields, approve/reject requests and invoke the global suspension RPC.

## Enforcement implemented

- All Agent Office tables have RLS enabled and anonymous privileges revoked. Schema migration: `20261219000100_agent_office_governance.sql`; directory/skill seed migration: `20261219000200_agent_office_registry_seed.sql`.
- Department membership is checked in SQL authorization helpers; users cannot self-enrol or elevate their own permission level.
- L3 approval requests are stored as pending. Only the Owner decision RPC can approve/reject them.
- L4 task creation/update is limited to the assigned department.
- L5 can manage operational agent status and tool-grant/skill records only in its department.
- Only the Owner can change verification status, permission level or runtime identity/health fields.
- An agent cannot be marked `verified` unless runtime identity, healthy runtime status, verification timestamp and a non-empty evidence reference are present. New profiles default to `unverified` and `not_connected`.
- Suspension/disable/failure revokes all active tool-grant records and writes an audit event. The runtime migration extends this trigger to revoke active runtime credentials. The runtime migration extends the same terminal-state trigger to revoke runtime credentials. The Owner suspension RPC records the supplied reason.
- Task creation/update, membership changes, approval decisions and agent suspension produce audit events.
- Execution history and audit events are read-only to authenticated members; direct browser writes are not granted.

## Important boundaries — not yet implemented

1. **No autonomous runtime is connected.** Agent profiles and skill files are instructions/metadata, not proof of running workers.
2. **Tool grants are governance records, not yet an external connector firewall.** Before any agent can invoke GitHub, email, payments, storage or other tools, a trusted server-side execution gateway must check agent identity, current status, department scope, exact tool/resource grant, expiry/revocation, task binding and approval state on every call. Direct connector access must not bypass this gateway.
3. **An approved request does not execute itself.** No external action is performed by the approval RPC.
4. **Execution records are currently read-only.** A separately authenticated worker identity and append-only event ingestion path must be designed and tested before workers can write execution history.
5. **Agent verification is an owner attestation gate, not cryptographic runtime attestation.** The evidence reference is required, but automated challenge/response verification and independent evidence validation are future work.
6. L2 draft-artifact service, department manager-agent assignment, live performance metrics, error telemetry and alerting are not connected.
7. No owner has been bootstrapped by this PR. The owner row must be inserted through a trusted, reviewed administrative process after the correct Auth user identity is verified. There is no self-service owner signup.
8. The migration has not been applied to either Supabase project. CI uses ephemeral PostgreSQL fixtures only.

## Owner bootstrap — future controlled setup

After an independently reviewed rollout to an approved environment, an authorized database operator must insert the verified Auth user UUID into `public.agent_office_owners`. Do not expose an owner-bootstrap form or allow an authenticated user to insert their own row. Do not put a real user UUID in repository documentation or fixtures.

## Suspension and revocation semantics

The suspension transaction updates the agent status, revokes all currently active database tool-grant records and records an audit event. This prevents a correctly designed future gateway from authorizing new calls. It cannot cancel an external request already in flight or revoke credentials held outside the gateway; those require runtime cancellation and provider-side credential isolation.

## Validation

The PR adds a synthetic SQL regression suite to the existing ephemeral PostgreSQL workflow. It covers anonymous denial, department isolation, L3/L4/L5 boundaries, owner-only membership and approval controls, verification evidence requirements, task audit events, suspension and grant revocation. The exact-head CI result is the authoritative status; a local/static check or a green unrelated PR is not a substitute.

## Rollback

This migration is additive. If rejected before deployment, close the Draft PR; no database rollback is needed. If a future approved environment applies it, rollback requires a separately reviewed migration that first exports/retains audit evidence and checks for dependent records. Do not drop the tables or delete audit history as an emergency shortcut.

## Authenticated API boundary

The Draft branch now includes `supabase/functions/agent-office/index.ts`, configured with `verify_jwt = true`. It accepts only an allowlisted website Origin, a public Supabase API key and a verified caller JWT. It creates the Supabase client with that caller JWT so database RLS and the Owner RPC checks remain authoritative. It does not read or use a service-role key.

- `GET` returns departments, agents, skill mappings, tool grants, tasks, executions, approval requests and audit events; RLS filters every result to the caller's permitted departments.
- `POST` supports scoped task creation, approval requests/decisions, Owner membership assignment, agent status updates/suspension, tool-grant creation/revocation and skill assignment/removal.
- Request bodies are bounded; malformed inputs are rejected; CORS requires an explicit `ORVANIA_ALLOWED_ORIGINS` environment allowlist.
- There is deliberately no endpoint to invoke external tools or execute an approved request. The API does not use service-role credentials or bypass RLS.

The function is not deployed. Before any approved deployment, configure exact allowed origins and standard public Supabase key variables in the target environment, validate Auth JWT verification and run hosted integration tests in an isolated project. Do not point this function at production until Owner bootstrap, the authenticated UI, security review and release approval are complete.

## Owner UI and feature gate

`agent-office.html` is the dedicated Owner workspace and is linked from the Command Center and Admin Portal. It provides the Agent directory, department summary, status controls, task creation, approval queue, tool-grant records, membership assignment, execution history and audit timeline. It uses the authenticated Agent Office Edge Function rather than direct browser writes.

`agent-office-config.js` defaults `enabled: false`. While disabled, the page makes no authentication or API request. When enabled, the page requires an Auth session and a successful `agent_office_is_owner()` RPC before requesting any directory data. An Admin/Editor role alone is not sufficient. The Owner page is not enabled in production by this PR.

For a future isolated test only: after applying both migrations and deploying the Edge Function to the approved disposable project, configure `supabase-config.js` with that test project's URL and public anon/publishable key, set `ORVANIA_ALLOWED_ORIGINS` to the exact isolated test origin, then enable the feature flag. Never add a service-role key to browser configuration. No such deployment or configuration has been performed.

## Tool authorization preflight — Draft PR #110

The authorization preflight is a server-side policy decision endpoint, not an execution gateway.

- `supabase/functions/agent-tool-authorize/index.ts` accepts machine-to-machine POST requests using the Owner-issued runtime bearer credential. It rejects browser Origin requests, bounds JSON to 4 KiB, validates exact field shapes, hashes the token and calls a service-role-only RPC. The service-role key is server-side only.
- `agent_office_authorize_tool_call` denies by default. It requires a valid, unexpired, unrevoked runtime credential; an Agent that is Owner-verified, runtime-healthy and currently busy; a task assigned to that Agent in the running state; an active exact `tool_key` + `resource_type:resource_id` grant at L3 or above; and an Owner-approved request matching the exact task, requested action, resource type, resource ID and SHA-256 payload digest.
- Every decision writes an Agent Office audit event with an allow/deny outcome and a bounded reason. The endpoint returns only the policy decision and reason; it never invokes GitHub, email, payments, publishing, storage or any other external tool.
- The preflight result is **not a durable execution permit**. Grant revocation, Agent suspension or approval changes can occur after the decision transaction commits. A future trusted tool gateway must revalidate immediately before each external call and ensure the external execution path cannot bypass the gateway. This PR does not provide that atomic execute path.
- Tests use the existing synthetic Owner, a synthetic Agent, task, tool grant and approval in ephemeral PostgreSQL. They verify exact scope, exact payload digest, task/approval binding, L3 minimum, grant revocation and service-role-only RPC access. No external action is executed.
- Rollback: disable the `agent-tool-authorize` Edge Function first, then drop only `public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)` in the isolated test environment. No table rollback is required. Do not remove the shared runtime credential or Agent Office migrations.

## Runtime freshness and rate limiting — Draft PR #111

- `agent_office_runtime_health` is a security-invoker view over the RLS-protected Agent registry. It derives `stale` when a previously healthy runtime has no heartbeat for at least two minutes, and returns heartbeat age in seconds. The Owner Agent Office dashboard displays the derived state and last-heartbeat age; no stored Agent verification or identity field is changed by this view.
- Runtime ingestion now has a database-side per-Agent event limit: up to 120 heartbeat events/minute and 30 non-heartbeat task events/minute. The existing per-Agent row lock serializes ingestion before the rate-limit trigger counts recent events. The Edge Function maps rate-limit rejection to HTTP 429; clients should back off before retrying.
- The view is query-time derived; no cron, scheduled job or background worker is introduced. A stale runtime is shown in the dashboard but no email/SMS/chat alert is sent. Heartbeat freshness is not proof of cryptographic worker identity beyond the Owner-issued credential.
- Tests verify stale-to-healthy transition, least-privilege view grants and rejection of the 121st heartbeat in a one-minute window using synthetic runtime events in ephemeral PostgreSQL.
- Rollback: remove the `before_agent_office_runtime_event_rate_limit` trigger, drop `agent_office_enforce_runtime_event_rate_limit()`, then drop `agent_office_runtime_health` in the isolated environment. No data table is added or removed. Do not drop the underlying runtime event/credential tables.

## Department Manager assignments — Draft PR #112

- Each department can have one explicit `manager_agent_id` pointing to an Agent profile. A composite foreign key binds the manager profile to the same department; a unique index prevents one Agent profile from being assigned to multiple departments.
- Only the non-delegable Owner can assign or clear the manager through `agent_office_assign_department_manager`. Direct browser updates to the departments table are not granted. Assignments are recorded in the append-only audit history.
- The Owner dashboard displays the assigned manager and provides a department-scoped profile selector. The UI explicitly explains that this is organizational metadata only.
- Manager assignment does not grant L5, any membership, tool grant, runtime credential or verification status. An unverified/unconnected profile can be named manager without being represented as an active runtime.
- SQL tests cover Owner-only assignment, same-department constraints, non-Owner denial, clearing and unchanged permission/verification values.
- Rollback: drop the assignment RPC, department manager composite FK, manager uniqueness index, `manager_agent_id` column and supporting Agent composite unique index in an isolated environment. No Agent or department rows need to be deleted.

## L2 Agent Draft Service — Draft PR #113

- Owner can set each Agent profile's maximum permission level L0–L5 through `agent_office_set_agent_permission_level`. No Agent or department manager can self-grant. L5 remains scoped and never becomes Owner authority.
- L2+ Agents with a valid runtime credential, Owner-verified identity, healthy runtime and an assigned running task can create/update private text drafts through `supabase/functions/agent-drafts/index.ts`. Draft types are allowlisted; title is limited to 120 characters and body to 50,000 characters. The database computes and stores the SHA-256 body digest.
- Drafts are private, department-scoped records. Browser roles have read-only access under RLS and no direct insert/update/delete. The service-role-only RPC is the only Agent write path.
- Owner can approve or reject a draft. Approval means internal draft review only; it does not publish, distribute, upload, send or execute anything. Reviewed drafts cannot be edited by the Agent.
- The Owner workspace displays draft content as escaped text and provides approve/reject controls plus the Agent permission-level selector.
- Tests use a synthetic L2 Agent and ephemeral PostgreSQL to verify Owner-only permission assignment, L2 create/update, digest integrity, Owner review, L1 denial, no direct browser writes and no publication state.
- Rollback: disable the `agent-drafts` Edge Function, then drop the draft RPCs and draft table/indexes/policies in the isolated environment. Do not remove the shared Agent permission-level column or runtime credential schema. No production migration has been applied.

## Runtime HMAC challenge/response and anti-replay — Draft PR #114

- Agent Runtime event ingestion, Tool Authorization preflight and Agent Draft creation/update now require three signed-request headers: `X-ORVANIA-Timestamp`, `X-ORVANIA-Nonce` and `X-ORVANIA-Signature`.
- The shared `supabase/functions/_shared/runtime-auth.ts` signs/verifies HMAC-SHA256 over the timestamp, UUID nonce, HTTP method, exact URL path and SHA-256 of the raw request body. The runtime credential token is the HMAC key. Signature comparison is constant-time.
- Timestamp skew is limited to ±60 seconds. A service-role-only `agent_office_consume_runtime_nonce` RPC locks the Agent before the credential, rechecks credential validity/revocation, stores each nonce once and removes expired nonce rows. Nonces expire after two minutes; replay returns HTTP 409. Invalid/stale proofs return HTTP 401.
- The nonce table has RLS enabled and no browser/service-role direct table grants; the security-definer RPC is service-role-only. All three machine endpoints verify the signature and consume the nonce before calling their protected RPC.
- HMAC protects against replay of a captured signed request; it does **not** make a compromised bearer token safe. The runtime token remains a secret and must be revoked immediately if compromised. Worker clocks must remain synchronized within the allowed skew.
- Deno tests cover exact-body acceptance, modified-body rejection, stale timestamps and path binding. SQL tests cover one-use nonce, replay denial, timestamp window, revoked credential and browser isolation.
- Rollback: disable the three custom-token Edge Functions or revert them to the prior bearer-only version, then drop the nonce RPC/table in the isolated environment. Do not remove runtime credentials. No production worker or credential is configured.

## Runtime incident grouping and Owner triage — Draft PR #115

- Additive migration `20261219000900_runtime_incidents.sql` creates department-scoped `agent_office_incidents` and append-only `agent_office_incident_events`. Both tables have RLS; browser roles have read-only access and no direct insert/update/delete privileges.
- A database trigger observes trusted `task_failed` runtime events emitted through the service-only ingestion RPC. It groups repeated failures for the same Agent and error code into one open incident, increments occurrence count, updates last-seen time and appends one source-linked event per failure. Security-related error codes are marked critical; ordinary task failures are high.
- Owner-only `agent_office_update_incident` supports acknowledge and resolve transitions. It appends a timeline event and an Agent Office audit record. Resolved incidents are not silently reopened; a later failure creates a new incident record.
- The authenticated Agent Office API returns RLS-scoped incidents and incident events and exposes an Owner-RPC-backed `update_incident` action. The Owner workspace displays the incident queue and provides Acknowledge/Resolve controls.
- The incident queue is in-app only. No email, SMS, webhook, external notification, scheduled stale-heartbeat scan, automatic suspension or background alert delivery is implemented by this slice.
- CI adds an ephemeral PostgreSQL test that creates a synthetic verified runtime, starts/fails two synthetic tasks through the real service-only ingestion RPC, checks incident grouping and append-only event history, verifies department read scope and non-Owner denial, then acknowledges/resolves as the synthetic Owner. Playwright covers the Owner incident triage controls. Static API/UI contract validation is included.
- Exact-head workflow [#50484570985](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50484570985) on `f17b5fdb8f5268edd809e674842f4b98eb094ef0` passed all three jobs: PostgreSQL migration/RLS/incident tests, Deno and static contracts plus Playwright, and disposable ClamAV EICAR integration. The initial test-first RED [#50483946674](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50483946674) failed because the migration was not yet implemented; follow-up runs caught and fixed SQL quoting, service-only ingestion fixture and UI dialog-handler ordering.
- No migration or function has been deployed to either Supabase project. The feature flag remains disabled. No runtime credential, worker, external alert, production record or tool execution was used.

### Incident migration rollback
If an isolated deployment is explicitly approved in a future change, first stop runtime ingestion, preserve only required synthetic incident evidence, then remove the runtime-failure trigger and its trigger function, Owner triage RPC, incident policies/indexes/tables in reverse dependency order. This PR itself is repository-only and requires no rollback.

## Owner-triggered stale runtime incident scan — Draft PR #116

- Additive migration `20261219001000_stale_runtime_incident_scan.sql` adds authenticated, non-delegable Owner RPC `agent_office_scan_stale_runtime_incidents`. It inspects the existing RLS-invoker runtime-health view and creates a high-severity `STALE_HEARTBEAT` incident for verified Agents whose heartbeat is stale. The requested threshold is bounded from 120 to 3,600 seconds.
- New incidents append a `stale_heartbeat` timeline event and an audit event. Repeated manual scans update the existing incident's last-seen/summary but do not increment failure occurrence count or spam the timeline. A resolved incident is not reopened by the scan; another scan after continued staleness can create a new incident.
- Owner UI adds a **Scan stale runtimes** action to the in-app incident queue. The authenticated Edge Function validates the threshold and calls the Owner-only RPC. No cron, scheduler, automatic suspension or external notification is created.
- CI adds an ephemeral PostgreSQL test that makes one synthetic verified Agent stale, proves a department analyst cannot run the scan, verifies one incident is created and repeated scans are idempotent, then restores heartbeat evidence and resolves the incident as Owner. Playwright covers the Owner scan control.
- No hosted Supabase migration/function deployment, runtime credential issuance, worker connection or production data change was performed.

### Stale scan rollback
If this isolated-only feature is deployed under a separately approved rollout, remove the Owner scan RPC and its execute grants, then restore the prior incident-event type check constraint to its previous allowlist. No rollback is needed for this repository-only Draft PR.

## Seven-day Agent performance summary — Draft PR #117

- Additive migration `20261219001100_agent_performance_summary.sql` creates the read-only `agent_office_performance_summary` security-invoker view over existing execution history. It reports seven-day execution count, succeeded/failed count, success percentage, average execution duration and last execution time.
- The view explicitly requires `agent_office_has_access(department_id,1)` in addition to inheriting RLS from the Agent and execution tables. Performance summaries are therefore limited to Owner and department members with at least L1 Analyze access; L0 directory readers do not receive performance telemetry.
- Agent Office GET returns the derived view and the Owner workspace displays performance summaries. Values are calculated from recorded executions; the UI does not invent scores or accept Agent-supplied metric values.
- CI uses synthetic verified runtime credentials and three tasks (two succeeded, one failed) through the existing service-only runtime ingestion RPC, then verifies 3 executions, 2 successes, 1 failure, 66.7% success, duration availability and department RLS. The test also verifies Finance cannot see Technology Agent performance.
- Performance data is only as complete as the recorded execution history. No worker telemetry feed, CPU/memory/resource metrics, scheduled aggregation or external monitoring is implemented. No migrations/functions were deployed to either Supabase project.


## Isometric Virtual Agent Office — Draft PR #120

- Added `virtual-agent-office.html`, a responsive single-window office floor with department zones and clickable Agent desks. The visual layer is a CSS isometric-style floor; it does not create or simulate autonomous workers.
- The page reuses the existing `agent-office-config.js` feature flag, Supabase browser-safe URL/public key, Supabase Auth session, non-delegable `agent_office_is_owner()` RPC and JWT-authenticated `agent-office` Edge Function GET. It does not create a second workforce registry or bypass RLS.
- The floor shows directory profiles, assigned tasks, department, permission level, verification status, runtime health and latest recorded runtime event. A task without an Agent assignment is explicitly labelled **Unassigned**.
- A runtime is labelled **Connected** only when its Agent is Owner-verified and the derived runtime-health record says `healthy`; stale heartbeat is labelled **Stale heartbeat**. Missing health/verification evidence is labelled **Not connected** even if a profile's descriptive status says busy/active.
- The Owner view refreshes from the authenticated API on demand and every 30 seconds while the page is visible. It does not claim token/cost/CPU/memory telemetry, scheduled alerts, background agent execution or external tool invocation.
- The page is feature-gated and remains disabled by default. No production Auth, database, RLS, Edge Function, feature flag, secrets, runtime credentials or deployment settings were changed.
- Playwright tests in `tests/virtual-agent-office.spec.js` cover disabled-by-default behavior, Owner denial before data load, desk/task rendering, recorded activity, department filtering and unassigned task attribution. Exact-head GitHub Actions is the authoritative result.
- Rollback before merge: close Draft PR #120. If later deployed, remove the Virtual Office link and page, but retain the existing Agent Office governance/runtime tables and APIs.


## Department Manager L4 inbox — Draft PR #161

- Additive migration `20261219001300_department_manager_inbox.sql` exposes `agent_office_manager_coordination_inbox()`, a stable security-definer RPC that requires at least one active department membership at L4 or above for the authenticated user.
- The RPC returns only the member's active L4 departments, work packages addressed to those departments, each package's plan title (not the company-wide objective), and handoff events for those departments. It does not return the Owner's full coordination snapshot, the full Agent directory, credentials, runtime health, company-wide plan objectives or other departments' records.
- The Edge Function checks the non-delegable Owner grant first. Owner accounts retain the full Owner dashboard. Non-Owner accounts receive only the L4 manager inbox; their POST requests are restricted to `respond_work_package`. The existing database response RPC independently rechecks L4 membership for the exact package department.
- The Agent Office page is role-adaptive after sign-in: Owners receive the full governance dashboard; active L4 members receive a separate Department Manager workspace; accounts without either authority receive no directory or department data.
- Manager responses are limited to accept, decline or request information. They append handoff and audit records but do not create Agent tasks, change Agent permissions, assign manager profiles, issue credentials, activate runtimes or execute tools. The Agent profile assigned as a department's organizational manager remains separate from a human user's L4 authorization.
- CI adds a disposable PostgreSQL test for L4-only access, Technology/Finance cross-department isolation, L3 denial and company-objective non-disclosure, plus Playwright tests for manager response and denied access. No hosted Supabase migration/function deployment or live account assignment is performed by this PR.
- Rollback before merge: close Draft PR #161. If a future isolated rollout is explicitly approved, disable the manager UI/API path and drop the manager inbox RPC; preserve the underlying coordination records and existing response RPC unless a separately reviewed data-retention plan authorizes otherwise.


## Owner Operations Overview — Draft PR #170

- Adds a read-only Operations Overview to the existing Owner Agent Office, reusing the canonical Owner-authorized GET snapshot; no new tables, RPCs, credentials or write actions are introduced.
- Shows queued/assigned, running, failed and unassigned task counts, open incidents and pending department handoffs.
- Shows per-department Agent counts, verified profiles, healthy/stale runtime-health records, open tasks and pending handoffs.
- Surfaces only evidence-backed operational exceptions: stale runtime-health rows, open incidents, unassigned open tasks, failed tasks and pending handoffs. No synthetic/live status is inferred.
- The Department Manager view is unchanged and remains restricted to its L4 department inbox; the new overview is rendered only in the Owner dashboard.
- Empty states explicitly say when no operational exceptions or department data are present. The feature remains behind the existing disabled-by-default Agent Office gate.
- Automated validation includes synthetic Playwright coverage and a static contract check. CI evidence is tied to the exact PR head; no staging visual review is implied.
- No hosted Supabase migration/function deployment, feature-flag activation, runtime credential, worker, external tool execution, merge, deployment or production change.
