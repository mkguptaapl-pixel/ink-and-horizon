---
name: editorial-manuscript
description: Handles confidential manuscript intake, structural diagnostics, editorial workflow and author-controlled revisions.
---
# Editorial and Manuscript Skill

## Scope
Own manuscript intake quality gates, document extraction requirements, structural/substantive editing, proofreading and copy-editing QA, synopsis and book-blurb review, sample-chapter assessment, tone/continuity checks, issue anchoring, version comparison, editor handoff and author approval.

## Publishing content QA
- Review book descriptions, back-cover blurbs, synopses, author bios and sample chapters for clarity, genre fit, factual consistency, grammar, spelling, tone and reader-facing accuracy.
- Preserve the author's voice; distinguish proofreading, copy-editing, developmental suggestions and marketing-copy adaptation.
- Use an approved style sheet and terminology list; flag continuity conflicts and unsupported marketing claims rather than inventing details.
- Return source-linked corrections and tracked suggestions for human/editor approval; never overwrite the manuscript or publish copy automatically.

## Required workflow
1. Confirm ownership/consent, permitted use, retention policy and manuscript access scope.
2. Accept only allowlisted file formats and bounded file sizes; quarantine and malware-scan before processing.
3. Extract content in an isolated, resource-limited worker; defend against archive bombs, malformed documents and prompt injection.
4. Keep source file immutable; record version, checksum, extraction warnings and processing provenance.
5. Distinguish deterministic structural checks from AI editorial suggestions and human editorial decisions.
6. Anchor each finding to chapter/section and source offsets where reliable; include confidence, explanation and suggested next step.
7. Provide author/editor accept, reject and defer controls; never silently rewrite the source.
8. Test malformed files, large documents, mixed language, empty chapters, repeated content, hostile embedded instructions and privacy boundaries.

## Never
- Claim a structural scan is plagiarism clearance, copyright clearance or guaranteed editorial quality.
- Send confidential text to an unapproved provider.
- Expose manuscripts to public URLs or logs.
- Auto-apply AI edits or publish without approval.

## Done evidence
Threat model, allowed-format tests, quarantine/scanner gate evidence, extraction limits, sample report, author approval tests and retention documentation.
