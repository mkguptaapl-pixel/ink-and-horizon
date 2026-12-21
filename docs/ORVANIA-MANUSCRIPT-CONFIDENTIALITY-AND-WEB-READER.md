# ORVANIA — Manuscript Confidentiality and Protected Reader Requirements

**Status:** Mandatory product/security requirements; implementation is not complete.  
**Applies to:** Author submissions, manuscript processing, production files, eBook storage, reader access, staff operations, backups and support.

## 1. Non-negotiable confidentiality boundary

1. Original author manuscripts and finished book files must remain under ORVANIA's direct operational control.
2. Never send or expose manuscript/PDF/EPUB/audio-master content to an external AI model, proofreading API, OCR API, translation API, conversion service, analytics vendor, file-sharing service, email service or support-ticket attachment.
3. Do not use third-party tools to process a manuscript, even if the vendor describes its service as free or offers a free tier.
4. Any processing must run locally in the author's browser or on infrastructure operated and controlled by ORVANIA. If a required capability cannot be delivered within this boundary, disable it and explain the limitation; do not silently route content to an external provider.
5. Payment providers may receive only the minimum invoice/order/payment metadata needed to process a payment. They must never receive book content, manuscript names where unnecessary, or file links.
6. No public storage bucket, public object URL, permanent share link, unauthenticated download endpoint or reader-facing PDF/EPUB download is permitted.

## 2. Current implementation boundary

The current author interior/cover studios are browser-side tools. Importing a local file into the interior studio is a local browser operation; it is not a manuscript upload or cloud submission. The current author workspace explicitly states that manuscript uploads and cloud-linked design editing are not enabled.

The /reader library is a placeholder and /reader/sample-preview is a sample reader. They do not constitute a production entitlement system or protected delivery service. No real author manuscript intake, private manuscript storage, production eBook entitlement or protected commercial reader is enabled by this document.

Do not change UI copy or sales material to imply that secure upload, cloud manuscript storage, commercial reader access or DRM is live until the relevant controls are implemented and independently tested.

## 3. Storage architecture requirements

Before enabling any manuscript upload:

- Use a private storage service operated under ORVANIA's control. Disable public bucket access and public listing.
- Authenticate the author and verify ownership of the project on the server for every upload, read, replace, delete and export operation.
- Enforce per-author and per-project isolation in both database policy and server-side authorization. Do not rely on client-side filtering.
- Use short-lived, single-purpose upload sessions; validate file type, size, extension and content signature server-side. Reject archives or active content unless explicitly required and safely handled.
- Encrypt transport and stored objects. Keep encryption keys and service credentials server-side, separated from the application database where practical.
- Store object identifiers and minimal metadata in the database; never store public URLs as access permissions.
- Keep originals immutable or versioned. Record replacement/deletion as audited events.
- Ensure logs, traces, analytics and error reports never contain manuscript text, file bytes, extracted passages, signed URLs or credentials.
- Define quotas and abuse controls before opening uploads to the public.
- Backups containing manuscripts must be encrypted, access-restricted, retention-limited and included in restore testing.

## 4. Processing and conversion requirements

- EPUB/PDF parsing, validation, conversion, text extraction and any OCR must run on ORVANIA-controlled infrastructure or locally on the author's device.
- No external AI, hosted OCR, hosted proofreading, external conversion API or third-party file-processing queue may receive manuscript content.
- Prefer local/open-source libraries with pinned versions and a documented update process.
- Process files in isolated, resource-limited workers. Treat every uploaded file as untrusted input; protect against malformed files, decompression bombs, parser exploits and resource exhaustion.
- Keep processing output and temporary files in private, access-controlled locations. Delete temporary working files according to a documented lifecycle.
- If local/browser processing is used, clearly distinguish it from a secure cloud backup; browser local storage is not a substitute for ORVANIA-controlled storage.

## 5. Protected reader requirements

- Readers must sign in and pass a server-side entitlement check for every book and every reading session.
- Deliver content only through ORVANIA's authenticated website experience. Never expose the original PDF/EPUB or a permanent storage URL to the reader.
- Prefer server-mediated page rendering or another design that does not send the original source file to the browser. Any derived page/media delivery must use short-lived, scoped authorization and must not reveal underlying storage credentials or object paths.
- Apply authorization on every page/chapter/media request, not only when opening the reader.
- Prevent indexing and caching of private content; set appropriate private/no-store response headers and ensure CDN/cache configuration cannot serve one user's content to another.
- Disable download, print and ordinary copy controls where technically practical. Do not claim that these controls prevent screenshots, photography, screen recording, OCR or determined extraction.
- Watermarking, device/session limits and anomaly monitoring may be considered only after privacy impact and operational review.
- Do not offer offline downloads in Phase 1.

**Honest limitation:** A browser must display content to a reader. No browser-only implementation can guarantee that screenshots, photography, screen recording or all forms of copying are impossible. ORVANIA must describe controls as deterrence and access restriction, never as perfect DRM.

## 6. Staff, support and audit controls

- Staff access is deny-by-default and role-limited. Support, finance and marketing roles must not automatically gain manuscript access.
- Grant manuscript access only for a defined operational purpose, to named authorised personnel, for a limited period where feasible.
- Log access, preview, processing, export, permission changes, replacement and deletion events. Logs should record actor, project/file identifier, action, time and outcome, not manuscript contents.
- Require stronger authentication for privileged staff. Review privileged access periodically and revoke it promptly when no longer needed.
- Do not ask authors to email manuscripts or attach them to support tickets. Provide an authenticated in-site submission path only after it passes the launch gates below.

## 7. Retention, deletion and incident readiness

Before accepting real manuscripts, document:
- retention periods for originals, derived files, temporary processing files, audit records and backups;
- author rights and verified workflows for access, correction, export and deletion;
- deletion propagation to replicas and eventual backup expiry;
- encryption-key rotation, backup restore and disaster recovery;
- breach triage, access revocation, evidence preservation and author notification responsibilities;
- applicable privacy, copyright, contract and tax obligations reviewed by qualified professionals.

## 8. Required release gates

Do not enable manuscript upload or commercial reader access until all of the following are demonstrated in a disposable test environment:

1. Threat model and data-flow diagram show no manuscript path to external AI or third-party file-processing services.
2. Private storage configuration and server-side author/project authorization pass positive and negative tests.
3. Cross-author read, upload, replace, delete and reader-access attempts are denied.
4. Direct object URLs, bucket listing and unauthenticated access are denied.
5. Upload validation, file-size limits, parser isolation and resource limits are tested with synthetic files.
6. Logs, analytics, error reporting, payment metadata and support tooling are checked for content leakage.
7. Protected reader entitlement checks are enforced on every content request and cross-user cache leakage is tested.
8. Backup encryption, retention, deletion and restore procedures are exercised.
9. Staff role permissions and audit records are tested.
10. Security review and owner approval are recorded before production activation.

## 9. Phase 1 implementation sequence

1. Keep the current no-upload enquiry flow. Never add manuscript attachment fields to the public enquiry form.
2. Design the private storage schema, author/project authorization model, threat model and audit events before writing upload code.
3. Build and test private upload and storage in an isolated environment using synthetic manuscripts only.
4. Build server-mediated protected reader delivery and entitlement checks; do not expose source files or direct storage URLs.
5. Complete negative security tests, retention/deletion and backup checks.
6. Obtain explicit owner approval before any hosted migration, deployment, real manuscript intake or production reader access.

**Until these gates are complete, ORVANIA must not accept real manuscripts through the website or claim that its production reader/storage is active.**
