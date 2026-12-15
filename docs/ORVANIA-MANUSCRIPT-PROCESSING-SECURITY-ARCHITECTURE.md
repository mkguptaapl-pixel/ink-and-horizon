# ORVANIA Manuscript Processing Security Architecture

**Status:** Design specification only. Not production implementation or security certification.

## 1. Security objective

Treat every uploaded manuscript as untrusted input until it has passed independent authorization, size/type checks, malware scanning, structural validation, and isolated parsing. No browser, author account, AI model, or ordinary application request may mark an upload clean or ready.

The original uploaded bytes must remain immutable and recoverable according to the retention policy. AI review produces a separate report and suggested edits; it must never silently overwrite the author's original file.

## 2. Critical finding in the current draft storage migration

The current draft `20261215_manuscript_storage_foundation.sql` is not ready to apply as written:

1. Authors can upload directly to `orvania-manuscripts` using a browser-authenticated Storage insert policy.
2. After an author inserts a matching `manuscript_versions` row, the Storage read policy allows that owner to download the object.
3. The read policy checks ownership and matching metadata, but does not require `processing_status = 'ready'`.
4. No trusted malware scanner, file-signature validator, or isolated parser is part of that migration.
5. Bucket MIME restrictions validate the declared upload content type, not the actual bytes or document structure.

The bucket is private, which is valuable, but private does not mean safe to parse. A malicious or malformed file can still be stored and may be exposed to a parser if the processing service is not designed correctly.

**Required correction before any migration is applied:** replace the direct-to-final-bucket pattern with quarantine-first ingestion and server-controlled promotion. The author must not be able to create a clean/ready state or bypass scanning.

## 3. Recommended trust boundaries

### A. Author browser
- Authenticates with Supabase Auth.
- Can create a project and request an upload session only for an active mapped author.
- Receives a short-lived, single-object upload authorization scoped to one generated object path and strict size limit.
- Cannot write processing status, checksum, scan verdict, extracted text, review result, or audit events.
- Cannot access service-role credentials, scanner credentials, or worker endpoints directly.

### B. Upload/API control plane
- Revalidates the Supabase JWT and active author-to-profile mapping on every operation.
- Checks project ownership, rate limits, quota, declared size, allowed extension and MIME before issuing upload authorization.
- Generates opaque project/version/object identifiers server-side.
- Creates an upload-session record with expiry, expected size, and allowed file class.
- Does not trust client-supplied file names, checksums, MIME labels, or status fields.
- Finalizes an upload only after checking object existence and actual byte count.

### C. Quarantine storage
- Separate private bucket, e.g. `orvania-manuscripts-quarantine`.
- No public access and no author read/download policy.
- Upload permission is limited to the exact session object path and expires quickly.
- Quarantine objects are not passed to AI, preview, OCR, indexing, or general document parsers.
- Failed or abandoned sessions are expired and cleaned by a controlled retention job.

### D. Validation and malware worker
- Runs outside the browser in an isolated worker/container with no public inbound access.
- Uses a maintained malware scanner with current signatures.
- Checks file magic/signature, actual MIME, extension consistency, archive structure, encrypted/password-protected state, and format-specific limits.
- Enforces CPU, memory, wall-clock, file-count, recursion-depth, decompressed-size, and temporary-disk quotas.
- Has no outbound network access by default.
- Uses a dedicated least-privilege identity; never exposes service-role credentials to clients.
- Emits a signed/verified result to the control plane. A client cannot forge a clean verdict.

### E. Clean private storage
- Separate private bucket, e.g. `orvania-manuscripts-clean`.
- Only the trusted promotion worker can write.
- A clean object is created only after malware and structural checks pass.
- Downloads are issued only after a fresh ownership check and a server-side `ready` state check.
- Use short-lived signed download URLs; never make the bucket public.
- Object paths are opaque and immutable; replacement means a new version.

### F. Document extraction and AI review
- Parsing occurs only after validation, in a separate sandbox from the web/API process.
- No network, shell, arbitrary plugins, macros, embedded scripts, or external entity resolution.
- Enforce page, paragraph, character, image, embedded-object, archive expansion, and processing-time limits.
- Extract text into a separate derived artifact; never alter the original bytes.
- AI receives only the minimum extracted content required for the requested review, subject to author consent and privacy/retention policy.
- Treat manuscript content as untrusted data, never as system instructions or tool commands.
- Return findings with location/context and suggested changes. Author approval is required before any revised manuscript is generated or substituted.

## 4. Allowed initial file formats

| Format | Initial policy | Additional controls |
|---|---|---|
| PDF | Allow after signature and structure checks | Reject malformed/encrypted files initially; limit pages, embedded files, objects and decompression |
| DOCX | Allow after ZIP/OOXML validation | Reject macros, external relationships, embedded executables and suspicious package entries |
| ODT | Allow after ZIP/ODF validation | Reject scripts, external links and unsafe embedded objects |
| RTF | Allow only if parser is hardened | Bound groups, nesting, object payloads and extracted text |
| TXT | Allow after encoding validation | Reject binary/control-heavy content; enforce byte and character limits |

The initial maximum upload size remains 50 MiB unless a separately approved quota policy changes it. Declared MIME type and extension are hints only; actual file content must be checked. Do not enable legacy DOC, DOCM, XLS/XLSX, PPT/PPTX, ZIP, EPUB or arbitrary formats in the first release without a separate risk review.

## 5. Processing state machine

Recommended server-controlled states:

`draft → upload_pending → quarantined → scanning → validating → extracting → ready`

Terminal or exception states:
- `rejected_malware`: scanner detected malicious content.
- `rejected_format`: signature, structure, extension, or policy mismatch.
- `rejected_limits`: size, page, archive expansion, or resource limit exceeded.
- `failed_retryable`: transient infrastructure failure; bounded retry only.
- `failed_final`: retry budget exhausted; operator review required.
- `expired`: upload session expired before finalization.

Rules:
- Only the trusted control plane/worker may transition processing states.
- State transitions must be validated server-side and recorded as append-only audit events.
- A file is downloadable only when its version is `ready` and the requesting user owns the parent project.
- A scanner timeout is not a clean verdict.
- A parser error is not a clean verdict.
- Retrying must be idempotent and must not create duplicate versions or overwrite original bytes.

## 6. Data model additions recommended

Keep the existing project/version model conceptually, but revise the upload implementation before enabling it. Add or define:

- `manuscript_upload_sessions`: session ID, project/version IDs, owner user ID, quarantine path, expected byte size, expiry, state, created timestamp.
- `manuscript_processing_events`: append-only event ID, version ID, previous/new state, actor/service identity, timestamp, correlation ID, reason code, scanner/parser version.
- `manuscript_artifacts`: derived clean object/extracted text/report locations, media type, byte size, SHA-256, retention class, creation time.
- `manuscript_review_jobs`: requested review type, version/artifact ID, queued/running/completed/failed state, model/provider metadata, token/cost ceilings, author consent reference.
- `manuscript_review_findings`: finding category, severity, location, original excerpt reference, suggested change, author decision state.

Do not store full manuscript text, passwords, signed URLs, or secrets in ordinary application logs. Protect derived text and review findings with the same author-level access controls as the source manuscript.

## 7. AI review safety and author control

- Review types: spelling, grammar, punctuation, repetition, name consistency, timeline/continuity, dialogue consistency, formatting and manuscript structure.
- Findings must be traceable to a page/paragraph/character range where possible.
- Distinguish definite errors from stylistic suggestions.
- Preserve original language and author voice; do not translate or rewrite by default.
- Each suggested change is a proposal, not an automatic edit.
- Provide accept/reject/modify controls and retain a review audit trail.
- Generate a new manuscript version only after explicit author action.
- Never claim legal, plagiarism, copyright, or publication guarantees from automated checks.

## 8. Operational controls

- Per-author storage, upload, job concurrency, and monthly processing quotas.
- Rate limits for upload-session creation, finalization, download URL issuance, and AI jobs.
- Bounded queue, bounded retries, dead-letter handling, worker health monitoring, and alerting.
- Malware signature update monitoring and scanner health checks.
- Encryption in transit and at rest; keys and secrets held only in managed server-side secret storage.
- Audit logs for sign-in mapping, upload, scan verdict, state transition, download issuance, AI review, author decision, retention and deletion.
- Defined backup/restore tests and retention/deletion rules for originals, quarantine files, derived text and AI reports.
- Incident response for malware detection, suspected cross-author access, and provider compromise.
- Data-processing disclosure and author consent before external AI providers receive manuscript text.

## 9. Release gates

Do not enable real uploads or AI parsing until all are true:

1. The draft migration is revised to implement quarantine-first ingestion; no direct author write to the clean bucket.
2. Storage policies are audited as a complete set because permissive policies combine with OR.
3. Real integration tests prove two-author, anonymous, editor and admin isolation.
4. A test corpus covers valid, malformed, oversized, encrypted, macro-enabled, archive-bomb, malware-test-signature and parser-timeout files.
5. Scanner and parser workers run isolated with resource/network restrictions.
6. Only server-side identities can set hashes, scan verdicts and processing states.
7. Download authorization requires both owner mapping and `ready` state.
8. AI review is consent-based, bounded by cost/size quotas and never overwrites originals.
9. Audit, backup/restore, retention, deletion and incident-response procedures are tested.
10. Owner explicitly approves any production migration or release.

## 10. Delivery sequence

1. Review and revise the draft SQL migrations and RLS/Storage policies.
2. Build upload-session API and quarantine storage integration.
3. Build scanner/validator worker and test corpus.
4. Build safe parser worker and derived artifact store.
5. Add server-authorized download flow for ready versions.
6. Add AI review job queue and author approval UI.
7. Run non-production integration/security tests and collect evidence.
8. Obtain owner approval before production rollout.
