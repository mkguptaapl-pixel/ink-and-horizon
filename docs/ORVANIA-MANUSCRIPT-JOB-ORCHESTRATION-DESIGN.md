# ORVANIA Manuscript Job Orchestration Design

**Status: design only. No queue, database function, worker service, secret, or production setting is created by this document.**

## 1. Purpose and release boundary

Define how manuscript scanning, structural validation, extraction, and later author-approved AI review can run asynchronously without allowing duplicate work, stale workers, cross-author access, or untrusted client state changes.

The first release remains a local prototype. A disposable Supabase implementation is a later gate. No real author manuscript may enter this pipeline until the storage design is quarantine-first, scanner and parser controls are independently reviewed, and owner approval is recorded.

## 2. Workload separation

| Queue | Consumer | Preconditions | Successful outcome |
|---|---|---|---|
| `manuscript.scan` | ClamAV scanner worker | Server-created upload session finalized; object exists in quarantine | Trusted scan result bound to source digest |
| `manuscript.extract` | Isolated parser worker | Clean scan; independent format validation passed; immutable source snapshot | Derived text artifact bound to source digest |
| `manuscript.review` | AI review worker (future) | Version is ready; explicit author consent; review policy/version recorded | Findings only; original remains unchanged |

Do not enqueue AI review as part of upload finalization. It is a separate, consent-gated action.

## 3. Queue message contract

Queue messages contain only an opaque server-generated `job_id` and a schema version. The worker loads the authoritative job row through a narrowly scoped backend operation.

Never put these values in a queue message:
- Manuscript bytes, extracted text, filenames, storage paths, or signed URLs.
- Author-supplied author IDs, tenant IDs, or permissions.
- Supabase service-role keys, access tokens, passwords, or other credentials.
- Client-supplied scan verdicts, hashes, processing states, or parser results.

The job row is authoritative for operation, version ID, attempt policy, source digest, and state. The worker must not trust queue payloads as authorization.

## 4. Job ledger and idempotency

A future job ledger should record:
- Opaque job ID, operation, manuscript version ID, and server-derived author scope.
- Idempotency key, schema version, state, attempt count, maximum attempts.
- Created/available/started/lease-expiry/completed timestamps.
- Worker identity, bounded error code, and correlation ID.
- Source digest and parser/scanner build identifiers where applicable.

Enforce a unique idempotency key per operation and immutable source version. Suggested key forms:
- `scan:<version_id>:<source_sha256>`
- `extract:<version_id>:<source_sha256>:<parser_build>`
- `review:<version_id>:<source_sha256>:<review_policy_version>:<consent_event_id>`

Queue delivery is at-least-once. Duplicate delivery must be safe. A worker claims a job with an atomic lease operation; it may commit a result only if its lease token is still current and the job has not been superseded. A stale worker must not overwrite a newer attempt.

## 5. State transitions

Only trusted backend functions may change job and manuscript processing states.

```text
upload finalized
  -> scan queued
  -> scan running
  -> scan clean OR rejected OR retryable failure
  -> extraction queued (only after clean + validation)
  -> extraction running
  -> ready (only after artifact/source digest verification)
  -> author download enabled (owner authorization checked each time)
```

Malware detection, unsupported formats, malformed files, encrypted packages, unsafe archive structures, and policy violations are terminal rejections. Scanner outage, temporary storage errors, and transient worker crashes may be retried within bounded limits. Missing or stale definitions must never be treated as clean.

A version is not `ready` merely because a scan job completed. The clean source snapshot, extracted artifact, parser build, and source digest must all be bound and verified before the backend commits `ready`.

## 6. Retry, lease, and dead-letter policy

- Use a short initial lease appropriate to each operation; workers heartbeat only while actively processing.
- Set hard operation deadlines independently of heartbeat.
- Retry transient failures with exponential backoff and jitter, capped by a small maximum attempt count.
- Never retry permanent policy rejections as if they were infrastructure failures.
- Expired leases return jobs to a retryable state only after a reaper verifies the prior worker cannot commit.
- Exhausted jobs enter a restricted dead-letter state for operator investigation; do not automatically replay them.
- Manual replay creates a new audited attempt linked to the original job and preserves the prior failure record.
- Bound per-author queued jobs, concurrent jobs, total stored bytes, and daily processing cost.

Initial operational posture: one scanner and one parser worker, concurrency one each, no autoscaling until resource and queue behavior is measured.

## 7. Trust boundaries and worker access

- Browser: public anon key only; no direct queue access and no service-role credentials.
- Control plane: validates Supabase JWT, resolves active author mapping server-side, checks ownership, creates jobs, and issues one-object short-lived quarantine upload capabilities.
- Queue: private; only the control plane publishes; only the designated worker role consumes.
- Scanner: network disabled during scanning; read-only quarantine snapshot and read-only ClamAV database; no credentials, Docker socket, or clean-bucket write permission.
- Parser: network disabled; read-only source snapshot; bounded scratch; no credentials, queue publish rights, or storage promotion rights.
- Promotion/state committer: separate narrowly scoped operation that verifies scan and extraction attestations and performs clean-object promotion/state transition.
- AI reviewer (future): receives only approved extracted text; explicit consent and policy version required; no original overwrite permission.

Avoid giving a general Supabase service-role key to a parser or scanner. Prefer narrowly scoped authenticated backend operations or a dedicated worker identity with narrowly scoped database privileges. Any privileged storage promotion must be performed by a separate control-plane component after independent verification.

## 8. Audit and observability

Append immutable events for upload finalization, job creation, claim, lease renewal, retry, scanner result, validation result, extraction result, promotion, rejection, manual replay, download authorization, and AI consent/revocation.

Logs must use opaque IDs and bounded error codes. Do not log manuscript text, raw file bytes, access tokens, signed URLs, or secrets. Monitor queue age, retry rate, lease expiry, dead-letter count, scanner-definition age, processing duration, rejection categories, worker restarts, and per-author quota usage. Alert on stale definitions and any attempted state transition that bypasses the expected predecessor state.

## 9. Required adversarial and integration tests

1. Duplicate queue delivery produces one logical result and no duplicate artifact.
2. Two workers racing for one job cannot both hold a valid lease.
3. An expired worker cannot commit after a newer lease is issued.
4. A scan job cannot be created for a version not finalized by the server.
5. Extraction cannot start before a trusted clean scan and format validation.
6. A clean scan result for digest A cannot authorize parsing digest B.
7. A parser result for digest A cannot make digest B ready.
8. Permanent malware/format rejections do not enter automatic retry loops.
9. Scanner outage, missing/stale definitions, and parser timeout fail closed.
10. Cross-author guessed IDs cannot reveal job metadata, file existence, logs, or artifacts.
11. Anonymous users and editor roles cannot consume queues or invoke privileged transitions.
12. Dead-letter replay is audited and cannot erase original failure history.
13. Quota enforcement blocks excessive queueing and worker concurrency.
14. AI review cannot run without a current consent event and cannot modify the original.

Run these tests against a disposable Supabase project with two independent author accounts, anonymous access, editor, and admin roles. SQL Editor tests alone are insufficient because elevated SQL execution does not prove end-user RLS behavior.

## 10. Implementation sequence

1. Finish local scanner/parser container smoke tests and record exact limitations.
2. Add deterministic failure-injection tests for scanner timeout, parser rejection, source-digest mismatch, duplicate delivery, and stale leases.
3. Prototype a local queue/ledger adapter with no Supabase credentials and no real manuscripts.
4. Review SQL and worker privilege boundaries independently.
5. Implement disposable Supabase migrations and two-author integration tests only after the quarantine-first schema is revised.
6. Test storage-policy interactions, including all existing permissive policies; Supabase Storage policies combine permissively.
7. Obtain explicit owner approval before any production migration, deployment, real manuscript ingestion, or paid service.

## 11. Explicit non-goals

This design does not create a queue, worker, API endpoint, database schema, migration, storage bucket, AI review feature, production secret, or deployment. It does not authorize merging the dependent draft pull requests or applying any migration.
