# ORVANIA manuscript format support decision

**Status:** Engineering decision for staged prototypes. No production formats are enabled by this document.

## Current allowlist

| Format | Prototype status | Decision |
|---|---|---|
| TXT | Implemented | Strict UTF-8, NUL rejection, byte and extracted-text limits |
| DOCX | Implemented | OOXML ZIP checks, external relationships/macros/embedded objects rejected; basic text extraction only |
| ODT | Implemented | ODF ZIP and mimetype checks; scripts/embedded objects rejected; basic text extraction only |
| PDF | Not implemented | Separate sandbox and adversarial corpus required |
| RTF | Not implemented | Separate parser and control-word/group limits required |

The current parser's DOCX/ODT output is plain-text extraction, not fidelity-preserving manuscript conversion. Tables, headers, footnotes, comments, tracked changes, images, page layout and some reading-order details may be lost. The author must always retain the immutable original.

## Explicit legacy Office rejection

Legacy binary Word `.doc` files and macro-enabled Office `.docm` / `.dotm` files are not part of the prototype allowlist. They must be rejected by both the scanner worker and parser; do not route them through DOCX extraction or attempt format conversion in the shared process. Supporting legacy `.doc` would require a separately selected and sandboxed parser, an adversarial test corpus, and a new owner-reviewed format decision. Macro-enabled formats remain rejected even if their content appears otherwise readable.

## PDF decision

Do not add a PDF dependency to the shared web/API process. Evaluate a maintained parser in a dedicated, network-disabled container with non-root identity and strict CPU, memory, PID, temporary-disk and wall-clock limits.

Candidate evaluation order:
1. Evaluate a pure-Python parser such as pypdf for basic text extraction because it avoids loading a native renderer into the worker. Pin an exact release and transitive dependencies, review advisories, and test pathological object graphs and decompression behavior.
2. If the pure-Python candidate cannot safely meet extraction requirements, evaluate a separately isolated PDFium-based worker. Treat the native parser as a higher-risk component; require a hardened image, syscall restrictions where available, no network, read-only input and disposable scratch.
3. Do not use shell-out utilities from the web/API process. Any helper process must use fixed arguments, no shell, bounded output, timeout and process-tree termination.

Initial PDF policy when eventually implemented:
- Reject encrypted/password-protected, malformed, truncated, linearization-inconsistent or unsupported PDFs.
- Require the %PDF- signature and independently parse structure; extension/MIME alone is not proof.
- Bound file bytes (initially 50 MiB), page count (initial pilot 500), object count, recursion/decompression, extracted characters (1 million), per-page text, images and processing time.
- Reject or strip active content: JavaScript, launch actions, embedded files, rich media, XFA, forms with actions, external references and portfolios. Never execute or resolve links.
- Do not render images/OCR in the first release.
- Keep extraction provenance: parser version, source SHA-256, page count, output size, completion state and reason code.
- Any parse timeout, resource exhaustion, parser warning classified as unsafe, or hash mismatch fails closed.

The 500-page limit is a proposed pilot default, not a tested capability or final customer promise. Tune only after resource tests.

## RTF decision

Evaluate a maintained RTF-to-text parser in a separate network-disabled container. Do not use regular-expression-only stripping as a production parser; RTF has nested groups, escaped control symbols, code-page handling and binary destinations.

Before enabling RTF:
- Pin exact parser and transitive dependencies; review maintenance and vulnerability history.
- Enforce byte, group nesting, control-word count, binary payload, text output and wall-clock limits.
- Reject object, object-data, picture, field, file-table, embedded OLE and unknown binary destinations in the first release.
- Never dereference external file paths, URLs, templates or linked objects.
- Define and test a strict code-page/Unicode fallback policy; reject ambiguous or invalid encodings.
- Test deeply nested groups, huge numeric control parameters, malformed braces, binary length mismatch, huge picture/object payloads and malformed Unicode escapes.
- If the parser cannot prove a safe, bounded extraction, reject the file without fallback to a weaker parser.

## Common acceptance gates

A format is not enabled until:
1. Its parser runs in a separate unprivileged, no-network container with read-only source and bounded resources.
2. Exact dependency/image versions are pinned and reviewed.
3. A representative legitimate corpus and adversarial corpus pass.
4. Parser timeout, crash, malformed input and resource exhaustion all fail closed.
5. Output is bounded, provenance-linked to the immutable source hash, and stored only as a private derived artifact.
6. Cross-author access and pre-ready download denial are verified in a disposable Supabase environment.
7. AI review is denied until author consent is recorded.
8. The original file remains byte-for-byte unchanged.

## Explicit non-goals

No OCR, macros, document rendering, embedded object extraction, linked-file resolution, archive extraction for users, format conversion, AI review or automatic manuscript rewriting is part of the initial parser release.
