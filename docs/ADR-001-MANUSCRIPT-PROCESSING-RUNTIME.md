# ADR-001: Manuscript Processing Runtime and Queue Architecture

- **Status:** Accepted for implementation planning; not deployed.
- **Date:** 2026-12-16
- **Scope:** ORVANIA manuscript ingestion, malware scanning, parsing and AI-review job orchestration.

## Decision

Adopt a hybrid architecture:

1. **Supabase Edge Functions** for short, authenticated control-plane operations only: author mapping checks, project authorization, upload-session creation/finalization, safe status reads, and ready-only download authorization.
2. **Supabase Storage** with separate private quarantine and clean buckets.
3. **A separate Docker worker service** for malware scanning, file-signature/structure validation, document parsing and later AI-review jobs.
4. **A durable queue** for asynchronous processing. Prefer a private Postgres-backed outbox/queue under narrowly scoped server-only access. Evaluate Supabase Queues (pgmq) in the non-production project before adopting it; do not expose queue consumer functions to browser clients.
5. **A small, bounded worker pool** with per-job CPU/memory/time/file limits, retry ceilings, idempotency and dead-letter handling.

The decision deliberately does not select a paid worker hosting provider yet. Hosting selection requires a cost estimate and resource test with the actual ClamAV definitions and parser stack. Local Docker is suitable for development and test fixtures, not as a promise of production capacity.

## Why this split

Supabase Edge Functions are well suited to short request/response control-plane work. Supabase's published hosted limits include 256 MB memory, 2 seconds of CPU time per worker, and a wall-clock limit of 150 seconds on Free or 400 seconds on paid plans. Background tasks remain subject to worker limits and can be terminated when those limits are reached. These constraints make Edge Functions the wrong place for CPU-heavy malware scanning and hostile-document parsing.

Sources:
- Supabase Edge Function limits: https://supabase.com/docs/guides/functions/limits
- Supabase background tasks: https://supabase.com/docs/guides/functions/background-tasks

A separate container worker gives us:
- Native ClamAV and maintained signature database support.
- Process isolation and OS-level resource controls.
- Independent scaling/concurrency limits.
- Long-running work without tying up an API request.
- A clear boundary between untrusted document parsing and the public web/API service.

## Upload authorization decision

For the initial 50 MiB maximum, prefer a user-JWT-authenticated upload into the quarantine bucket with restrictive Storage RLS policies tied to a server-created upload-session row. The browser must not have insert permission to the clean bucket.

A signed upload URL is an alternative only after its bearer-token lifecycle is explicitly accepted. Supabase documents that signed upload URLs are checked against policies when created, and its upload FAQ documents a two-hour expiry and no individual signed-URL revocation. Do not describe these URLs as instantly revocable or assume a shorter configurable expiry without verifying the current SDK/API contract.

Sources:
- Supabase standard uploads and signed upload URLs: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Supabase upload FAQ: https://supabase.com/docs/guides/storage/uploads/faq

Use unique opaque object paths per upload session/version, disable upsert, never reuse a path, and treat all browser metadata as untrusted. If a signed upload URL is used, scope it to one generated object path and ensure the object cannot be read or processed before server-side finalization and scan success.

## Queue decision

First choice: a private database-backed outbox/queue so the state change and job enqueue can be committed atomically. Evaluate Supabase Queues (pgmq) as the first implementation option because it is Postgres-native and supports message visibility/retry and archival. However, Supabase's feature catalogue currently labels Queues as Public Alpha; therefore pgmq is an optional candidate, not a hard production dependency. Verify availability, support status and recovery behavior in the actual project before adoption. It is not exposed to the browser; queue access remains server-only. If pgmq is unavailable or unsuitable, implement a conventional transactional outbox table with a worker claim RPC.

Sources:
- Supabase Queues: https://supabase.com/docs/guides/queues
- PGMQ: https://supabase.com/docs/guides/queues/pgmq
- Supabase Queues quickstart: https://supabase.com/docs/guides/queues/quickstart

Do not use an unlogged queue for manuscript security jobs because loss of queued work after a database crash is unacceptable. Do not rely on in-memory timers, untracked `waitUntil` tasks, browser polling that mutates jobs, or an API request remaining alive.

## Worker security model

### Container boundary
- Run as non-root.
- Read-only root filesystem; dedicated ephemeral writable work directory with quota.
- No outbound network by default; allow only explicitly required control-plane endpoints.
- Drop Linux capabilities; use seccomp/AppArmor or equivalent runtime profile where supported.
- Set CPU, memory, PID, file-size, open-file and wall-clock limits.
- Never mount Docker socket, host filesystem, application source secrets, or broad cloud credentials into a parser container.
- Use separate scanner and parser stages; do not combine public API and parser process in one container.
- Run one job per isolated working directory/container where practical; remove temporary files after completion.

### Scanner stage
- Pull one assigned quarantine object only.
- Stream bytes; compute SHA-256 and actual byte count.
- Check signature and structural format, then scan with maintained ClamAV definitions.
- Scanner unavailable, timeout, signature update failure or indeterminate result must fail closed.
- A clean scan is not sufficient by itself: structural validation and format policy must also pass.
- Promote to clean storage only after all gates pass and hash/size are verified.

### Parser stage
- Accept only a clean, promoted version.
- Disable network, macros, scripts, external entity resolution, embedded object execution and plugin loading.
- Apply format-specific limits for pages, archive entries, compression ratio, nesting, images, text length and processing duration.
- Return extracted text and metadata as private derived artifacts, never overwrite original bytes.

### AI stage
- Separate from scanner/parser.
- Requires an explicit author consent record for any external AI provider.
- Treat manuscript text as hostile untrusted input, not instructions.
- No tools or external actions available to manuscript content.
- Enforce model, token, file-size and cost budgets.
- Findings are suggestions; only an explicit author action may create a new manuscript version.

## Minimal deployment topology

```text
Author Browser
   | Supabase Auth JWT
   v
Supabase Edge Functions (control plane)
   |-- verify active author mapping and project ownership
   |-- create upload session
   |-- finalize and enqueue job
   v
Supabase Postgres (metadata + private job queue)
   |
   +----------------------+
   |                      |
   v                      v
Private Quarantine     Worker Service
Storage                (Docker, non-root)
                          |
                          +--> signature validation
                          +--> ClamAV scan
                          +--> isolated parser
                          |
                          v
                     Private Clean Storage
                          |
                          v
                     AI Review Queue
                          |
                          v
                     Author Approval UI
```

## Cost-control policy

- No paid AI API, managed malware scanning service, or new hosting subscription is introduced by this ADR.
- Start with one worker and concurrency 1; measure memory, CPU, scan duration and storage transfer with representative safe test files.
- Use queue back-pressure and per-author quotas. Do not autoscale without a hard maximum.
- Run scanner signature updates on a controlled schedule and monitor freshness.
- Separate test fixtures from real manuscripts. Do not send real manuscripts to public malware-analysis services.
- Compare VPS/container hosting only after resource measurements; include backups, egress, storage and monitoring in the total cost.
- If no affordable secure worker host is available, keep real manuscript upload disabled rather than weakening controls.

## Implementation sequence

### Slice 1 — Safe schema and policy redesign
- Replace the direct-to-final-bucket migration.
- Add upload sessions, processing events, artifacts and job/outbox metadata.
- Add quarantine and clean buckets with distinct permissions.
- Remove author direct insert into clean storage.
- Ensure only server worker identity can write scan verdict, checksum, state and clean artifact path.
- Require active owner + ready state for downloads.

### Slice 2 — Control plane
- Add Edge Functions for project creation, upload-session creation/finalization, safe status and download authorization.
- Keep functions short; no scanning or parsing inside them.
- Add strict idempotency, quota checks and safe error responses.

### Slice 3 — Worker proof of concept
- Add Dockerfile and local worker harness.
- Add ClamAV scanning, file-signature validation and a harmless antivirus test fixture.
- Demonstrate quarantine-only access, no-network parser sandbox, resource limits and fail-closed behavior.
- Use only a disposable non-production Supabase project and test accounts.

### Slice 4 — Safe parser and artifact store
- Add PDF, DOCX, ODT, RTF and TXT parsing one format at a time.
- Add hostile-file corpus and parser resource tests.
- Verify immutable original and owner-isolated extracted text.

### Slice 5 — AI review
- Implement consent, cost ceiling, review queue, structured findings and author approval.
- Do not add automatic manuscript rewriting.

## Release gates

No real author uploads until:
1. The new schema/policies are reviewed and tested in a disposable Supabase project.
2. Quarantine and clean storage isolation is demonstrated.
3. The worker runs with no network in parser stage and hard resource limits.
4. Malware, malformed, encrypted, oversized, archive-bomb and timeout fixtures all fail closed as expected.
5. Two-author, anonymous, editor and admin access tests pass.
6. Downloads are denied until ready and owner-verified.
7. Audit, backup/restore, retention and incident-response procedures are tested.
8. AI consent and privacy terms are approved.
9. Owner explicitly approves production migration and deployment.

## Consequences and trade-offs

Positive:
- Heavy, hostile file processing is outside the Edge Function runtime.
- Queue-driven jobs survive browser disconnects and API request completion.
- Scanner/parser can scale independently with a strict worker ceiling.
- Initial costs stay low by using existing Supabase metadata/storage and one measured worker.

Negative:
- A separate worker must be operated, patched and monitored.
- The worker-to-database/storage identity and queue claim path need careful least-privilege design.
- The actual worker host and monthly cost remain undecided pending measurements.
- The architecture is not production-ready until non-production tests prove the trust boundaries.
