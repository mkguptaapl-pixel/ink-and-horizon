# ORVANIA Manuscript Upload Transport Decision

**Status:** Transport gate / architecture decision record. No upload endpoint, signed URL issuer, Storage policy, S3 connection, secret, worker, or deployment is enabled by this document.

**Date reviewed:** 19 December 2026  
**Applies to:** The draft quarantine bucket `orvania-manuscript-quarantine` and the proposed 50 MiB manuscript upload limit.

## Decision

**Do not issue an upload capability yet.**

The current Supabase Storage signed-upload URL is not an adequate default for a control plane that promises a short-lived, individually revocable upload capability:

- Supabase documents that signed upload URLs are valid for **2 hours**.
- Policy checks happen only when the URL is created; Storage does not re-check the policy when the client later uses the signed URL. A later account suspension or database session expiry does not revoke the already issued Storage token.
- Supabase documents that you **cannot revoke a single signed upload URL**. Revocation requires rotating/revoking the Storage URL-signing key, which affects all URLs signed by that key.
- The same two-hour lifetime applies to resumable uploads using a signed upload URL.
- The token is a bearer capability. It must never be logged, placed in analytics, stored in browser persistence, or returned to any user other than the verified owner.

A random, one-object quarantine path and no-upsert behavior reduce impact, but they do not turn a two-hour, non-individually-revocable token into a five-minute or revocable capability. A database row expiring earlier is not token revocation.

## Transport options

### Option A — Supabase Storage signed upload URL

**Not selected as the default.**

It is scoped to one bucket/path and the client does not need an authenticated session to upload. However, its documented two-hour lifetime and lack of individual revocation conflict with the intended short-lived capability contract. Policy changes after issuance do not invalidate it.

It may be reconsidered only if the owner explicitly accepts the two-hour residual window and a disposable integration test proves:
- exact quarantine bucket and server-generated object key only;
- upsert disabled and object path never reused;
- upload cannot read, list, delete, or write another key;
- the token cannot be used after expiry;
- session finalization, expiry cleanup, suspension and replay races fail closed.

This is not the current decision.

### Option B — S3-compatible SigV4 presigned PUT

**Preferred candidate for a disposable feasibility spike, not yet approved.**

Supabase Storage documents S3 compatibility and presigned requests using AWS Signature Version 4. The S3 connection must be enabled in Storage settings. No project setting has been changed.

Before selecting this option, verify in an isolated disposable project that the server can:
1. Generate a presigned PUT for exactly one server-generated quarantine key with a short expiry (target: 5 minutes).
2. Bind the expected method, bucket, key, and required headers. Determine experimentally whether the exact content length can be signed and enforced by the Storage endpoint.
3. Prevent upsert/overwrite and prevent token use for another object, method, bucket, or clean bucket.
4. Enforce the 50 MiB ceiling at the bucket/global level and reject larger bodies even if a client lies about declared size.
5. Demonstrate expiry, replay, concurrent upload, abandoned upload and account-suspension behavior.
6. Use the documented **S3 Session Token authentication mode** as the first feasibility candidate, not generated project S3 access keys. Supabase documents the credential tuple as `accessKeyId: project_ref`, `secretAccessKey: anonKey`, and `sessionToken: valid user JWT`. All S3 operations with this session token are scoped to that authenticated user and Storage RLS is respected. The current documentation says the newer publishable key is not yet supported for this S3 authentication mode; do not silently substitute it. Use only the test project's non-secret project reference and its already-existing public anon key where applicable; never print either token or JWT into logs or commits.
7. Prove the exact presigning flow: generate a SigV4 URL using the session-token tuple, target exactly one server-generated quarantine key, and set a short URL expiry (target five minutes). Verify that the resulting URL carries the user session token securely, that the URL expiry is enforced, and that the JWT expiry and live RLS decisions are also enforced by the Storage endpoint. A presigned URL remains a bearer URL until its expiry; do not claim individual revocation unless an isolated test proves the current RLS policy can deny subsequent requests after account suspension or policy change.
8. Supabase's generated S3 access-key pair is a separate authentication mode: it grants project-wide Storage access and bypasses RLS, with full access to all S3 operations across all buckets. Treat it as a project-wide privileged secret, not least-privilege or bucket-scoped credentials. Do not generate or use it for this author-upload design.
9. Keep exact content-length enforcement, path/method binding, no-overwrite, replay, expiry, suspension, cross-author isolation, and 50 MiB/global-limit tests as mandatory exit criteria. No S3 connection, key, secret or setting may be created in production.

Do not assume AWS S3 behavior is identical at the Supabase-compatible endpoint. If content-length binding or short expiry cannot be proven, this option fails the gate. No S3 connection, keys or settings may be created in production.

### Option C — Dedicated upload gateway

**Fallback if Option B fails.**

A separately hosted gateway could issue an opaque, single-use capability with a short expiry and stream bytes to the private quarantine bucket while enforcing the exact object key, method and byte limit. It must have its own threat model, rate limits, request-size enforcement, secret isolation, observability and disposable integration tests.

No paid hosting or always-on service is approved. The gateway must not be implemented using a service-role key in browser code.

### Edge Function proxying

Do not proxy 50 MiB manuscript bodies through a Supabase Edge Function by default. Current documented Edge Function limits include 256 MB memory, 2 seconds CPU per worker, a 150-second wall-clock limit on Free and 400 seconds on Pro, and a 150-second request idle timeout. These are platform ceilings, not a guarantee that buffering or proxying a 50 MiB body is safe. Any streaming design would need measured memory, timeout, retry and partial-upload tests before approval.

## Size and upload protocol

- The quarantine bucket is configured with a 50 MiB per-bucket limit, but the project-wide global file size limit must also be at least that high. A bucket limit cannot override a lower global limit.
- Supabase recommends standard uploads for files up to 6 MB and resumable uploads for larger files. The proposed 50 MiB ceiling therefore requires a tested resumable or S3 upload path, not an untested standard-upload assumption.
- The current allowed formats remain TXT, DOCX and ODT. Declared MIME type and extension are hints only; the worker must inspect actual bytes and document structure after quarantine.
- The older `manuscript_versions.media_type` constraint still recognizes PDF and RTF for legacy compatibility; that metadata constraint does not expand the new quarantine-upload allowlist. New upload sessions must accept DOCX, ODT and TXT only until a separate format-policy review.
- Never trust client-reported size, checksum, ETag, MIME, scan verdict, destination path or processing status.

## Authorization and lifecycle invariants

Regardless of transport:
1. Verify the Supabase user JWT server-side; do not trust decoded claims.
2. Resolve exactly one active `author_accounts` mapping and verify project ownership inside the transaction that allocates the session.
3. Generate session ID, version ID, quarantine bucket and object key server-side.
4. Enforce idempotency, per-author concurrent-session limits, request rate limits, and transactional version-number allocation.
5. Use a unique, non-reused quarantine object key. Never issue a clean-bucket capability.
6. Finalization must independently inspect the stored object and actual byte size. The browser cannot submit an authoritative checksum, MIME validation, or state transition.
7. A database expiry or suspended author status does not automatically revoke an already-issued Storage bearer token. The chosen transport must bound this residual access and tests must prove the bound.
8. No object is parsed, promoted, or made downloadable until the trusted scanner validates it and the clean-object commit is complete.

## Known schema alignment work before implementation

The existing draft schema is scaffolding, not an upload-session implementation:
- `manuscript_upload_sessions` currently has no idempotency key or explicit bucket column.
- It references an existing `manuscript_versions` row, so the version/session creation sequence must be transactional and must not mark a version as uploaded before bytes are verified.
- Session states currently use `created`, `upload_authorized`, `uploaded_untrusted`, `finalized`, `expired`, `rejected`, and `finalize_failed`; the API contract must not silently use the different `issued` state.
- The worker job ledger has no claim/lease/complete RPCs or worker grants yet.
- The metadata tables are intentionally denied to browser roles. No browser grant should be added to make the upload flow work.

These differences require a reviewed additive migration and explicit state-machine tests before any runtime endpoint is implemented.

## Verification references

- Supabase signed upload FAQ: https://supabase.com/docs/guides/storage/uploads/faq
- JavaScript `createSignedUploadUrl`: https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl
- Supabase S3 compatibility: https://supabase.com/docs/guides/storage/s3/compatibility
- Supabase resumable uploads: https://supabase.com/docs/guides/storage/uploads/resumable-uploads
- Supabase upload size limits: https://supabase.com/docs/guides/storage/uploads/file-limits
- Supabase Edge Function limits: https://supabase.com/docs/guides/functions/limits

## Exit criteria

No capability issuer is ready until the selected transport passes exact-path, exact-method, short-expiry, no-overwrite, content-length/size, replay, expiry, suspension, cross-author and anonymous tests in a disposable project. A passing static test or PostgreSQL fixture alone does not prove Storage token behavior. Keep author uploads disabled until that hosted disposable test and an independent security review pass.
