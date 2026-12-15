# ORVANIA manuscript processing pipeline — implementation blueprint

**Status:** Design and prototype integration plan. No production endpoint, queue, bucket or state transition is implemented here.

## 1. Required processing sequence

Author → authenticated control plane → single-use quarantine upload session → private quarantine object → durable scan job → isolated ClamAV scanner → trusted signature/type validator and source SHA-256 → private clean object (not author-downloadable yet) → durable extraction job → isolated parser → private derived text artifact and provenance → control plane commits ready state → owner-authorized download or consent-gated AI review.

## 2. State and authorization

- Upload API owns session creation and finalization.
- Queue workers claim jobs with bounded leases and concurrency.
- Scanner owns only its normalized scan verdict; it cannot mark a version ready.
- Validator verifies signature, extension policy, actual size and scanner source hash.
- Parser consumes only the immutable scanner-approved source in extracting state.
- Parser cannot set database status or publish/download objects.
- Control plane alone commits final state after artifact hash, size, source-version and provenance checks.
- Author download requires both active owner mapping and ready; quarantine and pre-ready clean objects are never author-readable.
- Any timeout, unknown scanner result, parser crash, quota exhaustion or hash mismatch fails closed.

## 3. Job envelope

A queue message should contain identifiers only, never file bytes, signed URLs or credentials:

- job_id
- job_type (scan or extract)
- version_id
- upload_session_id
- attempt
- correlation_id
- created_at

The worker retrieves the exact object path from trusted server-side metadata. Never accept a client-supplied bucket/path as authority.

## 4. Idempotency and integrity

- Unique active job key per (version_id, job_type, source_sha256).
- Worker claim uses a lease/visibility timeout and compare-and-swap state transition.
- Every attempt has a unique attempt ID and append-only event record.
- Reprocessing the same source hash must not overwrite the original or create duplicate ready artifacts.
- Derived artifacts are keyed by source hash + parser name/version + extraction configuration version.
- Before committing ready, recompute/verify source and artifact hashes, byte sizes and metadata.
- A retry after a crash resumes from a verified checkpoint or safely restarts; it must not infer success from a partially written object.

## 5. Retry and failure policy

- Retry only transient infrastructure errors (temporary storage/queue/control-plane outage), with exponential backoff, jitter and a small fixed attempt ceiling.
- Never retry a deterministic rejection as if it were transient.
- Scanner unavailable, definitions stale, scan timeout or indeterminate verdict: fail closed; operational retry may be scheduled after health is restored, but no clean state is emitted.
- Parser malformed-input rejection: terminal rejected_format or rejected_limits.
- Parser timeout/crash: bounded retry once only if the operator policy permits; then failed_final.
- Dead-letter jobs must be visible to operators and must not be re-queued indefinitely.
- Cleanup jobs may delete expired quarantine objects only after verifying session state and retention policy.

## 6. Audit events

Record append-only events for session issuance, upload finalization, object verification, job enqueue/claim/attempt, scanner version/signature timestamp/verdict, format validation, source hash, parser/image version, extraction artifact hash, state transitions, retry/dead-letter, ready commit, download issuance, AI consent/review and retention/deletion.

Do not log manuscript text, passwords, tokens, signed URLs, secret values or raw scanner signatures. Use stable reason codes and correlation IDs.

## 7. Resource and privacy limits

- Initial upload maximum 50 MiB.
- One scan and one extraction job per author at a time until measured capacity supports more.
- Worker concurrency initially 1; bounded queue and per-author quotas.
- No outbound network from scanner/parser; definitions updated in a separate trusted maintenance job.
- No production manuscript fixtures in CI; only synthetic files and the harmless official antivirus test string when explicitly run by an operator.
- Keep source, derived text and review findings private and owner-scoped.
- AI provider use requires explicit author consent, provider retention review, token/cost ceilings and no training use where provider controls permit.

## 8. Implementation sequence

1. Complete parser unit and container smoke tests for TXT/DOCX/ODT.
2. Add a local orchestration harness that verifies scanner JSON, source hash/size, parser JSON and matching source hash without touching Supabase.
3. Add failure-injection tests for scanner unavailable/infected/timeout, parser rejection/timeout, hash mismatch and duplicate jobs.
4. Implement a durable queue and server-owned job ledger in a disposable environment.
5. Revise SQL and Storage policy to quarantine-first, server-only transitions and ready-only author download.
6. Implement server-side upload/finalize/download API.
7. Run two-author/anonymous/editor/admin isolation and retention/backup tests.
8. Security review and explicit owner approval before production migration or release.
