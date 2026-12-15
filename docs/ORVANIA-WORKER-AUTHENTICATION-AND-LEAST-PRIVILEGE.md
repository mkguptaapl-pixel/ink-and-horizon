# ORVANIA Worker Authentication Gateway and Least-Privilege Runtime

**Status: architecture decision draft only. No roles, credentials, endpoints, secrets, grants or infrastructure are created.**

## 1. Decision

Use dedicated PostgreSQL login identities for each worker capability, with direct TLS database connectivity through the managed connection pooler where compatible with the selected pooling mode. The database remains the authority for job ownership and lease fencing.

Do not use the Supabase `service_role` key for scanner, parser or AI workers. Do not expose the database connection string or worker credentials to browsers, authors, editors or public repositories.

A short-lived control-plane capability is used for object access. Workers do not receive broad Storage credentials.

This decision is conditional: the selected Supabase project must support creating and managing narrowly privileged login roles and the chosen connection-pooling mode must preserve the identity semantics required by the RPCs. Verify this in a disposable project before implementation. If it cannot be proven, stop and select a separately isolated job-control database rather than falling back to service_role.

## 2. Trust boundaries

1. **Browser / author portal** — untrusted; may submit author-facing requests only.
2. **Control plane** — validates Supabase user JWT, active author mapping, ownership and request state. It creates jobs and issues short-lived, single-object upload/download capabilities.
3. **Worker runtime** — private network workload; no public inbound endpoint. Each worker has a distinct database login identity and only its own capability.
4. **PostgreSQL job ledger** — authoritative job status, lease owner, lease generation, attempts and audit events.
5. **Private Storage** — quarantine and clean/derived buckets remain private. Workers get object-scoped, short-lived capabilities, never a bucket-wide key.
6. **AI review service** — separate capability and consent gate; it must not be reachable by scanner/parser identities.

## 3. Worker identities and capability matrix

| Database identity | Claim capability | File access | Forbidden |
|---|---|---|---|
| `orvania_worker_scanner` | `scan_validate` only | Read one quarantine object; write scan result through control plane | Extract, AI review, author data, broad Storage |
| `orvania_worker_parser` | `extract` only | Read one scan-approved clean original; write one derived artifact | Scan claim, AI review, author data, broad Storage |
| `orvania_worker_ai` | `ai_review` only, after consent | Read only the exact approved extracted artifact; write review artifact | Scan/extract, original replacement, unconsented review |

These names are proposed identifiers, not existing roles. Do not create them until privileges, connection mode and authentication have been verified.

## 4. Authentication model

- Each worker deployment receives a unique, high-entropy database credential through an approved secret manager/runtime secret injection. No credentials in Git, image layers, environment examples, logs or build artifacts.
- Credentials are rotated independently; a compromised worker identity can be disabled without rotating other workers.
- Worker identity is derived from the authenticated PostgreSQL login identity (`session_user`) and a server-controlled mapping, never from a caller-supplied `worker_id` string.
- The RPC validates that the authenticated login is active and permitted for the requested job type.
- The RPC binds the lease owner to the server-derived worker principal and returns the monotonic fencing generation.
- The current draft RPCs accept a free-form worker ID and are therefore NOT authenticated. They remain inert and must be replaced before runtime use.
- Do not use `current_user` as the principal inside SECURITY DEFINER functions; it becomes the function owner. Validate the original authenticated session identity with a carefully tested role mapping.
- Confirm that the chosen Supabase pooler preserves `session_user` semantics. If it does not, use a verified direct TLS connection or a dedicated isolated control database. Never infer this behavior.

## 5. Database privilege model

- Worker login roles: `NOINHERIT`, no superuser, no database/schema/table ownership, no create privileges, no direct table DML, no broad schema usage beyond what function invocation requires.
- Only explicit EXECUTE grants on the relevant narrowly scoped RPCs.
- SECURITY DEFINER functions must have a fixed empty `search_path`, schema-qualified object references, minimal owner privileges, strict argument validation and independent review.
- Each claim RPC must enforce worker-type capability based on authenticated principal, not a caller-supplied job type alone.
- Scanner/parser/AI identities must not receive Supabase `service_role`, `postgres`, admin/editor, or author JWTs.
- No direct grants on `manuscript_processing_jobs`, `manuscript_processing_events`, `manuscript_projects`, `manuscript_versions`, or author-account tables.
- Database role creation and grants are a separate reviewed deployment operation. This draft creates none.

## 6. Object capability flow

1. Worker claims a job through the authenticated database RPC. Claim result includes only opaque job, project and version IDs, job type, attempt, generation and lease expiry.
2. Worker calls the private control-plane capability endpoint over TLS, presenting proof of its worker identity and current lease tuple.
3. Control plane checks worker capability, active lease, generation, job state and expected processing stage.
4. Control plane returns a single-object, short-lived capability for the exact object and operation. No list, wildcard, bucket-wide, or arbitrary path permission.
5. Worker streams the object to bounded local scratch, verifies size/hash as applicable, processes it, and submits output metadata through a narrowly scoped completion endpoint.
6. Control plane validates output and provenance before recording artifact metadata or moving any state.
7. Capabilities expire quickly and are never logged. A stale worker cannot obtain a new capability after lease expiry/reclaim.

Do not put signed URLs, file bytes, manuscript text, secrets or author identity claims in the job queue payload. Avoid URLs in application logs, tracing, exceptions and audit details.

## 7. Network and container controls

- Workers have no public inbound listener.
- Scanner and parser are separate non-root containers with read-only root filesystem, dropped Linux capabilities, no-new-privileges, CPU/memory/PID/scratch/wall-clock limits and no Docker socket.
- Parser has no outbound network. Scanner definition updates use a separate maintenance process; scanner runtime has no outbound network.
- Restrict worker egress to the database endpoint, capability endpoint and exact Storage endpoints required for its current task.
- Use TLS certificate validation. Do not disable TLS verification.
- Keep scanner, parser and AI worker credentials and deployment identities separate.
- AI worker is disabled until explicit author consent, privacy review, retention rules and provider controls are complete.

## 8. Failure and revocation

- Lease generation is the fencing token. Renew, complete, fail and capability issuance all require the current generation and an unexpired lease.
- Credential revocation disables new claims. Existing leases must be allowed to expire or be explicitly revoked by an audited operator control.
- Worker restart must not restore an old lease from local disk.
- No local durable manuscript copies. Scratch is ephemeral and securely removed on container exit; crash cleanup is separately tested.
- All state changes and audit events commit atomically.
- Expired final-attempt leases need a bounded reaper that moves them to dead-letter and writes an audit event.
- Retry policy is server-controlled, bounded and deterministic; workers cannot choose unlimited retry delays or attempt budgets.

## 9. Implementation sequence

1. Verify disposable Supabase role creation, grants and pooler identity semantics.
2. Define a protected worker-principal mapping and role-to-job capability matrix.
3. Replace draft caller-supplied worker ID RPC signatures with authenticated-principal derivation.
4. Add an expired-lease reaper and preserve previous state in claim audit.
5. Add capability issuance endpoints and object-scoped Storage authorization.
6. Add worker credential rotation/revocation runbook and secret-manager integration.
7. Run two-worker concurrency, stale-generation, role-boundary, Storage path, URL-expiry, network and container failure tests.
8. Obtain independent security review and explicit owner approval before any non-disposable deployment.

## 10. Explicit non-goals

This document does not implement endpoints, role creation, SQL grants, secret management, Storage policies, job workers, AI calls, production migrations or deployments. It does not enable author project creation or manuscript uploads. Existing upload UI remains disabled.

## 11. Acceptance tests

- Scanner login can claim scan jobs only; parser only extract; AI only consented AI review.
- A browser JWT, anon role, authenticated role, editor and admin cannot claim jobs through worker RPCs.
- A caller cannot spoof another worker by changing a request parameter.
- Connection pooler does not change the authenticated worker principal; test across reused pooled connections.
- Stale/expired lease cannot renew, complete, fail, or obtain an object capability.
- One worker cannot access another worker's job capability.
- Signed object capability cannot list bucket contents or access a second object; expires as configured.
- No worker role can read author-account, author profile, book catalogue or arbitrary manuscript metadata tables.
- No service_role credential is present in worker runtime, image, repository or logs.
- Revoke one worker credential; other worker identities remain operational.
- Final-attempt expired lease reaches dead-letter with one audit event.
- Queue payload and logs contain no manuscript text, file bytes, signed URL, credential or secret.
- All negative tests fail closed.
