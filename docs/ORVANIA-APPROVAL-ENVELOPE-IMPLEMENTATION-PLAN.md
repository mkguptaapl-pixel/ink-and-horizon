# ORVANIA Approval Envelope Implementation Plan

**Status:** Implementation gate and staged plan; no action-envelope implementation is enabled by this document.  
**Parent:** PR #142 — Guard Agent Office approval requests with immutable action envelopes.  
**Design source:** `docs/ORVANIA-APPROVAL-ENVELOPE-CONTRACT.md`.  
**Safety:** no provider dispatch, execution permit, external connector execution, hosted Supabase, credentials, workers, production enablement, merge or deployment.

## 1. Decisions that keep the first implementation fail-closed

### 1.1 Trusted action catalog

- Introduce a server-owned `agent_office_action_catalog` keyed by an exact lowercase action key.
- Each entry binds the exact grant `tool_key`, explicit `resource_type` policy, whether a null `resource_id` is allowed, a server-selected `required_permission_level` (0–5), schema version, and an enabled flag.
- The requester cannot submit or override the required permission level, grant scope, tool key mapping, or null-resource policy.
- First rollout ships with **zero enabled catalog entries**. This is deliberate: the existing repository does not establish a complete, trusted action-to-tool mapping or a safe permission threshold for each action. No action request can be created until a separately reviewed migration seeds a specific entry.
- Catalog mutation is migration/release controlled in this phase. No browser-facing catalog editor or generic Owner RPC is introduced.
- At request and decision time, exact matching is mandatory: catalog action key = requested action; catalog tool key = active grant tool key; catalog resource policy matches resource type; grant scope is an explicit non-empty caller-selected value which is then stored and checked byte-for-byte; grant permission level >= catalog threshold. No wildcard or inferred scope.
- This catalog is an approval-request policy only. It does not create a provider binding or authorize dispatch.

### 1.2 Resource policy

- Resource type is selected from the trusted catalog, not arbitrary caller text.
- Resource ID is required unless the exact catalog entry explicitly enables collection-level null resources.
- Null never means all resources by default.
- The Owner review must show the exact resource type, resource ID (or explicit “Collection-level” marker), grant scope, action key and required permission level.

### 1.3 Canonical JSON and duplicate keys

- Parse the raw request bytes before ordinary `JSON.parse`; reject malformed UTF-8, BOM, duplicate object keys at every nesting level, escaped-equivalent duplicate keys, lone surrogates, non-NFC strings, unsupported numeric values, excessive depth, and oversized input.
- Pin an RFC 8785 implementation by exact package version and integrity in the Edge Function's Deno import map/lockfile. Do not use PostgreSQL `jsonb::text` as a substitute for JCS.
- Compute the payload digest and complete envelope digest in the trusted Edge Function from the validated parsed representation. The database RPC must not trust a caller-provided digest merely because it is syntactically valid.
- Before enabling the RPC, independently prove that direct authenticated callers cannot bypass the trusted canonicalization boundary. The implementation must either use a DB-verifiable canonical representation/digest or move request creation behind a separately authenticated server boundary whose credential is not available to browsers. If neither is demonstrably enforceable with the current Edge Function's caller JWT model, stop and leave action-envelope creation disabled.
- Pin JCS test vectors (including numeric edge cases) and duplicate-key parser tests. Record package versions and hashes in the implementation PR.

## 2. Staged implementation sequence

### Stage A — contract tests and schema
1. Add failing API contract assertions for required fields, exact RPC use, no direct table INSERT, no caller-controlled permission threshold, and no external dispatch.
2. Add disposable PostgreSQL tests for schema constraints, catalog fail-closed defaults, exact grant matching, direct INSERT denial, immutability, and legacy-row non-dispatchability.
3. Add envelope columns with strict non-null constraints for new action-bound requests. Preserve legacy workflow rows as non-dispatchable; do not backfill or reinterpret their nullable digest.
4. Keep the action catalog empty and disabled by default.

### Stage B — trusted canonicalization
1. Add raw-byte strict parser and pinned JCS dependency.
2. Add unit tests for duplicate/escaped-equivalent keys, UTF-8, BOM, NFC, surrogates, depth/size limits, numeric canonicalization and published RFC 8785 vectors.
3. Verify payload and envelope digests from canonical bytes.
4. Prove the authenticated browser cannot directly invoke an untrusted digest-accepting RPC. If this boundary cannot be proven, do not proceed to enable request creation.

### Stage C — guarded request creation
1. Resolve Agent/task without locks; lock Agent first.
2. Validate Agent department, Owner verification, runtime health/freshness and non-terminal state according to catalog policy.
3. Lock the exact matching grant in deterministic ID order; verify active, unexpired, exact action/tool/scope and sufficient permission.
4. Lock and validate task assignment, department and eligible lifecycle state.
5. Insert immutable request envelope and audit event in one transaction.
6. Revoke direct authenticated INSERT. Legacy workflow rows remain separate and non-dispatchable.

### Stage D — Owner decision and UI
1. Revalidate Agent, grant, task, catalog version, all envelope fields and both digests under the agreed Agent-first lock order.
2. Reject changed, revoked, expired, unverified, unhealthy, terminal or mismatched records.
3. Write the human Owner to `actor_user_id`, never as the Agent actor.
4. Render a distinct action-approval view with every digest-covered field. Existing generic task workflow approvals remain visually separate.

### Stage E — runtime matching only
- Runtime task-start may record a task lifecycle transition, but it cannot authorize an external action.
- Any action-bound runtime event must reference the exact request and compare action, resource, grant scope, permission policy and envelope digest.
- Do not add provider dispatch, permit issuance, external execution, secrets, or connector credentials in this PR.

## 3. Required negative and concurrency tests

- Unknown/disabled catalog action, action/tool mismatch, wrong resource type, null resource without explicit policy, scope mismatch, insufficient permission, expired/revoked grant.
- Agent wrong department, terminal, unverified, unhealthy or stale runtime; task wrong Agent/department/status.
- Caller-supplied threshold downgrade, digest tampering, envelope-field mutation, legacy approval row presented as action approval.
- Direct authenticated INSERT or direct RPC bypass of the canonicalization boundary.
- Non-Owner decision; changed grant between request and decision; concurrent grant revoke, Agent suspension, task cancellation and Owner decision in both lock-winner orders.
- Verify every failed operation leaves request, task, grant and audit state unchanged except an explicit denied-attempt audit event where policy requires one.
- Runtime task approval alone never authorizes a connector/tool call.

## 4. Lock-order and rollout gates

The known principal order remains Agent → grants → credentials → task → executions → approval. The final implementation must inspect and test foreign-key key-share locks, triggers, RLS helper reads, audit triggers, cascades, and every mutation path. Directionally consistent explicit `FOR UPDATE` clauses are not proof of deadlock freedom.

PR #142 stays Draft until all stages intended for this PR have exact-head CI green and an independent security review clears the canonicalization trust boundary, direct-RPC bypass prevention, UI digest display and full lock graph. No hosted Supabase changes, production settings, credentials, workers, provider dispatch, one-time permits, merge or deployment are included.

## 5. Interim fail-closed implementation (20 Dec 2026)

The caller-JWT Edge Function cannot establish that a browser did not bypass raw-byte validation and digest computation by calling PostgREST directly. Therefore this branch must not implement a digest-accepting approval RPC under the current trust model.

The interim security remediation is:
- `request_approval` returns HTTP 503 with the stable code `approval_requests_disabled` and creates no row.
- The legacy L3 direct INSERT RLS policy is dropped and authenticated/anon/public INSERT privilege is revoked from `agent_office_approval_requests`.
- Existing approval rows remain readable and Owner-decidable for the current workflow; they are not upgraded into action envelopes and do not authorize connector execution.
- Disposable PostgreSQL regression tests assert the direct INSERT privilege/policy is absent, an authenticated INSERT is denied, and synthetic Owner-decision fixtures are created only under `service_role` inside the ephemeral CI database.
- No browser-visible service-role key, service-role Edge Function path, catalog seed, JCS parser, envelope schema, provider binding, execution permit or external dispatch is added.

This closes the currently proven direct-insert bypass without pretending the canonicalization trust boundary exists. Re-enabling request creation requires a separately reviewed trusted server boundary, pinned JCS implementation, strict raw-byte parser, catalog and exact grant validation, Owner UI, runtime matching and concurrency/lock-order tests. Until then, request creation remains disabled by design.

## 6. Stage B implementation status and trusted write-boundary decision (20 Dec 2026)

### 6.1 Strict parser / JCS primitive completed
- `supabase/functions/agent-office/approval-envelope.ts` is implemented as a standalone utility; it is not yet called by `request_approval`.
- It enforces a UTF-8 byte limit, object root, fatal UTF-8 decoding, no BOM, duplicate-key detection at every object depth (including escaped-equivalent names), valid JSON token structure, no lone surrogates, NFC-only strings/keys, a nesting ceiling, and JSON data-model validation.
- RFC 8785 serialization uses `canonicalize@5.1.0`, pinned by exact npm version and SHA-512 integrity in `approval-envelope.lock`; tests run with Deno `--frozen`. The package is Apache-2.0 and has no runtime dependencies.
- JCS number handling follows ECMAScript IEEE-754 semantics, including RFC 8785's `1E30` vector. Non-finite values are rejected. Any future consumer must use the canonicalized representation as the authoritative value; it must never hash canonical bytes and then execute a different original numeric token representation.
- Eight focused Deno tests pass. Exact-head workflow [#50548614637](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50548614637) passed all three jobs: 8/8 parser/JCS tests, all Edge Function type checks and API contract checks, PostgreSQL migrations/RLS/Agent Runtime security, ClamAV EICAR, and Playwright (332 passed, 2 skipped).

### 6.2 Trusted write-boundary architecture
- Retain the existing browser-facing `agent-office` Edge Function as the user entry point. It already validates the caller's JWT with `client.auth.getUser(accessToken)`; the authenticated user ID must be taken only from that verified result, never from request JSON.
- For `request_approval`, preserve the original raw request bytes before any `JSON.parse`, then run `parseStrictApprovalJson` and `canonicalizeApprovalValue` server-side. CORS and the browser-supplied publishable API key are not authorization boundaries.
- After server-side validation, the Edge Function may call a dedicated database RPC using a server-only Supabase secret/admin client. The RPC's EXECUTE privilege must be granted only to `service_role`; `anon` and `authenticated` must be denied, and direct approval-table INSERT remains revoked. The server secret must never be sent to a browser, accepted from request data, logged, or returned.
- The service-only RPC must revalidate the verified user ID's active L3 department membership (or Owner status), enabled catalog entry, Agent/department/verification/runtime state, exact active grant/tool/scope/permission/expiry, task assignment/state, and request immutability in one transaction under the reviewed lock order. It must reject all unknown/disabled catalog actions; initial catalog remains empty.
- Supabase's current Edge Function documentation provides `SUPABASE_SECRET_KEYS` for server-only admin access and retains legacy `SUPABASE_SERVICE_ROLE_KEY`; the current platform documentation recommends secret keys for backend use and warns never to expose them. This repository currently uses legacy-compatible publishable/anon variable names in Agent Office. The implementation must explicitly support the deployed key format or fail closed; do not assume remote secrets are configured and do not change hosted secrets from this PR.
- If the server-side secret/admin client is absent, RPC execute permissions cannot be proven service-only, or the Edge Function cannot preserve raw bytes, request creation remains HTTP 503.

### 6.3 Still deferred
- The parser is not integrated into the API; no service-role RPC, action catalog schema, envelope columns, Owner UI, runtime matching, or request creation is enabled yet.
- Existing approval rows remain legacy workflow rows, not action envelopes. No provider dispatch, one-time permit, external execution, credentials, runtime worker, hosted Supabase change, production activation, merge or deployment.

## 7. Stage A schema and database guards completed (20 Dec 2026)

- Migration `supabase/migrations/20261220000600_agent_action_envelope_schema.sql` adds `request_kind` with legacy-safe default `workflow`, a server-owned `agent_office_action_catalog` (zero rows by default), and `agent_office_action_approval_envelopes` containing the exact Agent/department/task, action/tool, resource/scope, permission, exact grant ID, schema/catalog versions, payload/envelope hashes and canonical text.
- Catalog access is service_role SELECT only; catalog writes are migration-controlled. Envelope rows are Owner-readable under RLS and service_role-readable/insertable; authenticated/anon cannot insert/update/delete. Service role also cannot update/delete envelope rows.
- Deferred constraint triggers require each action-kind approval request to have a matching envelope in the same transaction, verify the action is enabled in the exact catalog version, verify exact active/unexpired grant/tool/scope/permission, and ensure approval/request/envelope Agent, department, task, action, resource and payload digest fields match.
- Pair validation requires a non-terminal Agent and a same-Agent/same-department approval-required task in queued/assigned/blocked state with no queued/running execution. Envelope and request-kind immutability triggers prevent mutation. A separate status guard prevents the generic workflow decision RPC from approving/rejecting action-kind requests until an envelope-aware Owner decision path exists.
- Test `supabase/tests/agent-approval-envelope-schema-security.sql` verifies empty-by-default catalog, privileges, Owner-only envelope reads, consistent pair insertion, orphan/mismatched pair rejection, envelope/request-kind immutability, and generic-decision denial.
- Exact PR head `df80a74aafb759b18c921d09dbd4fbe69a8d1fa1` passed workflow [#50549285187](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50549285187), all 3 jobs SUCCESS: parser/JCS 8/8, Edge Function type-check/contracts, PostgreSQL migrations/RLS/runtime plus new envelope schema test, ClamAV EICAR, and Playwright 332 passed / 2 skipped.

### Remaining Stage C/D gates
- `request_approval` remains HTTP 503 and authenticated direct INSERT remains revoked. No service-role request RPC or API integration has been added yet.
- The schema pair trigger validates hash format and field consistency, but it does not recompute SHA-256 or independently prove JCS canonicalization. The future service_role-only request RPC must recompute SHA-256 from the exact canonical text, parse/compare every envelope field against server-derived catalog/grant/task/Agent values, and derive `requested_by` only from the Edge Function's verified user identity.
- The future request RPC must additionally validate active L3 membership/Owner, Agent verification and healthy/fresh runtime, active runtime credential, exact task/grant and current catalog, while following authority row → Agent → grants → credentials → task → executions → approval → envelope lock order. The current catalog remains empty; no action is enabled.
- The future Owner decision path must revalidate exact grant/catalog/Agent/task/digests and replace the temporary generic-decision guard only when its dedicated tests are complete. No provider dispatch, one-time permit, external execution, hosted Supabase, secrets, workers, production settings, merge or deployment.

## 8. Stage D — Owner action decision RPC completed (20 Dec 2026)

- Migration `supabase/migrations/20261220000800_agent_action_approval_decision_rpc.sql` replaces the generic `agent_office_decide_approval` path so action-kind rows return `false`; workflow approvals remain on their existing path.
- The temporary status-block trigger was removed only after the generic RPC explicitly refused action-kind requests. New `agent_office_decide_action_approval(uuid,text,text)` is authenticated-Owner-only and locks Owner authority → Agent → all grants → all runtime credentials → Task → executions → Approval → immutable Envelope.
- Approval revalidates envelope/payload SHA-256 from stored canonical bytes, exact 12-field envelope JSON, current enabled catalog/version, verified+healthy+fresh Agent, Agent permission level, active runtime credential, exact active/unexpired grant ID/tool/scope/permission, approval-required task assignment/state and absence of queued/running executions.
- Rejection still requires intact envelope/digests and Owner identity, but does not require the grant, catalog enablement, Agent health or task eligibility to remain current; this lets the Owner safely clear a pending request that became stale or revoked.
- Audit attribution records the human Owner in `actor_user_id` and `actor_agent_id=NULL` for both approval and rejection.
- Tests extend `supabase/tests/agent-approval-request-rpc-security.sql`: generic workflow path refuses action requests; non-Owner L3 is denied; unhealthy/unverified Agent blocks approval; Owner can approve after revalidation; revoked exact grant blocks approval but still permits Owner rejection.
- Exact PR head `dc0afacabb3b3c352652e1ab263ce3b6db416db2` passed workflow [#50550420768](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50550420768), all 3 jobs SUCCESS: strict JSON/JCS 8/8; Agent Office Edge Function contracts and Deno checks; PostgreSQL migrations/RLS/runtime/envelope/request/decision RPC security; ClamAV EICAR; Playwright 334 tests, 332 passed / 2 skipped.

### Stage E — Owner review UI implemented; request API remains disabled (20 Dec 2026)
- `agent-office.html` now loads `agent_office_action_approval_envelopes` only after the Owner-only identity check, using the signed-in user's RLS-scoped client; it does not use a service/secret key in the browser.
- Action-kind approval cards display action/tool, resource type and ID, exact grant scope and grant ID, required permission level, schema/catalog versions, payload and envelope SHA-256 values, and expandable exact canonical payload/envelope text. Values are HTML-escaped before rendering.
- Action approvals are routed to the dedicated authenticated-Owner RPC `agent_office_decide_action_approval`; missing envelope data disables both decisions. Legacy workflow approvals remain on the separate `decide_approval` path.
- Playwright coverage verifies non-Owners are denied before either directory or envelope data is fetched, Owner sees exact envelope fields and uses the dedicated RPC, and workflow approvals retain their separate path.
- The API request action remains HTTP 503 (`approval_requests_disabled`); strict parser/JCS is still standalone and not integrated into a trusted Edge Function. The service_role-only request RPC exists but is not called by the browser-facing endpoint. The action catalog remains empty.
- The current platform-supported trusted-boundary candidate is a separate Edge Function using Supabase `withSupabase({ auth: 'user' })`: it receives a verified user identity and both an RLS-scoped client and a server-side admin client. Pin the package version, validate raw bytes before parsing, derive requester identity only from verified claims, and use the admin client solely for the service_role-only request RPC. Do not change the existing `agent-office` function's auth mode or expose a secret key to browser code. This is a candidate architecture only; it has not been implemented or deployed.
- No action catalog seeds, hosted Supabase changes, secret/configuration changes, runtime workers, provider dispatch, one-time permit, production activation, merge or deployment.

## 9. Stage C — trusted request path integrated into Agent Office (20 Dec 2026)

### 9.1 Server trust boundary
- The existing `agent-office` Edge Function now uses `createSupabaseContext(request, { auth: "user" })` from exact-pinned `@supabase/server@1.10.0`. The server SDK verifies the caller and supplies the caller-RLS client plus a server-only admin client. `@supabase/supabase-js@2.120.1`, `ajv@8.17.1`, and `canonicalize@5.1.0` are exact-pinned in `supabase/functions/agent-office/deno.lock`.
- The function derives `requested_by` only from verified `contextResult.data.userClaims.id`; it never accepts a user ID from the request body. It does not manually read, log, return, or expose Supabase secret keys.
- Agent visibility is checked through the caller-RLS client. The server-owned action catalog is read through the server admin client, and the only privileged write is the service_role-only `agent_office_request_action_approval` RPC. Existing direct authenticated approval INSERT remains revoked.
- `supabase/config.toml` keeps `verify_jwt = true`; the explicit website-origin allowlist and bounded body size remain enforced.

### 9.2 Strict request validation before routing
- `readBody` now preserves the bounded original UTF-8 bytes and runs `parseStrictApprovalJson(rawBytes)` before any action routing or ordinary `JSON.parse`. Duplicate/escaped-equivalent keys, malformed UTF-8, BOM, non-NFC values, lone surrogates, excessive nesting and oversized input are rejected before a request can select a handler.
- `validateActionApprovalRequest` accepts an exact allowlist only: `action`, `agentId`, `taskId`, `actionKey`, `grantScope`, `requestSummary`, `resourceId`, and `payload`. Caller-supplied requester identity, permission thresholds, tool/resource mapping, catalog versions, and digest fields are rejected. Agent/task UUIDs, canonical action key, exact non-wildcard scope, bounded summary/resource IDs and object payload are validated.
- Ajv payload validation is strict and non-mutating: no type coercion, defaults, removal of additional properties, or format plug-ins; external references are rejected; schema depth and encoded size are bounded. The catalog is migration-controlled and remains empty by default.
- Payload and 12-field action envelope are canonicalized with the pinned RFC 8785 implementation; SHA-256 digests are computed server-side. The database RPC rechecks the exact server-owned catalog version, Agent/department, L3/Owner authority, Agent verification/runtime health/freshness, active runtime credential, exact active grant/tool/scope/permission, task eligibility and absence of active executions before atomically creating the request and envelope.

### 9.3 Rollout remains disabled
- The action request path is gated by server environment flag `ORVANIA_ACTION_APPROVALS_ENABLED`. Unless it is exactly `true`, the endpoint returns HTTP 503 with `approval_requests_disabled` before invoking the request RPC. No environment flag or hosted secret has been changed in this work.
- The action catalog remains empty; no action can be requested. No provider dispatch, external tool execution, one-time permit, runtime worker, hosted Supabase change, production activation, merge or deployment is included.
- The Owner action review UI and dedicated Owner decision RPC remain separate from legacy workflow approvals as documented in Stage D/E.

### 9.4 Verification and outstanding gates
- Exact earlier head `895a8dd81546476423aedd63c45f18f8c698cd53` completed the Agent Office Deno type-check, strict JSON/JCS tests, Ajv action-request tests, Agent Office API security contract, PostgreSQL migration/RLS/runtime/envelope/request/decision tests, and disposable ClamAV EICAR. Its full Playwright job was still running at last poll.
- The subsequent head `a1325eb9d8dc79b5f0b30ed44b89eb1716431e70` adds the committed Deno lock and `--frozen` checks for the Agent Office Edge Function and action-request tests; exact-head workflow was queued at this update. Do not claim the frozen run green until all jobs complete.
- No independent security review has been recorded. PR #142 remains Draft/open/unmerged. Separate PR #143 was marked superseded because it created a duplicate standalone endpoint; retain it Draft/open for audit only and do not merge it.
- Next gate: exact-head frozen CI green, then independent review of the raw-byte parser/routing boundary, Supabase server-context trust boundary, schema validator, RPC ACLs and complete database lock graph. Only after that may a separately reviewed catalog entry and rollout decision be considered.

## 10. Compatibility hardening — privileged context isolated to the gated request path (20 Dec 2026)

- Ordinary Agent Office routes retain the existing legacy-compatible user client: `SUPABASE_ANON_KEY`, caller Bearer token, and `client.auth.getUser(accessToken)`. This avoids making every existing API route depend on new publishable/secret-key configuration.
- Only after the `request_approval` feature flag is exactly `true` and the exact request-field allowlist passes does the handler call `createSupabaseContext(request, { auth: "none" })` to obtain the server-only admin client. The Edge Function route itself remains `verify_jwt = true`, and the handler has already verified the caller with Supabase Auth; `auth: "none"` is used only to construct the admin context, not as the route's authorization decision.
- The RPC's `p_requested_by` is populated solely from the verified `authData.user.id`; the request body cannot supply it. Agent visibility still uses the caller-RLS client. The admin client is used only for the server-owned catalog SELECT and service_role-only request RPC.
- If the newer named key environment is absent or the admin context cannot be constructed, only the gated approval request returns HTTP 503 `approval_request_service_unavailable`; ordinary Agent Office routes continue through the existing user client. No secret key is manually read, logged, returned or placed in browser code.
- Supabase's current documentation says older projects may not yet have publishable/secret keys; creating them adds them alongside legacy keys without disabling the legacy keys. Before enabling action requests, verify `SUPABASE_PUBLISHABLE_KEYS` and `SUPABASE_SECRET_KEYS` are present in Edge Function environment. This PR does not create keys or alter hosted secrets. See [Supabase key migration guidance](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) and [Edge Function environment variables](https://supabase.com/docs/guides/functions/secrets).
- The legacy `anon/service_role` keys are deprecated for early 2027, so a separate, controlled migration of ordinary Agent Office routes to publishable/secret keys must be planned before legacy-key deactivation. Do not disable legacy keys as part of this PR.
- Rollout remains blocked on: exact-head frozen CI; independent security review; request retry idempotency/deduplication and rate limiting; verification of new key environment readiness; catalog remains empty; no production activation, dispatch, worker, permit, merge or deployment.
- At the time of this entry, exact head `7505d4617ba3654bd19addf6f1e3ba2f732a5916` had passed Deno frozen type-check/tests, Agent Office API contract, PostgreSQL security migrations and disposable ClamAV EICAR; the full Playwright job was still running. This document update requires a new exact-head workflow before claiming final CI green.

## 11. Pre-catalog authorization and closed payload-schema hardening (20 Dec 2026)

- The feature-gated request path now validates the exact request-field allowlist, then uses the caller-RLS client to verify Agent visibility and active Owner/L3 department authority before it creates the server admin context or reads the private action catalog. The service_role request RPC repeats all authority, Agent, grant and task checks under locks; the RLS precheck is an early-deny/privacy guard, not the authoritative decision.
- API contract tests enforce the order: feature flag → exact request fields → caller-RLS Agent visibility and Owner/membership checks → server-only admin context → catalog lookup → canonicalization → service_role RPC. This prevents unauthorized callers from enumerating enabled catalog actions and avoids creating a privileged context for unauthorized requests.
- Payload schema inspection now walks schema-valued keywords rather than arbitrary JSON data. Every root and nested object schema must set `additionalProperties: false`; boolean `true` schemas are rejected. The walker handles nested `properties`, definitions, composition branches, array items and dependencies without misinterpreting a legitimate payload property named `additionalProperties`.
- Regex-based `pattern` and `patternProperties` constraints are disabled to avoid regex denial-of-service from untrusted payload validation; `format` and external `$ref` remain unsupported. Ajv strict validation remains non-mutating and bounded by schema depth/size and the request body limit.
- Added Deno regression tests for nested open-object rejection, nested closed-object acceptance, property-name edge case, root open-object rejection and regex keyword rejection. API contract asserts recursive closed-object and regex restrictions.
- Exact head `6f0cfc1560e5f0edb9634d9043750bc5251d398e` passed Agent Office frozen Deno type-check/tests, strict JSON/JCS tests, API contract, PostgreSQL migration/RLS/runtime/envelope/request/decision security tests and disposable ClamAV EICAR. The full Playwright website job was still running at last poll. This documentation update requires a new exact-head workflow before final CI status is claimed.
- Remaining rollout blockers are unchanged: independent security review, request retry idempotency/deduplication, rate limiting, new Supabase key environment readiness, empty catalog, no external dispatch, no production activation, no merge or deployment.

