# ORVANIA manuscript upload lifecycle — implementation gate

**Status:** Architecture and security requirements only. This document does not enable uploads, create buckets, change production Supabase, or claim malware scanning is available.

## Current verified boundary

- The browser-based Manuscript Doctor processes pasted text in the browser tab and exports aggregate counts only.
- The candidate `manuscript_versions` table stores metadata, not manuscript bytes.
- A version reservation is not evidence that a file was uploaded.
- The private Storage bucket and policies in `manuscript-storage-policies.sql` are exercised by pgTAP against the disposable local Supabase stack; they remain candidates only and are not applied to production.
- No upload endpoint, trusted finalizer, malware scanner, or production storage integration is currently enabled.

## Required lifecycle before enabling uploads

1. **Authorize and reserve**
   - Require a valid authenticated session and an active `author_accounts` mapping.
   - Confirm the manuscript project belongs to that author and is in an upload-eligible state.
   - Generate version UUID and storage path on the server. Never accept a client-provided author ID, project ownership, version number, or object path as authoritative.
   - Validate filename length, allowed extension, declared MIME type, and byte-size ceiling.
   - Insert a `reserved` metadata row. Enforce one version number per project.

2. **Receive into quarantine**
   - Upload only to a private quarantine location with a short-lived, narrowly scoped upload authorization.
   - Enforce the size limit at the receiving layer as well as in metadata.
   - Do not issue a public URL or expose a service-role key to browser code.
   - Do not permit client overwrite, move, or delete of an existing version.
   - Treat browser-provided MIME type and filename as untrusted.

3. **Verify and scan**
   - A trusted server process must confirm that the expected object exists at the exact reserved path.
   - Re-check actual byte size and file signature; do not rely only on extension or browser MIME type.
   - Compute SHA-256 on the trusted side.
   - Scan in quarantine using an explicitly selected malware-scanning service or isolated scanner. Define timeout, failure, and unavailable-scanner behavior.
   - Reject malformed, oversized, mismatched, or scan-failed files. Never silently bypass scanning.

4. **Finalize**
   - Only a trusted server identity may transition a version to `stored`.
   - Store the verified digest and actual size. Ensure the final object is private and bound to the reservation.
   - If validation or scanning fails, mark the reservation `rejected` and ensure quarantined bytes cannot be downloaded by authors.
   - Make finalization idempotent so retries cannot create duplicate versions or change the file associated with a version.

5. **Read and retain**
   - Authorize every download against the active author mapping and version ownership.
   - Issue short-lived signed download URLs only after authorization; never make the bucket public.
   - Keep version history immutable to ordinary clients. Define a separate, audited retention/deletion process before implementing deletion.
   - Log security-relevant events without logging manuscript contents or signed URL tokens.

## Required tests before enabling the feature

- Unauthenticated users cannot reserve, upload, list, or download.
- Author A cannot access Author B's metadata, quarantine object, or finalized object.
- Suspended/revoked author accounts lose access.
- An author cannot reserve against another author's project or a non-draft project.
- Client cannot mark a version `stored`, alter its digest, overwrite it, or delete it.
- Wrong path, duplicate version, MIME mismatch, forged MIME, oversized file, and object-size mismatch are rejected.
- Missing object, scanner timeout, scanner unavailable, malware-positive result, and interrupted upload never result in `stored`.
- A retry is idempotent and cannot replace an existing version.
- Signed download URLs expire and cannot be used to access another author's file.

## Release gates

Uploads must remain disabled until all of the following are true:

- Storage RLS is exercised against an isolated local Supabase stack with Storage enabled, including author-isolation, reserved-versus-finalized read access, and immutable-object tests.
- The receiving and finalization service is implemented and independently tested.
- A real scanning/quarantine control is selected and tested. If scanning is not available, uploads must not be represented as malware-scanned or safe.
- Production bucket, policies, secrets, retention, and operational monitoring have been reviewed.
- The production change has explicit owner approval.

## Non-goals for this phase

No production migration, production bucket creation, upload UI, upload endpoint, signed URL issuance, storage credential setup, or live file transfer is authorized by this document.
