# ORVANIA Durable PostgreSQL Job Ledger — Architecture Decision

**Status: design proposal only. Not an executable migration. Not connected to Supabase. No database, role, queue, secret, or production setting is created.**

## Decision

For the first hosted release, use a PostgreSQL-backed job ledger as the durable queue of record. Do not introduce a second queue broker until measured throughput justifies it. A single ledger row represents one logical job and its scheduling state. Claiming uses a short transaction with row locking and `SKIP LOCKED`; worker processing happens outside the transaction.

This is intentionally a different stage from the in-memory prototype. The local prototype validates state-machine behavior, not database concurrency or durability.

## Preconditions

The current draft manuscript storage migration (PR #13) is not safe to apply as-is: it permits direct author upload to the manuscript bucket and author download after metadata insertion without requiring a trusted `ready` state. Before this ledger is connected, the storage model must be replaced by:
- Separate private quarantine and clean buckets.
- Server-created upload sessions and server-generated object paths.
- Scanner and parser access to immutable read-only snapshots only.
- Server-only metadata, checksum, workflow-state and promotion writes.
- Owner download only after a trusted `ready` state and authorization check.
- An audit of every existing Storage policy; permissive policies can combine with OR.

The ledger must not be deployed independently of those controls.

## Data model proposal

### `manuscript_jobs`

| Field | Purpose |
|---|---|
| `id` UUID PK | Opaque server-generated job ID |
| `operation` | `scan`, `extract`, or future `review` |
| `version_id` FK | Immutable manuscript version identity |
| `author_id` FK | Server-derived owner scope for quotas/audit; never trusted from browser |
| `idempotency_key` | Server-canonical operation/version/digest/build key |
| `source_sha256` | Expected immutable source digest |
| `status` | queued, running, retry_wait, succeeded, rejected, dead_letter |
| `attempt_count`, `max_attempts` | Bounded retry controls |
| `available_at` | Earliest eligible claim time |
| `lease_owner`, `lease_token`, `lease_expires_at` | Current worker lease and fencing token |
| `created_at`, `started_at`, `completed_at` | Lifecycle timestamps |
| `last_error_code` | Bounded non-sensitive error classification |
| `result_digest`, `worker_build` | Verified result provenance, where applicable |

Constraints:
- Unique `(operation, idempotency_key)`.
- Foreign key to a manuscript version; derive author ownership by joining the project, and verify it matches the server-resolved active account when enqueuing.
- SHA-256 values must be exactly 64 lowercase hexadecimal characters.
- Attempt count is bounded; lease fields are either all present for a running job or all null otherwise.
- Terminal states cannot transition back to queued. Manual replay creates a new job linked to the original.
- No manuscript text, file bytes, filenames, object paths, signed URLs, credentials, or access tokens in this table.

### `manuscript_job_events`

Append-only audit ledger: job ID, event type, timestamp, trusted actor identity, attempt number, bounded reason code, correlation ID, and safe metadata. No raw file content or secrets. Application roles must not update or delete prior events.

## Transactional operations

All operations below must be implemented as reviewed database functions or trusted backend transactions. Browser clients never call them.

### Enqueue

1. Validate the authenticated user in the control plane.
2. Resolve the active `author_accounts` mapping server-side.
3. Resolve `version_id → project_id → author_id` in the database and verify ownership.
4. Verify the version is in the exact predecessor state for the requested operation.
5. Derive the canonical idempotency key on the server from operation, version ID, source digest and relevant parser/review policy build.
6. Insert the job and audit event in one transaction.
7. On unique conflict, return the existing logical job; do not create duplicate work.

AI review is a separate operation and requires a current, explicit author-consent event and policy version.

### Claim

Use one atomic database transaction:
- Select one eligible queued/retry job ordered by priority and `available_at`.
- Lock it with `FOR UPDATE SKIP LOCKED`.
- Change it to running, increment attempts, assign worker identity, a fresh random lease token and lease expiry.
- Append a claim event.
- Return only the opaque job ID, operation, lease token, attempt and source digest to the trusted worker gateway.

Do not hold the database transaction open while scanning, parsing, or calling AI.

### Heartbeat

Extend a lease only when job ID, current lease token, worker identity, running state and unexpired lease all match. Enforce a hard operation deadline separately from heartbeat.

### Complete / fail

Every commit must be fenced by the exact current lease token and unexpired lease. A worker from an earlier attempt must never commit after a lease has been reclaimed.

- Success: verify the operation-specific attestation and source digest; record result provenance; transition to succeeded.
- Permanent rejection: record a bounded reason and transition to rejected.
- Transient failure: retry with capped exponential backoff and jitter, until max attempts.
- Exhausted attempts: dead_letter.
- Scanner outage, stale/missing definitions, parser timeout, or digest mismatch must never result in a clean or ready state.

### Reaper

A scheduled trusted process finds expired running leases and transitions them to retry_wait or dead_letter. It clears the old lease token. A subsequent claim generates a new token. The old worker's completion must fail even if it later resumes.

## Worker identity and privilege separation

**The scanner and parser containers receive no database credentials, Supabase service-role key, queue credentials, Docker socket, or clean-bucket write permission.**

Recommended boundary:
1. A control-plane/worker gateway validates a dedicated worker identity using short-lived signed credentials or mTLS, operation scope, expiry and replay protection.
2. The gateway alone holds the database privilege needed to call the narrow claim/heartbeat/complete/fail operations. Do not put a service-role key in a scanner/parser image or environment.
3. The gateway stages one authorized immutable source snapshot into a read-only worker mount. Scanner/parser containers have no network access.
4. Each worker returns a bounded attestation: job ID, attempt/lease reference, source digest, tool/build identifier, outcome code and derived artifact digest where applicable.
5. The gateway verifies the current lease and source/result digests before asking a separate promotion/state-commit operation to promote clean artifacts or mark a version ready.
6. The promotion operation alone can write the clean bucket and trusted processing state.

The exact Supabase role/JWT implementation must be validated against the deployed Supabase configuration before SQL is written. Do not assume that a generic `service_role` key is least privilege.

## RLS and grants

- Revoke table access from `public`, `anon`, and `authenticated`.
- No author or editor direct SELECT/INSERT/UPDATE/DELETE access to job rows or events.
- Admin UI must not expose raw queue rows or worker secrets. Operator actions use audited narrow functions.
- Grant only the trusted gateway role/function execution needed for each operation.
- If the chosen gateway cannot provide a distinct worker identity and narrow permissions, stop and redesign rather than granting scanner/parser broad database access.
- Security-definer functions must set a fixed safe `search_path`, schema-qualify objects, validate all arguments, and have EXECUTE revoked from PUBLIC by default.

## Concurrency and recovery test matrix

| Test | Required result |
|---|---|
| 20 concurrent claims for 1 eligible job | Exactly 1 valid lease |
| Concurrent duplicate enqueue | Exactly 1 logical job |
| Worker A lease expires; worker B claims | A's later completion rejected |
| Heartbeat with wrong token/worker | Rejected, no lease extension |
| Complete after lease expiry | Rejected |
| Retryable failures reach max attempts | Dead-letter, no further automatic claim |
| Permanent rejection | Terminal; no retry |
| Source digest changes after scan | Extraction/promotion blocked |
| Parser result digest differs | Ready transition blocked |
| Author A guesses author B job ID | No row, status, timing or file-existence disclosure |
| Anonymous/editor direct RPC | Denied |
| Worker token replay or wrong operation scope | Denied |
| Duplicate audit event delivery | Idempotent event handling; prior history retained |
| Gateway outage / scanner outage | Fail closed; job remains recoverable |
| Dead-letter replay | New linked job; original failure immutable |

Run these against a disposable Supabase project with two separate author accounts, anonymous access, editor, admin, and concurrent independent worker clients. SQL Editor-only tests are insufficient.

## Operational policy

- Start with one scanner and one parser worker, concurrency one each.
- Set per-author queued-job, concurrent-job, stored-byte and daily-cost quotas.
- Use bounded payloads and logs; never log manuscript text, tokens, signed URLs or raw file names.
- Monitor oldest queue age, lease expiries, retry/dead-letter rate, scanner-definition freshness, processing duration, worker restarts and quota use.
- Back up job/audit metadata and define retention/deletion behavior before real manuscripts.
- Manual dead-letter replay is an audited operator action and never erases prior attempts.

## Implementation sequence

1. Independent review of this design and the existing storage migration gap.
2. Write a separate additive SQL migration for the queue ledger and narrow functions only after the deployed Supabase role model is confirmed.
3. Static SQL lint/parse and migration rollback review.
4. Apply only to a disposable Supabase project.
5. Test real concurrency, lease fencing, RLS and Storage isolation with two authors plus anonymous/editor/admin.
6. Add the worker gateway prototype; scanner/parser remain credential-free and network-isolated.
7. Test restart recovery, backup/restore, quotas, audit integrity and failure injection.
8. Obtain explicit owner approval before any production migration, real manuscript ingestion, deployment or paid infrastructure.

## Explicit non-goals

This decision does not add SQL, a migration, pgmq extension, database role, worker gateway, API endpoint, credential, queue service, production setting, or deployment. It does not authorize merging PRs or applying any migration.
