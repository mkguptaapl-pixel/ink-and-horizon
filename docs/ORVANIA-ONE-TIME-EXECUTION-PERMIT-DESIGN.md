# ORVANIA One-Time Execution Permit — Design Proposal

**Status:** Draft design only. No executor, connector dispatch, hosted migration, or production capability is implemented by this document.

## 1. Purpose and security boundary

The Agent Tool Authorization preflight in Draft PR #133 is an authorization snapshot. It proves that a particular runtime credential, Agent, task, grant, Owner approval, resource, action, and payload digest match at the time of the check. It does **not** reserve or consume the approval and it does not make an external action safe to execute later.

A future execution gateway must close the time-of-check/time-of-use gap. It must be the only path to external connectors. Browser clients, Agent Office UI, runtime workers, and general-purpose Agents must never receive connector credentials or a direct dispatch capability.

This proposal is a design gate, not an implementation or release authorization.

## 2. Required invariants

1. One Owner approval authorizes at most one immutable action envelope.
2. A permit is bound to exactly one Agent, department, task, tool, resource type, resource identifier, action, canonical payload digest, and idempotency key.
3. A permit cannot be changed after issuance; a different payload requires a new Owner approval.
4. Only the trusted execution gateway service role can create, claim, dispatch, reconcile, or finalize permits.
5. Creating a permit atomically revalidates and locks the live Agent, runtime credential, running task, active exact-scope grant, and Owner approval, then reserves the approval in the same database transaction.
6. No network call occurs while database row locks are held. The transaction creates the durable permit and commits; dispatch happens afterwards.
7. A permit cannot be claimed by two gateway workers concurrently. All retries use the same permit and idempotency key.
8. No alternate endpoint, UI path, runtime RPC, or plugin credential may bypass the gateway.
9. Revocation, Agent suspension/disable/failure, task cancellation, credential expiry/revocation, grant revocation, and approval revocation must block any permit that has not crossed the defined dispatch boundary.
10. The system must not claim exactly-once external effects when the downstream provider does not support idempotency or reliable outcome lookup.

## 3. Proposed data model

### execution_permits

Suggested columns:

- `id uuid primary key`
- `approval_request_id uuid not null unique` — one permit per approval
- `agent_id uuid not null`, `department_id uuid not null`, `task_id uuid not null`
- `runtime_credential_id uuid not null`
- `tool_key text not null`, `resource_type text not null`, `resource_id text not null`
- `requested_action text not null`
- `canonical_envelope jsonb not null` — immutable, redacted of secrets
- `payload_sha256 text not null` — computed by trusted gateway from canonical bytes, not accepted as proof from an untrusted worker
- `idempotency_key text not null unique`
- `state text not null`
- `created_at`, `expires_at`, `claimed_at`, `dispatch_started_at`, `completed_at`
- `claim_owner text`, `claim_lease_expires_at timestamptz`
- `provider_reference text`, `outcome_code text`, `outcome_summary text`
- `attempt_count integer not null default 0`

Add database constraints for valid state values, digest format, expiry ordering, and immutable binding fields. Permit and approval references use restrictive foreign keys; do not cascade-delete audit or execution history.

### approval reservation

Prefer an explicit approval lifecycle or a separate one-to-one reservation relation. Do not overload a generic `approved` status with ambiguous meanings.

Possible approval states:

- `pending`
- `approved_available`
- `reserved`
- `consumed`
- `rejected`
- `revoked`
- `expired`

The transition from `approved_available` to `reserved` and insertion of the unique permit must commit atomically. A unique constraint on `approval_request_id` is the final concurrency guard, not an application-only check.

## 4. Transactional permit issuance

A single SECURITY DEFINER RPC, executable only by the dedicated gateway role, should:

1. Validate the caller's service identity and bounded input.
2. Resolve the runtime credential by token hash and lock the owning Agent first.
3. Lock the credential, task, grant, approval, and any relevant policy rows in a documented global lock order.
4. Revalidate credential active/unexpired, Agent verified/healthy/eligible and permission ceiling, task running and assigned to the Agent/department, grant active/unexpired with exact scope and sufficient level, and approval Owner-decided and matching the complete action envelope.
5. Recompute or verify the canonical payload digest at the trusted gateway boundary. Canonicalization must be versioned and deterministic; reject duplicate keys, ambiguous Unicode normalization, unsupported numeric encodings, and oversized envelopes.
6. Atomically reserve the approval and insert one immutable permit with a cryptographically random idempotency key.
7. Append an audit event containing permit ID, approval ID, binding digest, and decision metadata but no bearer token or secret payload.
8. Return only the permit ID, idempotency key, and state needed by the gateway.

Any failed check rolls back the reservation and permit insert. Repeated requests with the same caller-supplied request key must return the already-created matching permit only if every immutable field matches; changed fields must be rejected. A new request key must not create a second permit for the same approval.

## 5. Gateway claim and dispatch protocol

Use a small state machine:

- `issued`: durable permit exists; no dispatch claim.
- `claimed`: one gateway worker owns a short claim lease.
- `dispatching`: gateway has crossed the dispatch boundary; no second worker may start a new logical action.
- `succeeded`: provider outcome is confirmed successful.
- `failed_final`: provider confirms no effect and the action is terminally failed.
- `outcome_unknown`: request may have reached the provider but confirmation is unavailable; automatic new action is prohibited.
- `cancelled` / `expired`: permit did not cross dispatch and can no longer be used.

Claiming uses a single conditional UPDATE or row-locking RPC so only one worker wins. The gateway rechecks permit state, lease, approval reservation, Agent/task/grant/credential status and emergency kill switch immediately before dispatch. It then commits the dispatch-start marker before making the network request.

The external request uses the same stable idempotency key on every retry. If the provider supports idempotency, retries must return or reconcile the same logical operation. If it does not, a timeout after dispatch is `outcome_unknown`; do not blindly retry and risk duplicate side effects. Use provider lookup, webhook reconciliation, or human review.

A worker lease may be reclaimed only before dispatch starts. Once state is `dispatching`, lease expiry must not permit a second worker to initiate a new action.

## 6. Revocation and race semantics

Define and document one linearization point: the successful transaction that transitions the permit into `dispatching` after a final authorization recheck.

Before that point, revocation/cancellation wins and dispatch is denied. After that point, revocation prevents future actions but cannot guarantee cancellation of an already accepted external request; the gateway must attempt provider cancellation only where supported and record the result.

All RPCs that lock Agent, credential, task, grant, approval, and permit rows must follow one global lock order. Add concurrency tests for simultaneous permit issuance, duplicate request keys, grant revocation, credential revocation, task cancellation, Agent suspension, approval revocation, and two competing gateway workers.

## 7. RLS, roles, secrets, and audit

- Revoke direct table access from `anon` and `authenticated`; enable RLS and keep permit rows inaccessible to browser clients.
- Use a dedicated least-privilege gateway database role if the platform supports it; otherwise document the service-role blast radius and isolate the function secret.
- Never expose service-role or provider credentials to browser code, Agents, task payloads, logs, or audit metadata.
- Store provider secrets in the platform's secret manager; scope each connector credential to the minimum resource/action.
- Append audit records for permit issued, denied, claimed, dispatch started, confirmed, failed, unknown, reconciled, cancelled, and expired.
- Add a global execution kill switch defaulting to disabled. No deploy or activation may enable it implicitly.

## 8. Required verification before implementation can be considered

### Database and authorization tests

- Authenticated/anon cannot read or mutate permits or call gateway RPCs.
- Only the gateway role can issue/claim/finalize permits.
- Two concurrent issuance requests for one approval create exactly one permit.
- Same idempotency request and same envelope returns the same permit; altered envelope is rejected.
- Agent, task, credential, grant, approval, and scope mismatches deny issuance.
- Revocation racing issuance has deterministic lock-order outcomes.
- Two workers racing to claim a permit produce one winner.
- A permit already dispatching cannot be reclaimed into a second dispatch.
- Every transition is validated by database constraints/RPC, not just UI state.
- Audit history is append-only and contains no secrets.

### Gateway and provider contract tests

- Provider idempotency key remains stable across retries.
- Simulated timeout before send, during send, and after provider acceptance is reconciled safely.
- Unknown outcomes never trigger a new logical action automatically.
- Provider without idempotency support requires explicit reconciliation policy.
- Direct connector invocation outside the gateway is blocked by credentials/network policy.
- Emergency kill switch blocks new dispatches.
- No test invokes a real external action; use disposable mocks and synthetic credentials.

### Release gates

1. Independent security review of schema, RPC, lock order, gateway code, provider adapters, and bypass prevention.
2. Isolated hosted staging with synthetic data only.
3. Concurrency and fault-injection evidence.
4. Secret rotation and least-privilege review.
5. Backup/restore and rollback evidence.
6. Owner reviews exact commit SHA, enabled connectors, resource scopes, and kill-switch behavior.
7. Explicit Owner approval before any production activation.

## 9. Explicit non-goals

This design does not implement an execution gateway, call external tools, create credentials, deploy functions, modify hosted Supabase, enable Agents, or authorize production release. PR #133 remains a preflight-only authorization layer until a separately reviewed implementation satisfies these gates.
