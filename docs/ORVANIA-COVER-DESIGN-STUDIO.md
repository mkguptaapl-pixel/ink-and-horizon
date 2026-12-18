# ORVANIA Cover Design Studio

## Status and boundary
The Cover Design Studio is a browser-only concept prototype. Form fields and optional artwork remain in the current browser page. It has no Supabase integration, server persistence, manuscript access, AI image generation, paid provider, account save, team collaboration or print supplier integration.

The SVG and JSON downloads are local concept files. The SVG is not a printer-ready cover file and does not include a verified bleed, safe area, CMYK profile, embedded production fonts, printer template, final spine calculation or approved barcode.

## Current capabilities
- Front cover title, subtitle, author and imprint text.
- Back-cover description and optional author note.
- Live three-panel back/spine/front visual spread.
- Five curated colour palettes plus custom background and text colours.
- Optional local PNG/JPEG/WEBP artwork preview, maximum 8 MiB. SVG uploads are rejected to avoid treating active SVG content as trusted artwork.
- Trim width and height planning notes.
- Manually entered printer-confirmed spine width field; no automatic spine estimate.
- Local SVG concept export and JSON project snapshot.
- Responsive layout and dashboard entry point.

## Rights, privacy and content controls
- User artwork is read with the browser FileReader API and is not sent to a server by this prototype.
- Authors remain responsible for copyright, licence, model/property releases, font rights, trademarks and permission to use all cover assets.
- Do not use confidential or third-party artwork without permission.
- Do not log or upload manuscript, author or supplier data.
- A future server-side design service must use authenticated ownership, tenant-scoped private storage, file type/content validation, malware scanning, size limits, safe image decoding and explicit retention controls.
- AI-generated cover artwork must have a clear human review, rights/provenance policy, prompt-injection controls for uploaded reference material and a provider privacy/cost review before any provider is enabled.

## Print-production requirements
1. Obtain the selected printer's current cover template for the exact trim size, paper stock, binding, page count and finishing.
2. Calculate spine width only from the printer's verified paper caliper and binding rules. The author-entered field is a note, not a computed value.
3. Confirm bleed, trim, hinge, barcode quiet zone, safe areas, colour profile, image resolution, transparency and font embedding against supplier specifications.
4. Keep front, spine and back artwork versioned with a checksum.
5. Require author/rights-holder proof approval and an authorised production release separate from this concept preview.
6. Keep final production artwork, approved proof and supplier delivery package as distinct versioned assets.

## Suggested future entities and workflow
- cover_brief: author brief, audience, genre, references and content.
- cover_design: versioned design metadata and responsible creator.
- cover_asset: private original and derived assets, checksum, MIME, dimensions and rights evidence.
- cover_proof: immutable rendered proof version, printer template reference and review state.
- design_review: author/editor comments and explicit approval or rejection.
- production_artwork: final preflighted files linked to an accepted production specification.

Suggested states: draft_brief → design_in_progress → internal_review → author_review → revision_requested → author_approved → preflight_pending → preflight_passed → production_release_eligible. Only a separate authorised release action may issue final files to a supplier.

## Accessibility and quality
The page uses labelled controls, semantic headings, accessible status messages, keyboard-operable buttons, descriptive preview text, responsive layout and client-side file validation. Playwright coverage includes preview composition, live field updates, palettes, missing spine warnings, rejected SVG artwork, downloads and dashboard navigation.

## Activation gates
Before enabling persisted or AI-assisted cover work:
- Implement RLS and negative cross-author access tests.
- Add private storage, malware scanning, image decoder isolation and content safety checks.
- Approve artwork rights and AI provider privacy/cost terms.
- Implement versioned design/proof records and immutable approvals.
- Validate preflight against the selected printer's actual template.
- Obtain explicit human proof approval and production release before supplier delivery.
