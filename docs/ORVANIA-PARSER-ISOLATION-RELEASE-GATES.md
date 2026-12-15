# ORVANIA parser isolation and format release gates

## Decision

Keep malware scanning and document parsing in separate, unprivileged, network-disabled containers. The scanner's clean result is necessary but not sufficient to parse a file. The parser receives only a quarantined, immutable object after a trusted orchestrator verifies the scanner job and source hash.

## Prototype scope

The initial parser prototype supports TXT, DOCX and ODT only. It applies compressed size, ZIP entry count, per-member expansion, total expansion, compression ratio, duplicate-name, path traversal, symlink, encryption, XML declaration, external DOCX relationship, macro payload and extracted-text limits. PDF and RTF are explicitly rejected, not guessed or partially parsed.

## Mandatory container boundary

- Non-root UID; read-only input mount; no network; no credentials; no Docker socket.
- CPU, memory, PID, scratch-disk and wall-clock limits enforced by the container runtime.
- Separate scratch filesystem with no host persistence; output cap enforced by orchestrator.
- Parser process receives only one server-generated input path and has no ability to write to source/quarantine.
- Image and all OS/Python dependencies must be pinned by digest/version and vulnerability-reviewed before real use.
- Scanner verdict, parser output, hash and state transition are server-owned; client-supplied verdicts are ignored.
- Parser output is untrusted. Never execute macros, embedded objects, scripts, external links or document actions.

## Required validation before any production use

1. Run unit tests and container smoke tests on the exact image/runtime.
2. Test malformed, truncated, encrypted, duplicate-entry, path-traversal, ZIP-bomb, high-ratio, huge XML, deeply nested XML, entity declarations, external relationships, macros and timeout fixtures.
3. Add parser process kill tests and verify memory/CPU/PID/tmpfs limits.
4. Validate all formats with representative legitimate documents and independent format validators.
5. Verify scanner-clean source hash equals parser input hash; preserve original bytes immutably.
6. Store extracted text only as a private derived artifact with retention controls; never overwrite original manuscript.
7. Require explicit author consent before AI review. Treat manuscript content as untrusted data and defend against prompt injection.
8. Add audit events, quotas, retry/idempotency, retention/deletion and backup/restore tests.
9. Test two-author isolation, anonymous, editor and admin behavior on a disposable Supabase project.
10. Security review and explicit owner approval before enabling upload, parsing, AI review or downloads.

## Known limitations

This prototype is not a malware scanner, not a production parser service and not a complete file-format validator. DOCX/ODT text extraction is intentionally basic; formatting, comments, tracked changes, footnotes, headers, images, tables and embedded objects may not be represented faithfully. PDF and RTF support are not implemented. No queue, Supabase API, storage promotion, author-facing UI, or AI review is connected.
