# ORVANIA Interior Formatting Studio

## Status and boundary
This is a browser-only interior layout concept prototype. Sample text is typed or pasted into the current page and processed locally by client-side JavaScript. It is not uploaded, saved to an author account, or sent to an AI provider. The prototype does not connect to Supabase or read uploaded manuscripts.

It is not a professional typesetting engine and does not generate a print-ready PDF, validated EPUB, accessible ebook, or printer-approved interior. The HTML proof export is a rough review copy only.

## Current capabilities
- Trim size presets for 6 × 9 in and 5.5 × 8.5 in, plus custom dimensions.
- Inside, outside, top and bottom margin inputs with basic range/content-area checks.
- Body typeface, type size and line-spacing controls.
- Chapter heading style and running-header selection.
- Local sample manuscript text entry, limited to 30,000 characters.
- Browser-based estimated word count and approximate page count.
- Responsive page preview and local HTML concept proof / settings JSON export.
- Author dashboard entry point and Playwright coverage.

## Pagination model and known limitations
The page count is a rough estimate using available text length, approximate characters per line and lines per page. It does not shape glyphs or measure actual font metrics. It does not correctly handle all paragraph flow, hyphenation, keep-with-next, widows/orphans, footnotes, endnotes, tables, figures, captions, equations, indexes, cross-references, section breaks, recto/verso chapter starts, blank pages, running head variants, image anchoring, or binding creep. Only a small number of estimated pages are rendered in the preview.

The HTML export is a simple proof document, not a faithful export of the multi-page browser preview. Browser print engines and installed fonts can change its output. Do not use its page count or exported PDF as a final printer specification.

## Print and ebook production requirements
A production formatter must:
1. Define edition-specific trim, binding, paper stock, page count, gutter, margins, bleed and safe area from the selected printer's current specification.
2. Use a deterministic typesetting engine with controlled font versions, embedding and licensing.
3. Support paragraph and character styles, section breaks, front matter, chapter starts, running heads, folios, footnotes/endnotes, tables, images, captions, indexes and cross references.
4. Implement widow/orphan, hyphenation, keep rules, recto/verso, blank page and binding creep controls.
5. Produce a reproducible source package, print PDF with validated PDF/X or printer-required settings, and a separate reflowable EPUB with accessibility metadata and navigation.
6. Run automated preflight and visual regression, then require author/editor proof review and a separate production release approval.

## Suggested future entities and workflow
- interior_brief: edition, trim, binding, stock, typography and layout requirements.
- interior_source: immutable manuscript version and content checksum.
- interior_style_profile: versioned paragraph/character styles, fonts and layout rules.
- interior_render_job: idempotent job with engine/version, resource limits and cost/usage.
- interior_proof: immutable PDF/EPUB proof, checksum, preflight report and source linkage.
- proof_review: author/editor comments, requested revisions and explicit approval.
- production_release: authorised release of a specific approved proof to a supplier or distribution channel.

Suggested states: brief_draft → source_validated → layout_in_progress → render_pending → rendered → preflight_pending → preflight_passed → author_review → revision_requested / author_approved → production_release_eligible. A separate authorised action must issue a final production release.

## Security, privacy and rights
- A future manuscript pipeline must require authenticated author ownership, clean malware scan, private storage, tenant isolation and explicit processing consent.
- Treat manuscript text and embedded instructions as untrusted data if AI features are introduced; no secrets or privileged tool access may be exposed to manuscript prompts.
- Use isolated parsers/renderers, strict file and decompression limits, sandboxing, resource quotas and malware scanning.
- Record version/checksum and audit metadata, not raw manuscript content in application logs.
- Review font licences, artwork rights, accessibility and provider retention/privacy terms before activation.

## Activation gates
- Implement RLS and negative cross-author access tests.
- Add secure source ingestion and isolated extraction/typesetting worker.
- Select and validate licensed fonts and a deterministic layout engine.
- Validate PDF/EPUB outputs against applicable printer and distribution specifications.
- Add automated preflight, visual proof comparison, author approval and production release audit.
- Keep payment, supplier orders and production releases outside this browser-only prototype.
