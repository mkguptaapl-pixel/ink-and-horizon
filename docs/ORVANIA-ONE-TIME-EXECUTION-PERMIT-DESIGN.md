# ORVANIA One-Time Execution Permit — Design Proposal

**Status:** Draft design only. No executor, connector dispatch, hosted migration, or production capability is implemented by this document.

**Design revision:** v2 — addresses the independent review on PR #134. This revision is a specification, not proof that the repository or hosting platform already enforces these controls.

## 1. Purpose and security boundary

The Agent Tool Authorization preflight in Draft PR #133 is an authorization snapshot. It proves that a particular runtime credential, Agent, task, grant, Owner approval, resource, action, and payload digest match at the time of the check. It does **not** reserve or consume the approval and does not make a later external action safe.

A future execution gateway must close the time-of-check/time-of-use gap. It must be the only path to external connectors. Browser clients, Agent Office UI, general-purpose Agents, and ordinary runtime workers must never receive provider credentials or a direct dispatch capability.

This proposal is a design gate, not an implementation or release authorization. Every requirement marked **MUST** is a future acceptance criterion. If a hosting, connector, or network platform cannot enforce a requirement, that limitation must be recorded as a residual risk and the affected connector must remain disabled.

## 2. Security invariants

1. One Owner approval authorizes at most one immutable action envelope and at most one logical provider operation.
2. A permit is bound to exactly one Agent, department, task, runtime credential identity, tool, provider/connection, adapter version, resource type, resource identifier, action, canonical payload, and provider idempotency key.
3. A permit's binding fields never change after insertion. State, lease, timestamps and provider outcome fields are separately controlled mutable lifecycle data.
4. Only a dedicated, isolated gateway identity may issue, claim, dispatch, reconcile, or finalize permits.
5. Issuance atomically revalidates and locks all relevant authorization state, reserves the approval, and inserts the unique permit in one database transaction.
6. No network/provider call occurs while database row locks are held.
7. A pre-dispatch lease can be reclaimed safely; a permit past the dispatch marker can never be reclaimed for a second logical dispatch.
8. Retries and reconciliation refer to the same permit and stable provider idempotency key. A new key is never generated to retry an uncertain operation.
9. Revocation before the dispatch marker prevents dispatch. After the marker, revocation blocks future logical actions but cannot promise cancellation of an already-sent provider request.
10. Exactly-once external effects are never claimed unless the provider contract supplies idempotency or reliable operation lookup sufficient to establish the result.
11. No alternate endpoint, UI path, runtime RPC, model tool, plugin credential, or network route may bypass the gateway.
12. The global execution kill switch defaults to disabled and is checked transactionally at the dispatch boundary.

## 3. Canonicalization and digest contract

### 3.1 Accepted input

The gateway MUST receive a bounded raw UTF-8 JSON document, not an already-parsed JSONB value supplied by an untrusted worker. The parser MUST:

- Reject invalid UTF-8 and a UTF-8 BOM.
- Reject duplicate object keys, including keys that become equal after JSON escape decoding.
- Reject lone Unicode surrogate code points and invalid JSON escapes.
- Require every string to already be Unicode NFC; reject non-NFC strings rather than silently rewriting user data.
- Reject non-finite numbers, negative zero, and integers outside the safe IEEE-754 integer range.
- Enforce a documented maximum raw byte length, nesting depth, collection count, and string length before database insertion.
- Reject unknown envelope fields. Schema evolution requires a new envelope schema version.

### 3.2 Canonical representation

Use RFC 8785 JSON Canonicalization Scheme (JCS) after strict parsing and validation. Pin the implementation and conformance-test vectors. Record:

- `envelope_schema_version`
- `canonicalization_version` (for example, `RFC8785-JCS-v1`)
- `canonical_envelope_bytes` or an equivalently unambiguous canonical representation
- `envelope_sha256`

The gateway computes the canonical bytes and digest from the exact validated envelope that it will dispatch. It MUST NOT trust a digest supplied by an Agent, browser, runtime worker, or caller as proof of payload identity. The approval record must gain a non-null approved-envelope digest (and schema/canonicalization version) populated only by the Owner decision transaction after the Owner-visible review; the current `payload_sha256` remains a compatibility field, not full consent binding. Because the provider idempotency key is included in the immutable envelope, it must be generated and fixed before that Owner decision, then copied unchanged into the permit; generating it only at permit issuance would make the approved digest impossible to reproduce.

Compute a domain-separated digest over the entire canonical envelope:

```text
SHA-256(
  UTF8("ORVANIA:EXECUTION-ENVELOPE:v1") ||
  0x00 ||
  canonical_envelope_bytes
)
```

The payload digest may also be retained for compatibility with the existing preflight approval tuple, but it is not a substitute for the whole-envelope digest. At issuance, the gateway MUST verify that the payload represented in the envelope matches the payload digest approved by the Owner. At dispatch, the adapter MUST send the payload represented by those same canonical bytes; it must not rebuild or mutate the payload from separate mutable fields. The Owner approval itself MUST bind the whole immutable envelope digest (or an equivalent versioned immutable envelope record), not merely the current payload digest/action/resource tuple. The approval UI must display the provider/connection, tool, adapter version, resource, action, payload and credential-version reference before the Owner decides. The approval decision RPC must persist the exact approved envelope digest atomically with the decision. The current approval schema stores only a payload digest and does not bind tool/provider/adapter identity; extending the schema, decision UI and RPC is a prerequisite, otherwise the gateway cannot prove the Owner approved this exact provider operation.

JCS does not normalize strings or preserve arbitrary-precision numeric values. The NFC and number restrictions above are therefore explicit input validation rules, not assumptions about JCS. Any future change to these rules requires a new canonicalization version and test vectors.

## 4. Immutable action envelope and permit record

### 4.1 Immutable binding fields

The immutable envelope MUST include:

- Envelope schema and canonicalization versions.
- Agent ID, department ID, task ID, active execution ID, Owner approval request ID.
- Runtime credential row ID (identity only; never the bearer token or token hash).
- Tool key, provider identity, provider connection/account identity, adapter name and adapter version.
- Resource type and exact resource identifier.
- Requested action and the complete validated action payload.
- Owner-approved payload digest and whole-envelope digest.
- Provider idempotency key.
- A reference to the provider secret's stable identity/version, where applicable; never the secret value, access token, or credential material.

The envelope MUST NOT contain secrets, bearer tokens, passwords, private signing keys, or secret-manager values. A secret reference identifies the approved credential version without disclosing it.

### 4.2 Suggested table shape

`execution_permits`:

- `id uuid primary key`
- `approval_request_id uuid not null unique` — the final database guard for one permit per approval.
- `issuing_principal_id uuid not null` — authenticated gateway caller identity bound to the issuance request.
- `issuance_request_key_sha256 char(64) not null` — one-way digest of the gateway-generated opaque request key; enforce uniqueness on `(issuing_principal_id, approval_request_id, issuance_request_key_sha256)`. Never persist the raw issuance key.
- `agent_id uuid not null`, `department_id uuid not null`, `task_id uuid not null`, `execution_id uuid not null`
- `runtime_credential_id uuid not null`
- `tool_key text not null`, `provider_key text not null`, `provider_connection_id text not null`
- `adapter_name text not null`, `adapter_version text not null`
- `resource_type text not null`, `resource_id text not null`, `requested_action text not null`
- `envelope_schema_version text not null`, `canonicalization_version text not null`
- `canonical_envelope_bytes bytea not null`, `envelope_sha256 text not null`
- `payload_sha256 text not null`, `provider_idempotency_key text not null unique`
- `provider_secret_reference text` — reference only, never secret material.
- `state text not null`
- Lifecycle timestamps, claim owner/lease, provider reference and bounded outcome metadata.

Constraints MUST validate digest encoding, state values, required lifecycle timestamps, expiry ordering and uniqueness. `execution_id` MUST reference `agent_office_executions(id)` with restrictive deletion behavior. Under lock, issuance and dispatch MUST verify that the referenced execution's `task_id`, `agent_id`, `department_id` and `runtime_identity` exactly match the permit envelope and that its state is `running` with `finished_at IS NULL`; the FK alone does not prove those cross-row bindings. Foreign keys to authorization/audit records must use restrictive deletion behavior; execution history must not cascade-delete.

### 4.3 Immutability enforcement

A database trigger or equivalent database-enforced mechanism MUST reject changes to every binding field after insertion, including canonical bytes, all IDs, provider/adapter identity/version, action/resource fields, both digests, issuance request key, provider idempotency key and secret reference. Only explicitly enumerated lifecycle columns may change through guarded transition RPCs.

A hash comparison in application code alone is insufficient. The database must prevent mutation, and the gateway must verify the stored envelope digest before dispatch.

## 5. Approval reservation and issuance idempotency

### 5.1 Approval lifecycle

The intended approval lifecycle is:

- `pending`
- `approved_available`
- `reserved`
- `consumed`
- `rejected`
- `revoked`
- `expired`

The existing preflight currently recognizes the repository's `approved` state. These proposed lifecycle names are a future schema design and MUST NOT be mistaken for states already implemented.

The transition from available approval to `reserved` and insertion of its unique permit MUST commit atomically. A unique `approval_request_id` constraint is the final concurrency guard, not an application-only check. Before that transition, the approval record must already contain the exact immutable envelope digest that the Owner reviewed and approved. The Owner decision operation must lock and revalidate the full envelope reference; changing provider, connection, tool, adapter version, secret reference, resource, action or payload after the decision invalidates the approval and requires a new Owner decision. A digest that is not accompanied by a clear Owner-visible envelope review is not meaningful consent.

### 5.2 Retry and conflict rules

- `issuance_request_key` MUST be generated by the trusted gateway using a cryptographically secure random source with at least 256 bits of entropy; callers/Agents cannot choose or override it. Store a one-way digest for lookup/uniqueness, scope it to the issuing principal and approval, and do not treat it as an authentication credential. The trusted gateway generates the provider idempotency key before the Owner decision, stores it with the proposed approval envelope, and includes it in the whole-envelope digest. The Owner-visible review labels it as a system-generated idempotency reference. Permit issuance copies this exact key from the approved envelope; it does not generate or replace it. The key is validated against provider constraints, persisted before dispatch, and never regenerated for retries.
- Same `issuance_request_key` + byte-for-byte identical canonical immutable envelope: return the existing permit; do not insert another.
- Same issuance key + any changed immutable field: reject with a conflict and audit the mismatch.
- Different issuance key + approval that already has a permit: reject; never create a second permit, even if the caller claims the earlier request was lost.
- Same approval ID but changed payload, provider, adapter version, resource, action, task, Agent, credential or secret reference: reject and require a new Owner approval.
- A retry MUST look up and return the durable existing permit; it MUST NOT create a fresh provider idempotency key.

### 5.3 Reservation recovery and revocation

A reserved approval is not automatically released merely because a request or worker lease times out. The unique permit remains the durable authority.

If a gateway crashes after reservation but before dispatch, a worker may reclaim the same `issued` or pre-dispatch `claimed` permit under the same immutable envelope. The approval remains reserved.

If approval revocation, task cancellation, grant/credential revocation or Agent suspension wins before the dispatch marker, the same transaction MUST mark the permit `cancelled` (or `expired` where applicable) and the approval `revoked`/terminal. A cancelled or expired permit is never reissued. A new action requires a new approval.

After the dispatch marker, the approval is considered consumed for that one logical action. Revocation can prevent further actions but cannot erase the already-authorized in-flight operation. The gateway records the revocation and follows provider cancellation/reconciliation rules where supported.

## 6. Global database lock order

All multi-row permit, authorization, revocation and cancellation operations MUST use this single order, omitting rows that are not relevant but never acquiring a later class and then an earlier class:

1. Agent row.
2. Tool-grant rows, sorted by primary key.
3. Runtime-credential rows, sorted by primary key.
4. Task row.
5. Active execution row.
6. Approval-request row.
7. Execution-permit row.
8. Global execution-policy / kill-switch row.

Within a class, acquire locks in deterministic primary-key order. Do not acquire a lock in a lower-numbered class after a higher-numbered class. Any additional shared row class must be assigned a documented position before implementation.

### 6.1 Resolving IDs without reversing the order

When a token hash or permit ID is used to discover the Agent, an initial non-locking lookup may resolve candidate IDs only. The transaction then locks the Agent first, locks the remaining rows in the order above, and re-reads/revalidates every lookup result under lock. If any mapping changed, abort and retry from the beginning. A non-locking lookup is never authorization evidence.

### 6.2 Existing mutation paths are prerequisites

Before a permit migration is implemented, inspect and update every existing function/trigger that touches these records, including Agent suspension/failure, runtime credential revocation, tool-grant revocation, task status changes/cancellation, approval decision/revocation and permit lifecycle transitions.

The current repository code has these observed behaviors on the #133 base:

- The Agent status trigger updates the Agent row, then revokes tool grants before runtime credentials. This matches the relative order of those row classes.
- Runtime event ingestion resolves the credential's Agent ID without a row lock, then locks Agent, credential and task in that order; after re-reading the credential under lock it preserves the proposed relative order. It inserts the execution row after locking the task on `task_started`, and locks the existing execution after the task on completion/failure; the proposed execution-row lock class therefore follows task and precedes approval/permit.
- The Owner runtime-credential revoke RPC currently updates/locks the credential row first, then reads Agent department metadata without locking Agent. It MUST be refactored to resolve the Agent ID without a lock, lock Agent first, then lock and revalidate the credential.
- The Owner approval-decision RPC currently updates a pending approval row directly and supports only `approved` or `rejected`; it does not lock Agent, grant, credential or task first. The current approval table has only `pending`, `approved` and `rejected` states. The future reservation/revocation lifecycle therefore requires a coordinated schema/RPC change; it is not present today.
- Task status is currently writable through the department-scoped task table policy and audited by a trigger; the observed schema includes `cancelled`, but no dedicated cancellation RPC was found in this migration. Before permit work, task cancellation/status transitions that can affect an approval must be routed through a guarded transaction that acquires Agent and any relevant grants/credential before task, active execution, approval and permit rows. Direct table updates must not remain an alternate cancellation path.
- Tool-grant mutation is also currently directly writable: authenticated L5 members have table-level `UPDATE` plus a department-scoped update policy. The grant guard trigger makes grant identity/scope/actor/creation time immutable and prevents restoring a revoked grant, but it permits changes to permission level/expiry and permits setting `revoked_at`; the audit trigger then reads Agent department metadata after the grant write without acquiring the Agent lock first. Before permit work, remove direct multi-row grant mutation as an alternate path and route permission/expiry/revocation changes through an Agent-first guarded RPC that locks and revalidates Agent → grant, then records audit. This is an additional concrete lock-order prerequisite, not a claim that the current grant path follows the proposed order.
- Agent operational status is also directly writable by L5 under the Agent UPDATE policy. The current Agent trigger prevents L5 from setting terminal states or reactivating a terminal Agent, but it does not prevent L5 from changing an Agent between `active`, `idle`, `busy` and `pending_approval`. Since tool preflight requires `status='busy'`, this permits a department administrator to manufacture the operational state used as one of the preflight predicates without a runtime event. Split profile editing from operational-state mutation: L5 must not set operational status; Owner and the trusted runtime service use guarded Agent-first transitions that verify matching task/execution state.
- Task lifecycle is more permissive than a cancellation-only gap. The L4 task INSERT policy does not require `status='queued'`, and the BEFORE trigger does not force that initial state. The L4 UPDATE policy allows direct changes to every status in the table check constraint, including `running`, `completed`, `failed` and `cancelled`; the trigger protects only creator/department identity. Therefore an L4 member can create a task already marked running or directly advance it without a runtime attestation. Because preflight requires a running task, this is a concrete authorization-state fabrication path. Remove direct task status mutation, force new tasks to `queued`, and route assignment, blocking, cancellation and other human transitions through guarded RPCs; only trusted runtime ingestion may set `running`, `completed` or runtime `failed` after locking and validating Agent → relevant grants/credentials → task → active execution. Keep non-state metadata edits separately constrained.
- The Owner approval-decision RPC currently updates/locks only the approval row. It must be replaced with an Agent-first decision/revocation operation that resolves IDs without locks, then locks and revalidates Agent → exact grant(s) → exact runtime credential(s) → task → active execution (when present) → approval before persisting the Owner-reviewed whole-envelope digest and decision. A task/Agent mismatch or changed grant, credential, provider, adapter, resource, action or payload must fail closed and require a new approval.
- The current tool-preflight RPC is deliberately a non-locking read-only authorization snapshot. It reads credential, Agent, task, grant and approval without row locks and only writes an audit event. It also does not require or validate a matching active execution row; it checks only Agent `busy` and task `running`. It MUST NOT be treated as a dispatch permit or a concurrency barrier. Future permit issuance and dispatch must bind an `execution_id`, lock that execution row after the task row, and verify the same Agent/task execution is still `running`, has not finished, and records the expected runtime identity. The future gateway must repeat every check under the global lock order immediately before reserving/marking dispatch.
- Foreign-key checks can acquire implicit key-share locks on referenced Agent rows during task/grant inserts or assignments. Future mutation RPCs must explicitly lock the relevant Agent row(s) first (sorted by primary key for reassignment involving multiple Agents), then perform writes, so FK/trigger side effects cannot silently reverse the documented order.

These are prerequisites, not claims that current code already implements the future lock protocol. Any new or existing mutator that touches multiple classes must acquire them in the order above; single-row paths must be reviewed for indirect trigger effects and foreign-key lock interactions. Tests MUST cover the updated functions/triggers together, not only the new permit RPC.

### 6.3 Deadlock and stale-state proof

Issuance, revocation and cancellation must lock the same relevant rows in the same order and revalidate authorization after acquiring locks. If revocation obtains the required locks first, issuance/dispatch sees the revoked state and fails. If issuance/dispatch obtains the locks first and commits the dispatch marker, later revocation is post-boundary and cannot claim that the provider request was never sent.

Database concurrency tests MUST exercise both lock winners, verify no deadlocks, and verify the expected committed state. A statement that lock order is documented is not sufficient evidence.

## 7. Gateway claim, dispatch marker and crash recovery

### 7.1 States

- `issued`: durable permit exists; no worker claim.
- `claimed`: one gateway worker owns a short pre-dispatch lease.
- `dispatching`: the dispatch marker transaction committed; a provider request may or may not have been sent.
- `succeeded`: provider outcome is confirmed successful.
- `failed_final`: provider confirms no effect and the action is terminally failed.
- `outcome_unknown`: request may have reached the provider but its outcome cannot currently be established.
- `cancelled` / `expired`: permit did not cross the dispatch boundary and can no longer be used.

### 7.2 Claim and dispatch boundary

Claiming MUST use a single conditional update or row-locking RPC so only one worker wins. A pre-dispatch claim lease may be reclaimed only while the permit remains `claimed` and no dispatch marker exists.

Immediately before dispatch, one database transaction MUST:

1. Lock Agent, grants, credential, task, active execution, approval, permit and kill-switch rows in the global order.
2. Revalidate the complete authorization tuple, credential validity, task status, grant scope/expiry, approval reservation, permit state/lease and adapter/secret version.
3. Confirm the emergency kill switch is enabled for this connector/action.
4. Commit the transition from `claimed` to `dispatching` and append an audit event.

The committed `dispatching` transition is the linearization point. It means **dispatch may have been attempted**; it does not prove that bytes reached the provider.

No network call occurs in this transaction. The gateway sends the exact approved payload after commit.

### 7.3 Crash cases

- Crash before the dispatch-marker transaction commits: the permit remains pre-dispatch and may be safely reclaimed after its lease expires, subject to full revalidation.
- Crash after the marker commits but before the network send: the system cannot distinguish this from a send whose response was lost. Do not return the permit to `issued` or create a new logical operation.
- Crash during send or after provider acceptance but before local outcome persistence: treat as potentially executed; reconcile with the same provider idempotency key or provider operation lookup.
- If the provider supports idempotency with documented retention and semantics, a retry may send the same logical request with the same key, through the same adapter version and immutable payload.
- If the provider lacks reliable idempotency or lookup, transition to `outcome_unknown`; require provider-side evidence or explicit human reconciliation. Never blindly resend.

A reconciler is not a second dispatcher. Once `dispatching` is committed, no new worker may initiate a new logical action. Any provider retry allowed by contract must be an idempotent replay of the same operation and must be separately audited.

## 8. Kill switch and race semantics

Use a strongly consistent database policy row for each connector or action class, with a global default-deny switch. Missing, unreadable or ambiguous policy state means disabled.

The dispatch-marker transaction MUST lock the relevant policy row last in the global order and verify that it is enabled before committing `dispatching`. The operation that disables the switch must update that same row transactionally.

- If disable commits first, no later dispatch-marker transaction may commit as enabled.
- If the dispatch-marker transaction locks and commits first, the operation has crossed the defined boundary; disabling blocks subsequent permits but cannot guarantee cancellation of that in-flight request.
- A worker claim alone never grants permission to dispatch.
- Re-enabling requires explicit Owner action and an audit event; deployment must never enable the switch implicitly.

Add a concurrency test that races switch-off against dispatch-marker commit and verifies that exactly one of the two defined outcomes occurs.

## 9. Direct connector bypass prevention

The gateway-only property MUST be enforced through capability separation, not merely documented:

1. Provider credentials exist only in a secret manager scope readable by the gateway identity. Agents, browser clients, Agent Office UI, and ordinary runtime workers receive no provider secret, token, or credential-bearing connection string.
2. Only the gateway identity can call permit lifecycle RPCs and provider adapter dispatch functions.
3. Connector/plugin credentials and direct tool grants must not be attached to model sessions or general-purpose Agents. All actions must enter through the permit gateway.
4. Where infrastructure supports it, ordinary workers and UI backends must have outbound network egress denied to provider APIs; the gateway alone receives narrowly allowlisted egress.
5. Provider credentials are scoped to the minimum account, resource and action; use separate credentials per connector where feasible.
6. Tests must prove anon/authenticated roles and the runtime service cannot read secrets, invoke provider adapters, or dispatch directly; only the gateway test identity can do so.
7. Deployment review must inspect connector registrations, environment variables, secret-manager policies, egress rules, service identities and any alternate plugin path.

If the selected platform cannot enforce egress separation or prevent an alternate connector/plugin path, document the exact residual bypass risk, mark gateway exclusivity **unproven**, and keep that connector disabled. Database RLS alone cannot prevent a process that already possesses provider credentials from making a direct network request.

## 10. RLS, roles, secrets and audit

- Revoke direct table access from `anon` and `authenticated`; enable RLS and keep permit rows inaccessible to browser clients.
- Use a dedicated least-privilege gateway database role if supported. If only a broad service role is available, document its blast radius and isolate the function secret; do not imply that service-role credentials are least-privilege.
- Revoke execute on permit lifecycle functions from `public`, `anon` and `authenticated`; grant only to the gateway identity.
- Never expose service-role or provider credentials to browser code, Agents, task payloads, logs or audit metadata.
- Store provider secrets in a secret manager and bind a permit to a stable secret identity/version reference.
- Append audit records for permit issued, denied, claimed, dispatch started, confirmed, failed, unknown, reconciled, cancelled and expired.
- Audit data includes permit ID, approval ID, envelope digest, provider/adapter identity, actor identity and bounded outcome metadata; it excludes bearer tokens, secret values and unnecessary private payload content.
- Audit history is append-only and tamper-resistant to the extent supported by the platform.

## 11. Required verification before implementation can be considered

### 11.1 Canonicalization and immutability

- Duplicate JSON keys (including escaped-equivalent keys), invalid UTF-8, BOM, lone surrogates, non-NFC strings, unsupported numbers and oversized/deep envelopes are rejected.
- RFC 8785 test vectors and project-specific canonicalization vectors pass in the gateway language/runtime.
- Same semantic canonical envelope yields the same bytes/digest; any binding-field or payload change changes the envelope digest.
- Database rejects every attempted update to immutable fields.
- Gateway verifies stored digest and dispatches the exact approved payload bytes.

### 11.2 Database authorization and concurrency

- Anon/authenticated cannot read or mutate permits or call lifecycle RPCs.
- Runtime service cannot issue, claim, dispatch or finalize permits.
- Only the dedicated gateway identity can issue/claim/finalize.
- Two concurrent issuance requests for one approval create exactly one permit.
- Same issuance key and same envelope returns the same permit; altered envelope is rejected.
- Different issuance key for an approval with an existing permit is rejected.
- Agent, task, credential, grant, approval, provider, adapter, resource or scope mismatches deny issuance.
- Credential revocation, grant revocation, task cancellation, approval revocation and Agent suspension race issuance and dispatch without deadlock and with deterministic outcomes.
- Two workers racing to claim a permit produce one winner.
- A permit already in `dispatching` cannot be reclaimed for a new logical dispatch.
- Kill-switch disable racing dispatch-marker commit produces only the defined lock-order outcomes.
- Every transition is enforced by database constraints/RPCs, not UI state.

### 11.3 Crash and provider fault injection

- Crash before dispatch marker commit; verify safe pre-dispatch lease reclaim.
- Crash immediately after dispatch marker commit but before socket/send; verify no new logical operation is created.
- Timeout during send and after provider acceptance; verify same-key reconciliation.
- Provider idempotency retention expiry; verify no unsafe replay after the provider's guarantee expires.
- Provider without idempotency/lookup; verify `outcome_unknown` and human reconciliation.
- Unknown outcomes never trigger a new key or a second logical action automatically.
- No test invokes a real external action; use disposable mocks and synthetic credentials.

### 11.4 Bypass and release tests

- Browser/UI, Agent and ordinary runtime identity cannot access provider secrets or dispatch APIs.
- Network egress policy blocks provider API access from non-gateway workloads where supported.
- Connector inventory contains no enabled alternate direct-dispatch route.
- Secret rotation, least privilege, kill-switch default-deny, backup/restore and rollback are demonstrated.
- If egress/bypass controls cannot be proven, the connector remains disabled and the residual risk is explicit.

## 12. Release gates

1. Independent security review of schema, RPCs, lock order, gateway code, provider adapters and bypass prevention.
2. Isolated hosted staging with synthetic data only.
3. Concurrency, canonicalization and fault-injection evidence.
4. Secret rotation, provider idempotency contract and least-privilege review.
5. Backup/restore and rollback evidence.
6. Owner reviews exact commit SHA, enabled connectors, resource scopes, provider behavior and kill-switch semantics.
7. Explicit Owner approval before any production activation.

## 13. Explicit non-goals

This design does not implement an execution gateway, call external tools, create credentials, deploy functions, modify hosted Supabase, enable Agents, or authorize production release. PR #133 remains a preflight-only authorization layer until a separately reviewed implementation satisfies these gates.
