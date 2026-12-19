# ORVANIA Approval Envelope Contract

**Status:** Proposed contract for review; design-only.  
**Applies to:** Agent Office approval requests and any future connector execution authorization.  
**Does not authorize:** Provider dispatch, gateway activation, credential issuance, production changes, or treating an approved task as an execution permit.

## 1. Security boundary

An Owner-approved request is evidence that a human approved one immutable action description. It is not, by itself, permission to execute that action. A future dispatcher must independently revalidate the current Agent, grant, runtime credential, task, approval lifecycle, connector policy, and one-time permit under the agreed lock order.

The existing `approval_required` task flag remains a workflow gate. It must not be interpreted as a generic grant to execute arbitrary tools or payloads. Task approval and action authorization must be distinguishable in both storage and UI. No legacy approval row may be silently upgraded into an action authorization.

## 2. Canonical action envelope

A future action-approval request must persist an immutable, versioned envelope with at least these fields:

| Field | Required meaning |
|---|---|
| `schema_version` | Explicit contract version; unknown versions fail closed. |
| `agent_id` | Exact Agent identity requesting the action. |
| `department_id` | Exact department binding; must match the Agent and task. |
| `task_id` | Exact task context; must be assigned to this Agent and department. |
| `requested_action` | Exact tool/action key; must equal the authorized grant's `tool_key`. No prefix, alias, or fuzzy matching. |
| `resource_type` | Exact resource category presented to the Owner. |
| `resource_id` | Exact resource identifier, or explicit null only where the action contract permits a collection-level action. |
| `grant_scope` | Exact opaque scope string from the matching grant. This is separately persisted; it must not be guessed by concatenating or parsing resource fields. |
| `required_permission_level` | Integer 0–5 required by the action contract. The grant's permission level must be greater than or equal to this value. |
| `payload_sha256` | SHA-256 of the exact canonical payload bytes; required, lowercase 64-character hex. |
| `envelope_sha256` | SHA-256 of the canonical serialization of the complete envelope, including all binding fields and payload digest. |

The envelope must not contain bearer tokens, provider secrets, connection strings, or other credentials.

### 2.1 Grant binding

Authorization requires one active grant for the same Agent with all of the following exact conditions:

- `grant.agent_id = envelope.agent_id`
- `grant.tool_key = envelope.requested_action`
- `grant.resource_scope = envelope.grant_scope`
- `grant.permission_level >= envelope.required_permission_level`
- `grant.revoked_at IS NULL`
- `grant.expires_at IS NULL OR grant.expires_at > transaction_timestamp()`

No wildcard, parent-scope, substring, case-folded, or implicit scope inheritance is permitted in this first contract. If broader scope semantics are later required, they need a separate versioned policy and tests. Resource type/ID are human-visible resource bindings; the exact opaque grant scope is the authorization key. The Owner must see both before deciding.

## 3. Canonicalization and digest

- Use RFC 8785 JSON Canonicalization Scheme (JCS) with a pinned implementation and versioned test vectors.
- Reject duplicate keys, invalid UTF-8, BOM, lone surrogates, non-NFC strings, unsupported numeric values, excessive nesting, and over-limit input before hashing.
- Canonicalize the complete envelope, not only the payload. Include the schema version, Agent/department/task IDs, action, resource fields, exact grant scope, permission level, and payload digest.
- The payload digest is computed from the exact canonical payload bytes; the envelope digest is computed from canonical envelope bytes.
- The Owner decision UI must display the same immutable values that are covered by `envelope_sha256`. Any change requires a new request and a new decision.
- Never accept a digest supplied by the requester as proof. Recompute it server-side from validated stored fields and canonical payload bytes.

Provider, connection, adapter-version, and secret-version-reference bindings are mandatory additions before any provider-specific execution approval is enabled. They must be included in the envelope digest. Until those fields are defined and stored, the action approval remains non-dispatchable.

## 4. Request creation and row-lock protocol

A future request-creation RPC/trigger must not rely on foreign-key checks as its first serialization mechanism.

1. Validate shape, bounds, schema version, and digests.
2. Resolve candidate Agent/task IDs without locks only.
3. Lock Agent first; re-read and validate department, non-terminal status, Owner-verified identity, and healthy runtime evidence as required by the action class.
4. Lock matching grant rows in deterministic primary-key order; revalidate exact action/scope/permission/expiry/revocation.
5. Lock runtime credentials in deterministic primary-key order if the operation touches credential state.
6. Lock task; revalidate Agent, department, task lifecycle, and approval-required semantics.
7. Insert request only after the relevant parent rows are locked and revalidated; then audit in the same transaction.

The request must have a non-null payload digest and a non-null complete envelope digest. Direct browser INSERT must be removed when the guarded RPC is introduced. The requester identity must come from the authenticated session, never from caller-controlled fields.

## 5. Owner decision

The Owner decision RPC must re-read and revalidate every binding after locks. At minimum:

- Agent ID and department match the stored envelope.
- Agent is not suspended, disabled, or failed; verification is current and runtime health satisfies the action's policy.
- The exact grant remains active, unexpired, and sufficiently privileged.
- Task still belongs to that Agent and department and remains in an eligible pre-execution state.
- Payload and envelope digests recompute to the stored immutable digests.
- The request is still pending and has not already been decided.
- No active execution exists where the task policy forbids approval after execution begins.

Persist the human Owner as `actor_user_id`; do not populate `actor_agent_id` with the target Agent. The audit event must include the envelope digest and request ID, but never secret values or unnecessary payload contents.

An Owner approval must not silently modify grants or Agent state. If the grant or envelope changed, fail closed and require a new request. The Owner's decision is a decision record, not a bypass around missing grants.

## 6. Runtime and future dispatch checks

The runtime task-start path must not treat the existence of any approved row for the task/Agent as sufficient action authorization. For an action-bound request it must match the exact envelope and grant tuple. A generic task-gate approval may only satisfy the task workflow flag; it cannot authorize an external tool call.

Before a future dispatch marker can commit, the gateway must revalidate and bind:

- exact Agent, task, execution ID, runtime identity, and active credential;
- exact grant ID/key/scope/permission and current expiry/revocation state;
- exact approved request ID, action, resource, payload digest, and envelope digest;
- provider, connection, adapter version, secret version reference, and connector kill-switch policy;
- a unique one-time permit and provider idempotency key.

All rows must be locked and checked under the global lock order. The dispatch marker is the boundary after which the action may have been attempted; crash recovery must reconcile using the same provider idempotency key or mark the outcome unknown. Never create a second logical action to recover an ambiguous outcome.

## 7. Lifecycle and immutability

- Request envelope fields and digests are immutable after insertion.
- Decision fields are written only once by the Owner decision RPC.
- A decided request cannot be edited back to pending.
- Future revocation must be an explicit audited lifecycle transition with Agent-first locking; it must not erase the historical Owner decision.
- A one-time execution permit is a separate record with its own issuance, claim, dispatch, reconciliation, cancellation, and expiry states.
- A second issuance key cannot create a second permit for the same approved action.
- Legacy rows lacking payload/envelope digests are not dispatchable and must not be auto-migrated to approved action requests.

## 8. Required regression and concurrency tests

1. Reject null, malformed, uppercase, short, or non-hex payload/envelope digests.
2. Reject duplicate JSON keys, escaped-equivalent duplicate keys, invalid UTF-8, BOM, lone surrogates, non-NFC strings, unsupported numbers, excessive depth, and oversized envelopes.
3. Change each binding field independently and prove the envelope digest changes.
4. Reject action/tool-key mismatch, grant-scope mismatch, resource mismatch, permission downgrade, expired grant, revoked grant, wrong Agent, wrong department, and wrong task.
5. Reject approval when Agent is terminal, unverified, unhealthy, or task is no longer eligible.
6. Reject non-Owner decision and prove no approval/audit state changes.
7. Prove the Owner UI fields exactly match the hashed envelope.
8. Prove generic task approval cannot authorize a connector/tool call.
9. Race grant revocation, credential revocation, Agent suspension, task cancellation, approval decision, and dispatch marker in both lock-winner orders; verify deterministic outcomes and no deadlocks.
10. Prove duplicate issuance returns the same permit only for the same immutable envelope and issuance key; altered or second-key issuance fails.
11. Crash/fault-inject before and after dispatch marker; never issue a second logical action after an ambiguous provider outcome.
12. All provider tests use mocks and synthetic credentials; no real external action is invoked.

## 9. Existing implementation compatibility constraints

The current Agent Office implementation was inspected before defining the future contract. The following differences are intentional migration requirements, not permission to reinterpret legacy records:

- The current grant table stores `tool_key`, `resource_scope`, and permission level 0–5. The UI labels the scope “Exact resource scope” and currently gives an example such as `repository:owner/repo`. Preserve the exact stored scope string; do not normalize, split, concatenate, or infer it during authorization.
- The current tool-authorization preflight derives its scope as `resource_type || ':' || resource_id`. This is not equivalent to the explicit `grant_scope` field in this contract. A future action-envelope implementation must add and persist the explicit scope and change the authorization API to receive and compare that exact value. It must not silently fall back to the derived legacy scope. Existing preflight behavior remains non-dispatchable and must not be represented as satisfying this contract.
- The current preflight hard-codes a minimum grant level of L3. The UI labels L0 View, L1 Analyze, L2 Draft, L3 Approved action, L4 Manage resources, and L5 Department admin. A future action catalog must define the required level for each exact action on the trusted server side; the requester/Agent must not choose or lower it. The decision is then checked as `grant.permission_level >= required_permission_level`. Do not assume that all actions have the same threshold.
- The current preflight receives `tool_key` and `requested_action` as separate inputs and does not itself assert that they are equal. The future contract requires exact equality (or a separately versioned, server-owned action-to-tool mapping); never accept a caller-selected translation. Preserve the Agent registry's own `permission_level` as a separate ceiling as well: both the Agent's level and the matching grant's level must meet the trusted action catalog's required level.
- The current approval-request table has no `grant_scope` or `envelope_sha256` column, and `payload_sha256` is nullable. The existing Owner decision screen shows action, resource type, summary, department, and Agent, but not the complete resource/scope/permission/digest tuple. These rows and screens are legacy workflow approvals, not action-envelope approvals.
- The current Owner UI must gain a distinct action-approval review presentation before action approvals can be enabled. It must show every digest-covered field in a human-readable, unambiguous form, including exact action, resource type and ID, exact grant scope, required permission level, payload digest, envelope digest, and (before provider-specific execution) provider, connection, adapter version, and secret-version reference. Generic task workflow approvals must remain visibly separate and must never be presented as authorization to invoke a tool.
- The current preflight requires a non-null resource ID, while the legacy approval table permits null. A future action catalog must explicitly declare whether a particular action supports a collection-level null resource ID; absent that declaration, reject null. Never infer that null means “all resources”.

Implementation must include migration tests proving that legacy approval rows remain non-dispatchable and that no implicit conversion of the current derived scope, nullable payload digest, or coarse task approval can satisfy an action-envelope check.

## 10. Rollout gate

This contract is design-only until an implementation PR includes schema, guarded RPCs, RLS changes, runtime checks, UI display, canonicalization test vectors, concurrency tests, and exact-head CI. An independent security review must clear the full lock graph and connector bypass controls. No hosted Supabase changes, secrets, live workers, external dispatch, production enablement, merge, or deployment are included in this proposal.
