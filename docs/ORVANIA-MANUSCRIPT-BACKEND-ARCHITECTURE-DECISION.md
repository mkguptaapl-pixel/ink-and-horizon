# ORVANIA Manuscript Backend Architecture Decision

**Status:** Proposed for review; documentation only  
**Date:** 2026-12-16  
**Scope:** Manuscript intake, malware scanning, file validation, parsing, review-job orchestration  
**Decision owner:** ORVANIA project owner

## 1. Decision

Adopt a split control-plane / processing-plane architecture:

1. **Supabase Auth + Postgres + Storage** remain the system of record for identity, author mapping, manuscript metadata, workflow state, private object storage, audit events and durable job messages.
2. **Supabase Edge Functions** implement short-lived control-plane operations: authenticate the caller, resolve the active author mapping, authorize the project, create a server-generated upload session, finalize an upload, enqueue work, return job status, and issue a short-lived download URL only after a server-side ready-state and ownership check.
3. **A separate isolated worker service** consumes durable jobs from Supabase Queues (pgmq), scans and validates quarantined files, extracts content in a sandbox, promotes accepted originals/derived artifacts to private clean storage, and writes trusted processing state and hashes.
4. **The browser never receives a service-role/secret key, worker credential, scanner verdict authority, storage path authority, or ability to set processing status/checksum.**
5. **No manuscript is downloadable or eligible for AI review until the trusted backend has marked its version ready.** Original bytes remain immutable; AI suggestions never overwrite them.

This is the recommended low-complexity starting architecture that keeps the existing Supabase foundation while avoiding the use of Edge Functions as a malware scanner or document parser.

## 2. Why not process files inside Edge Functions?

Supabase's hosted Edge Functions currently document 256 MB maximum memory, 2 seconds CPU time, and wall-clock duration of 150 seconds on Free / 400 seconds on paid plans. Function bundles are also size-limited. These limits are appropriate for short API/control operations, but are a poor fit for antivirus engines, native document parsers, archive inspection, OCR, or untrusted-file sandboxing. Re-check the official limits before deployment because platform limits can change.

Edge Function background tasks do not remove the resource limits: they continue within the same function instance's runtime limits. Therefore they must not be used as a substitute for a durable processing worker.

## 3. Component responsibilities

| Component | Responsibilities | Must not do |
|---|---|---|
| Browser / Author Portal | Sign in; create project through API; upload bytes to a one-object quarantine upload capability; view status; download only through ready-gated API | Set author_id, storage key, version number, checksum, MIME verdict, scan status, parser status, or AI approval |
| Supabase Auth | Issue and validate user JWTs | Act as file scanner |
| Edge Function control plane | Validate JWT; enforce active author mapping and ownership; validate request schema; create server-generated object keys; issue upload capability; finalize idempotently; enqueue; check ready state before signed download | Read/parse arbitrary file content; run antivirus; trust client MIME/hash/status |
| Supabase Postgres | Authoritative metadata, RLS, state transitions, audit trail, durable queue | Expose queue internals to browser |
| Supabase Storage | Private quarantine and clean buckets; server-controlled object lifecycle | Public manuscript delivery |
| Isolated worker | Claim queue job; download one quarantined object; scan; inspect signature; parse in sandbox; hash; promote; record outcome | Trust client-provided job payload fields without reloading authoritative DB row |
| AI review worker (later stage) | Process only ready, consented versions; produce separate findings/suggestions | Rewrite or replace the original manuscript |

## 4. Storage and upload protocol

### Buckets

- `orvania-manuscript-quarantine`: private, short-retention holding area; no author download/list policy.
- `orvania-manuscripts-clean`: private accepted originals and trusted derived artifacts; owner download is mediated by the API and ready-state checks.
- Never place untrusted uploads in a public bucket.
- Audit every existing `storage.objects` policy before enabling either bucket. PostgreSQL permissive policies combine with OR; a broad existing policy can defeat a narrow new policy.

### Upload flow

1. Author calls the control-plane API with project ID and basic file metadata.
2. API validates JWT, active author mapping, project ownership, quota, extension allowlist and configured byte limit. Server creates a random immutable upload-session ID and object key; client cannot choose the path.
3. API creates a single-object upload capability for the quarantine bucket and stores its expiry, expected maximum size, author, project and object key in a server-only upload-session row.
4. Browser uploads directly to that one quarantine object. Use resumable upload where file size/reliability requires it; verify the current Supabase upload-mode behavior and capability lifetime before release.
5. Browser calls finalize. API independently checks object existence and actual size, binds the object to the upload session, marks it quarantined, and enqueues an idempotent scan job.
6. The worker claims the job and reloads the upload session/version from Postgres. It does not trust author ID, path, MIME, checksum, or state copied from the queue payload.
7. Only after a clean scan and successful content validation does the worker promote/copy the immutable original to clean storage and set trusted checksum/status.
8. The API allows download only after checking current owner mapping, project/version relationship, `processing_status = 'ready'`, and clean-object identity. It then returns a short-lived signed download URL.

### Signed URL caution

Supabase documents that signed upload URLs are checked against Storage policies when created, not on each subsequent upload request; they cannot be individually revoked, and the documented default expiry is two hours. Treat them as bearer capabilities: one object only, server-generated path, no overwrite, short practical lifetime where configurable, and never expose them in logs or analytics. Rotation of the Storage signing key revokes all signed URLs and is an emergency-wide action, not a per-file revocation mechanism.

## 5. Queue and worker model

Use Supabase Queues / pgmq initially to avoid adding a separate paid queue product. Enqueue the message in the same database transaction as the state transition where feasible.

Recommended queue names:
- `manuscript_scan`
- `manuscript_extract` (only after scan/validation succeeds)
- `manuscript_ai_review` (future, only after ready state and consent)

Queue payload should contain only opaque IDs and a schema version, for example:
- `job_id`
- `upload_session_id`
- `manuscript_version_id`
- `schema_version`

The worker reloads authoritative data and verifies expected state before acting. Use a visibility timeout longer than the normal job duration, bounded retries, exponential backoff, dead-letter/archive handling, and idempotency keys. Every state transition and retry must be auditable. A duplicate delivery must not create duplicate versions or promote an object twice.

### Worker deployment choice

**Development:** Docker Compose on a developer machine with a local disposable Supabase project. This permits end-to-end scanner/parser testing without paying for a cloud worker.

**Production pilot:** one small, separately deployed container worker with a strict concurrency limit (start at one job), ephemeral scratch storage, CPU/memory/time limits, non-root user, read-only base filesystem, no inbound public port, and restricted outbound network. The worker should poll pgmq over authenticated TLS and access only the required quarantine/clean storage operations and database procedures.

**Scale-up:** increase worker replicas/concurrency only after measured CPU, memory, queue wait, parser throughput and cost data justify it. Do not introduce Kubernetes, a separate broker, or multiple worker services for the first pilot.

A specific cloud host is intentionally not selected in this decision: pricing, region, data-processing terms, uptime, persistent volume behavior, secrets handling, and outbound networking must be compared at implementation time. No paid account, external service, or billing commitment is authorized by this document.

## 6. Security controls for the worker

- Run antivirus and file inspection in a disposable, isolated job environment.
- Treat filenames, MIME headers, archive contents, PDF objects, Office XML, embedded links, macros and extracted text as hostile.
- Verify file signatures (magic bytes) against the allowlisted format; extension and browser MIME are not sufficient.
- Reject encrypted/password-protected or malformed files in the first release unless a safe workflow is explicitly designed.
- Enforce compressed and expanded size limits, file count, recursion depth, page count, object count, CPU, memory, wall-clock and scratch-disk quotas.
- Disable macros, external relationships, remote fetches, scripts and network access during parsing.
- Use a non-root process, no host mounts, no Docker socket, no privileged mode, and no access to unrelated projects or secrets.
- Keep original upload immutable; calculate SHA-256 on the trusted worker after retrieval.
- Fail closed if scanner is unavailable, times out, returns an ambiguous result, or parser crashes.
- Never log manuscript content, signed URLs, access tokens, secrets, or full extracted text.
- Keep minimal audit events: actor/service, object/version ID, transition, scanner/parser version, result code, timestamp, retry count, checksum and correlation ID.

## 7. AI review boundary

AI review is a separate later-stage queue and service. It may run only when:
- version is `ready`;
- author has explicitly consented to AI processing for that manuscript/version;
- the exact immutable version ID and consent record are linked to the job;
- prompt-injection and malicious embedded instructions are treated as untrusted manuscript content;
- outputs are stored as separate findings/suggestions;
- the author explicitly approves any proposed edit before a new version is created.

Do not send manuscripts to an external AI provider until provider terms, data retention/training settings, regional processing, costs and explicit author consent are reviewed.

## 8. Alternatives considered

| Option | Advantages | Disadvantages | Decision |
|---|---|---|---|
| All processing in Edge Functions | One platform; fewer services | CPU/memory/time/bundle limits; poor isolation for native parsers and AV | Reject for scanning/parsing |
| Browser-only scanning/parsing | No backend worker cost | Untrusted client; cannot establish trusted verdict; easily bypassed | Reject |
| Supabase plus dedicated container worker | Reuses Auth/DB/Storage; native scanner/parser; explicit isolation and resource controls | Adds deployment/monitoring/secrets work | **Select** |
| Full external queue + worker platform | Mature managed processing options | Additional vendor, cost and integration | Defer until measured need |
| Self-host everything | Maximum infrastructure control | Operational burden, patching, backups, availability responsibility | Not first release |

## 9. Cost and operational policy

- Keep the first implementation local and disposable; no production upload path.
- Prefer existing Supabase Postgres/Queues/Storage over new paid managed services.
- Start with one worker and one concurrent job.
- Apply per-author file count, storage, daily upload and processing quotas.
- Track storage bytes, scan duration, parser duration, queue wait, retries, failures and AI usage.
- Set alert thresholds and automatic pause behavior before accepting real manuscripts.
- Do not promise free unlimited processing. Publish quotas and any overage price transparently.
- Do not choose a paid worker provider until a cost comparison is documented and the owner approves any billing commitment.

## 10. Implementation sequence and release gates

1. **Architecture and schema review:** approve this decision; reconcile it with PR #13–#15; redesign migration around upload sessions, quarantine, clean storage, server-only states, audit and ready-only download.
2. **Local worker prototype:** Docker Compose, pgmq consumer, ClamAV or equivalent scanner, signature validator, isolated parser; no real author manuscripts.
3. **Security test corpus:** benign files, malformed files, extension mismatch, encrypted files, archive expansion bombs, AV test signature, embedded macros/links, parser timeout, oversized files and prompt injection.
4. **Disposable Supabase integration:** two test authors, anonymous user, editor and admin; verify RLS, Storage policies, cross-author isolation, forged metadata, replay, expiry, retries, ready-only download and no access before ready.
5. **Operational proof:** worker restart mid-job, duplicate queue delivery, scanner outage, storage outage, database outage, retry exhaustion, backup/restore and audit review.
6. **Owner review:** approve provider, costs, retention, privacy terms, and deployment.
7. **Production release:** only after explicit owner approval; apply reviewed migration, verify policies, deploy control plane and worker, test rollback, then enable upload for a limited pilot.

## 11. Explicit non-goals

This decision does not implement endpoints, migrations, buckets, policies, workers, scanners, parsers, AI processing, billing, or deployment. It does not certify regulatory compliance or guarantee malware detection. It does not authorize production data changes or paid services.

## 12. Official platform references

- Supabase Edge Functions limits: https://supabase.com/docs/guides/functions/limits
- Supabase Edge Function background tasks: https://supabase.com/docs/guides/functions/background-tasks
- Supabase Queues: https://supabase.com/docs/guides/queues
- Supabase PGMQ: https://supabase.com/docs/guides/queues/pgmq
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase upload FAQ: https://supabase.com/docs/guides/storage/uploads/faq
- Supabase standard uploads and signed upload URLs: https://supabase.com/docs/guides/storage/uploads/standard-uploads
