# ORVANIA Manuscript Control-Plane Security Contract

**Status: implementation contract proposal only. No Edge Function, endpoint, database policy, bucket, secret, or production setting is created.**

## Purpose
Define the security boundary for the short-lived Supabase Edge Function control plane before writing migrations or runtime code. This complements ADR-001 and the quarantine-first processing design. The control plane authorizes operations and records state; it does not scan, parse, extract, or run AI over manuscript content.

## Trust boundaries
1. **Browser:** untrusted. Supplied author IDs, project/version IDs, filenames, MIME types, sizes, hashes, statuses and object paths are claims to validate.
2. **Supabase Auth:** identity source. Validate the bearer JWT through the supported server-side verification path; never trust decoded-but-unverified claims.
3. **Control-plane function:** authorization boundary. Derives the active author mapping from the verified user and database state.
4. **Postgres:** authoritative owner mapping, project/version metadata, upload sessions, job ledger, processing state and audit events.
5. **Quarantine Storage:** private, untrusted input. No author read/download and no parser access before finalization and scan authorization.
6. **Worker gateway:** separate trusted service boundary controlling scanner/parser access.
7. **Clean Storage:** private validated artifacts. Browser cannot insert, broadly list, or read unless owner-ready download authorization succeeds.

## Endpoint contract

All endpoints require HTTPS and a valid Supabase user JWT unless stated otherwise. Use generic authorization failures where revealing resource existence would leak another author's data.

### POST /manuscript-projects
Input: title, language, genre and optional notes.
- Derive auth.uid() from verified JWT.
- Resolve exactly one active author_accounts mapping server-side.
- Ignore/reject client-supplied author_id, owner, status, timestamps and internal processing fields.
- Validate field lengths and accepted language/genre values.
- Create project in draft state and append an audit event in one transaction.
- Return only project ID and safe display fields.

### POST /manuscript-projects/{project_id}/upload-sessions
Input: original filename, declared media type, declared byte size and requested format.
- Verify project ownership using active account mapping in the same transaction as session creation.
- Initially allow TXT, DOCX and ODT only; PDF and RTF remain disabled.
- Treat filename and media type as untrusted hints, not validation evidence.
- Enforce 50 MiB declared-size ceiling and server-side actual-size check at finalization.
- Generate opaque session ID, version ID and unique quarantine object key server-side.
- Never accept client-selected Storage bucket or object path.
- Create short-lived, single-purpose upload authorization bound to that exact quarantine object.
- No upsert, no path reuse and no clean-bucket capability.
- Record expiry and audit event. Expired sessions cannot be finalized.

### POST /manuscript-upload-sessions/{session_id}/finalize
- Re-authenticate and re-check active owner mapping and session ownership.
- Verify session is pending, unexpired and not already finalized; make repeated finalization idempotent.
- Read object metadata from Storage server-side; do not trust client-reported size, hash, ETag or MIME.
- Verify exact expected quarantine bucket and generated object key.
- Reject missing, empty, oversized, unexpected or already-consumed objects.
- Commit version metadata, transition to quarantined, enqueue exactly one scan job and append audit event atomically where possible.
- If Storage and Postgres cannot share a transaction, use an explicit recoverable state/outbox protocol; never report accepted while enqueue outcome is unknown.
- Do not return a download URL or permit browser reads.

### GET /manuscript-versions/{version_id}
- Verify active owner and version-to-project-to-author ownership.
- Return only safe status, timestamps, format label and bounded error category.
- Do not expose Storage paths, hashes, worker IDs, lease tokens, scanner internals or another owner's resource existence.

### GET /manuscript-versions/{version_id}/download
- Verify active owner mapping and exact ownership.
- Require server-controlled processing_status = ready.
- Resolve clean artifact path from trusted database metadata, never browser input.
- Return a short-lived read capability only for the exact object, or stream through a trusted gateway.
- Quarantine objects and intermediate artifacts are never author-downloadable.
- Account suspension or ownership mismatch denies new download authorization.

### POST /manuscript-versions/{version_id}/reviews
- Require ready version, explicit current author consent, consent policy version and revocation check.
- Enqueue a separate AI review job; do not run AI inside the request.
- Do not include manuscript text in logs or queue messages.
- Findings are suggestions; creating a revised version requires a separate explicit author action.

## Authorization invariants
- Every author operation is scoped by verified auth.uid() → active author_accounts row → project → version.
- Client-supplied author_id is never authoritative.
- Missing, inactive, duplicated or ambiguous mapping fails closed.
- Editors do not gain manuscript access merely because they manage public catalogue metadata.
- Admin access to private manuscript content is not implicit; support access must be separately designed, time-bounded, reason-coded and audited.
- UUID unpredictability is not authorization.
- Responses avoid cross-tenant existence, status, timing and object-key oracles.
- No browser role can set processing_status, checksum, worker attestation, clean object path, queue state, lease, audit history or ready state.

## Upload-session state machine
created → upload_authorized → uploaded_untrusted → finalized → quarantined

Terminal/recovery states: expired, rejected, finalize_failed.
- A session can be finalized once logically; retries return the same result.
- A session cannot change owner, project, version, bucket or object key after creation.
- An expired session cannot be revived; create a new session.
- Orphan quarantine objects are reconciled by trusted cleanup after a defined retention window, not broad browser delete permission.
- Upload authorization expiry/revocation semantics must match the actual Supabase API/SDK contract; do not claim immediate revocation for bearer URLs unless proven.

## Transaction and recovery requirements
- Use database transactions for owner validation + metadata creation + job/outbox insertion + audit event.
- Where Storage is outside the transaction, use an idempotent state machine and reconciliation job.
- Use unique constraints for session IDs, version IDs, object keys and operation idempotency.
- Every state transition checks the expected predecessor state.
- Retry-safe operations return the existing logical resource rather than duplicating versions or jobs.
- No partially finalized upload may become ready or downloadable.
- Reconciliation detects orphan objects, missing objects, stuck sessions, duplicate queue deliveries and stale states without disclosing data.

## Security and abuse controls
- Per-account limits for active projects, open upload sessions, queued/concurrent jobs, stored bytes and daily processing.
- Request body, field length, request rate and upload size limits.
- Strict CORS allowlist; CORS is not authentication.
- No verbose stack traces or provider secrets in client responses.
- Redact JWTs, upload capabilities, signed URLs, filenames and manuscript content from logs.
- Security-definer SQL functions, if used, require fixed safe search_path, schema-qualified objects, minimal arguments, explicit authorization checks and EXECUTE revoked from PUBLIC by default.
- Avoid generic service-role credentials in browsers or scanner/parser containers. Verify the deployed Supabase role model before implementing the gateway.
- Secrets belong only in approved server-side secret storage and must be rotated through an approved procedure.

## Required negative and failure-injection tests

| Scenario | Expected result |
|---|---|
| Missing/invalid/expired JWT | Denied; no state change |
| Suspended or missing author mapping | Denied; no upload capability |
| Author A submits author B project/session/version ID | Generic denial; no existence leak |
| Client submits forged author ID | Ignored or rejected |
| Client submits clean bucket/path | Rejected |
| Unsupported PDF/RTF or MIME mismatch | Rejected by policy/validation |
| Oversized or empty object | Rejected at finalization |
| Expired/replayed upload capability | Denied by provider policy; no session revival |
| Duplicate finalize requests | One logical version and one scan job |
| Storage object missing during finalize | Fail closed; recoverable session state |
| Database/outbox failure | No success response; reconciliation-safe |
| Author requests quarantine download | Denied |
| Author requests non-ready version download | Denied |
| Editor attempts private manuscript read | Denied unless separately authorized |
| Account becomes suspended before download | Denied |
| Client attempts to set ready/checksum/clean path | No privilege; no state change |
| Log inspection after failures | No content, JWT, signed URL or secret leakage |

## Implementation gates
1. Inspect actual Supabase Auth, database roles, grants, RLS and Storage policies in a disposable project.
2. Confirm supported JWT verification approach for Edge Functions and actual project configuration.
3. Review upload authorization semantics and expiry/revocation behavior of selected Storage API.
4. Replace unsafe direct-to-final-bucket draft migration with quarantine-first schema.
5. Independently review all SQL and Edge Function authorization code.
6. Run two-author, anonymous, editor and admin tests using real authenticated clients, not SQL Editor.
7. Verify transaction/outbox recovery and duplicate finalization under concurrent requests.
8. Keep UI project creation and uploads disabled until all release gates pass.
9. Obtain explicit owner approval before production migration, deployment, real manuscript ingestion or paid infrastructure.

## Explicit non-goals
This document does not implement Edge Functions, APIs, database migrations, roles, policies, Storage buckets, upload URLs, worker gateway, secrets, AI provider integration or deployment. It is not a security certification.
