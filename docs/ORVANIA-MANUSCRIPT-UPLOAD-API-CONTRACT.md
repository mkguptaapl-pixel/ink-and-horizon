# ORVANIA Manuscript Upload and Processing API Contract

**Status:** Proposed backend contract; no endpoints are implemented by this document.

## 1. API design decision

Use a server-side control plane for upload authorization and processing state. The browser may upload bytes only to one short-lived quarantine object path issued for the authenticated author and project. The browser never writes directly to the clean bucket and never controls scan results, hashes, processing status, extracted text, or review-job state.

The implementation may use Supabase Edge Functions or a separately hosted API/worker. Select the runtime only after confirming it supports the required streaming upload, private storage, malware scanner integration, secret isolation, worker execution limits, and observability. Do not force malware scanning into a short-lived request handler if the platform cannot safely support it.

## 2. Authentication and authorization rules

Every control-plane request must:
1. Validate the Supabase access token server-side.
2. Resolve the authenticated user to exactly one active `author_accounts` mapping.
3. Resolve the requested project and confirm its `author_id` equals the mapped author.
4. Apply per-user, per-project, IP and global rate/quota limits.
5. Record a correlation ID and security-relevant audit event.
6. Return generic authorization errors that do not disclose whether another author's project or object exists.

No endpoint accepts an author ID as proof of ownership. The server derives author identity from the verified session mapping.

## 3. Endpoint contract

### POST /api/manuscript-projects
Creates a draft project for the currently mapped author.

Request fields:
- `title` (required, 1–180 characters)
- `language` (optional, default English, max 60)
- `genre` (optional, max 80)
- `notes` (optional, max 2,000)

Server behavior:
- Derive `author_id` from active mapping; ignore/reject client author_id.
- Set workflow status to `draft`.
- Enforce project count and rate limits.
- Return project ID and safe descriptive metadata only.

### POST /api/manuscript-projects/{project_id}/upload-sessions
Creates a single-use upload session.

Request fields:
- `original_filename` (basename only; reject path separators/control characters; display value is untrusted)
- `declared_media_type` (hint only)
- `expected_byte_size` (integer, 1 through 52,428,800)
- `extension` (allowlisted: docx, odt, txt)
- PDF and RTF remain disabled for the quarantine upload path. The legacy `manuscript_versions.media_type` constraint retaining these types is compatibility-only and does not authorize new uploads.

Server behavior:
- Revalidate author mapping and project ownership.
- Reject unsupported extension, invalid size, exhausted quota, or excessive concurrent sessions.
- Generate version ID and opaque quarantine object key server-side.
- Allocate the next version number transactionally; concurrent requests must not produce duplicates.
- Create an upload-session row with owner user ID, project/version IDs, expected size, expiry, nonce/idempotency key and state `issued`.
- Return a short-lived, single-object upload authorization scoped only to that quarantine key and required content constraints.
- Do not return a service-role key or unrestricted Storage token.

### POST /api/manuscript-upload-sessions/{session_id}/finalize
Finalizes an upload after bytes have been placed in quarantine.

Server behavior:
- Revalidate session owner, expiry, one-time nonce and session state.
- Verify the exact quarantine object exists and its actual byte size equals the expected size.
- Atomically transition `issued → quarantined`; repeated finalize calls return the existing state without creating duplicate jobs.
- Enqueue one scan job using a transactional outbox or equivalent durable queue pattern.
- Do not accept client checksum, clean verdict, MIME verification, scan state or destination path as authoritative.
- If size/object validation fails, reject the session and quarantine/expire the object under a defined cleanup policy.

### GET /api/manuscript-versions/{version_id}
Returns safe metadata and current processing state only after owner check. Do not expose quarantine path, clean path, internal scanner output, storage credentials, or another author's existence.

### GET /api/manuscript-versions/{version_id}/download
- Revalidate owner mapping and project ownership.
- Require server-side version state `ready`.
- Require the clean object to exist and match trusted stored SHA-256 and byte size.
- Issue a short-lived signed URL for that one clean object, or proxy the download through an authenticated service if signed URL leakage risk is unacceptable.
- Never issue a URL for quarantine objects, rejected files, or processing files.
- Do not cache authorization decisions across account switches.

### POST /api/manuscript-versions/{version_id}/reviews
- Require owner check and `ready` version state.
- Require explicit recorded consent for external AI processing when a third-party provider is used.
- Apply review-type allowlist, manuscript size/token ceiling, author quota, and idempotency key.
- Enqueue a bounded job. Return job ID and queued state.
- Do not synchronously parse or send an entire manuscript in the request handler.

### GET /api/manuscript-review-jobs/{job_id}
Returns only the owning author's job state and findings. Findings are suggestions; no manuscript file is modified.

## 4. Upload-session data model

Recommended columns:
- `id uuid primary key`
- `project_id uuid not null`
- `version_id uuid not null unique`
- `owner_user_id uuid not null`
- `quarantine_bucket text not null` (server constant, not client-selected)
- `quarantine_path text not null unique`
- `original_filename text not null` (sanitized display value)
- `declared_media_type text not null`
- `expected_byte_size bigint not null`
- `actual_byte_size bigint`
- `expires_at timestamptz not null`
- `state text not null` (issued, quarantined, rejected, expired)
- `idempotency_key text not null`
- `created_at timestamptz not null`
- `finalized_at timestamptz`

Constraints:
- Unique idempotency key per owner.
- Expected and actual size must be positive and at most 50 MiB.
- Quarantine object path must be generated by trusted server code.
- Author may read only safe session state for own sessions; cannot insert/update state or paths directly.
- No author delete or arbitrary session mutation.

## 5. Worker contract

### Scan worker
Input: one durable job reference to an existing quarantined session/version.

Must:
- Claim job with lease/visibility timeout and bounded concurrency.
- Read only the exact quarantine object assigned to the job.
- Recompute SHA-256 and actual size while streaming.
- Validate signature and structural format; reject mismatches.
- Scan using maintained malware definitions.
- Treat scanner timeout, unavailable definitions, crash, or indeterminate verdict as failure-closed (never clean).
- Write an append-only processing event with scanner engine/signature version and normalized verdict.
- Promote only clean validated content to clean private storage using an atomic/idempotent destination key.
- Set version `ready` only after clean object write, size/hash verification and metadata commit all succeed.
- Never expose scanner details or internal infrastructure errors to authors beyond a safe reason code.

### Parser worker
- Consume only a version already marked ready.
- Run in a separate isolated sandbox from the web app and scanner.
- Use non-root identity, read-only base filesystem, ephemeral bounded temp directory, no network, no shell or macro execution.
- Enforce format-specific page/entry/expansion/nesting/text limits, CPU, memory and wall-clock deadlines.
- Produce extracted text and structural metadata as private derived artifacts.
- Store parser/library versions and extraction provenance.
- On failure, mark extraction job failed; do not downgrade a clean scan verdict or mutate the original object.

### AI review worker
- Consume only approved extracted artifacts and a recorded consent decision.
- Treat extracted text as untrusted content; no tools, code execution or external actions are available to manuscript content.
- Use a fixed task schema and bounded output.
- Persist model/provider/version, prompt template version, input artifact hash, cost/token accounting and result status.
- Store findings as structured data with location references and suggestion category.
- Do not generate a replacement file until author explicitly requests an export/new version.

## 6. State transition authority

| Transition | Authorized actor |
|---|---|
| draft → upload_pending | Control plane |
| upload_pending → quarantined | Finalize endpoint after object/size verification |
| quarantined → scanning | Queue worker claim |
| scanning → validating | Scanner worker |
| validating → extracting | Trusted worker after clean scan and promotion |
| extracting → ready | Trusted parser/control plane after successful artifact commit |
| any processing state → rejected_* | Trusted scanner/validator |
| transient processing state → failed_retryable | Trusted worker |
| failed_retryable → processing state | Bounded retry worker |
| failed_retryable → failed_final | Retry controller |
| upload_pending → expired | Scheduled cleanup controller |

The browser and author-facing database role must not perform any transition above directly. A scanner timeout must never transition to ready.

## 7. Error semantics

Use stable safe error codes, e.g.:
- `AUTH_REQUIRED`
- `AUTHOR_ACCOUNT_INACTIVE`
- `PROJECT_NOT_FOUND` (do not distinguish unauthorized project IDs)
- `UPLOAD_LIMIT_EXCEEDED`
- `UNSUPPORTED_FILE_TYPE`
- `UPLOAD_SESSION_EXPIRED`
- `UPLOAD_SIZE_MISMATCH`
- `PROCESSING_PENDING`
- `FILE_REJECTED`
- `DOWNLOAD_NOT_READY`
- `QUOTA_EXCEEDED`
- `RETRY_LATER`

Never return stack traces, object paths, scanner signatures, signed URLs in logs, secret values or internal policy details.

## 8. Required integration tests

- Author A cannot create session for Author B project.
- Author B cannot finalize, inspect or download Author A session/version.
- Anonymous and inactive mapped accounts cannot create or inspect sessions.
- Editor role cannot read manuscript contents or set processing states by default.
- Client-supplied author ID, object path, checksum, MIME, scan verdict and status are ignored or rejected.
- Upload token cannot write a second object, another path, or an object after expiry.
- Finalize is idempotent; duplicate requests create one scan job and one version.
- Wrong size, wrong signature, unsupported format and malformed document fail closed.
- Scanner unavailable, timeout or indeterminate verdict never produces a clean/ready state.
- Pre-ready and rejected downloads are denied; ready owner download succeeds.
- Signed URL expiry and account-switch behavior are verified.
- Worker retry does not duplicate clean artifacts or overwrite originals.
- AI review is denied without consent and denied for non-ready versions.
- AI prompt-injection content cannot cause tools or actions to execute.
- Original bytes and prior versions remain unchanged after review and author decisions.

## 9. Implementation prerequisites

Before selecting implementation runtime:
- Confirm supported Supabase Storage upload authorization mechanism and whether it can constrain a token to a single object path, method, content length and short expiry.
- Confirm platform limits for Edge Functions, streaming, memory, execution duration, outbound network and native malware scanner compatibility.
- If a robust scanner cannot run within the managed function environment, use a separate isolated worker service with narrowly scoped access.
- Define secrets manager, queue, worker identity, metrics/alerts and backup/restore plan.
- Obtain explicit author consent and document AI provider retention/training policy before any external manuscript processing.

### 9.1 Upload transport gate (required before capability issuance)

**No upload capability may be issued until the selected transport passes the transport-specific verification gate.** The current Supabase Storage `createSignedUploadUrl` mechanism is not approved as the default: its documented token lifetime is two hours, Storage checks policies when the URL is created, and an individual signed upload URL cannot be revoked. **A database session expiry does not revoke a previously issued Storage token.** A later account suspension or database-state transition must not be mistaken for token revocation.

Do not describe a standard Storage signed-upload token as single-use or five-minute. The one-object path and no-upsert default reduce overwrite risk, but the token remains a bearer capability for its documented lifetime. The same two-hour expiry applies to resumable uploads using a signed URL.

The preferred feasibility candidate is an S3-compatible SigV4 presigned PUT using Supabase's documented **user-JWT Session Token authentication mode**: `accessKeyId = project_ref`, `secretAccessKey = anonKey`, and `sessionToken = the verified user's JWT`. Supabase documents that S3 operations using this session token are scoped to the authenticated user and Storage RLS is respected. Its current guide says `publishableKey` is not yet supported for this mode; do not substitute it without a verified compatibility update. Do not generate project S3 access keys for author-facing uploads because those credentials bypass RLS and grant project-wide Storage access.

The server may test a SigV4 presigned PUT with a target expiry of five minutes, but this remains unapproved until a disposable Supabase project proves that the generated URL embeds the session token correctly, URL expiry and JWT expiry are enforced, current RLS policy is applied to the upload, and exact path/method binding, content-length enforcement, no-overwrite, replay behavior, suspension and cross-author denial all work. A presigned URL is still a bearer URL until expiry; do not claim individual revocation unless live policy-change/suspension tests prove it. Supabase S3 compatibility must be explicitly enabled in that disposable project; do not change production Storage settings or generate privileged S3 credentials. If this candidate cannot meet the gate, assess a separately hosted upload gateway. Do not proxy 50 MiB bodies through an Edge Function by default.

For files above 6 MB, use a tested resumable or S3 path. The 50 MiB bucket limit is not sufficient by itself: the project-wide Storage file size limit must also be at least the accepted maximum. A bucket-level limit cannot override a lower global limit.

## 10. Non-goals

This contract does not claim implementation, security certification, legal compliance, plagiarism detection, copyright clearance, or guaranteed publication outcomes. No production system should be enabled solely because these endpoint contracts have been documented.
