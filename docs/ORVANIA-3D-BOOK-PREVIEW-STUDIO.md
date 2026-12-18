# ORVANIA 3D Book Preview Studio

## Status and boundary
This is a browser-only visual mockup prototype. It uses CSS 3D transforms to show a front cover, spine, back cover and a decorative page block. It is a presentation aid, not a physical scale model, print proof, printer template, or final production asset.

Book metadata and visual controls are processed in the current browser page. Optional front-cover artwork is read locally for preview and is not uploaded or persisted. The project JSON export contains text and visual settings only; it does not embed uploaded artwork.

## Current capabilities
- Live title, subtitle, author, imprint, back-cover description and spine text.
- Five colour palettes and local PNG/JPEG/WEBP artwork preview (maximum 8 MiB).
- SVG and unsupported MIME types rejected.
- Adjustable horizontal rotation, vertical tilt and illustrative thickness.
- Warm, cool and dark stage backgrounds.
- Responsive CSS 3D mockup with front, spine, back and page-block faces.
- Local project JSON export and author dashboard entry point.
- Playwright coverage for text updates, palette/view controls, invalid uploads, export and navigation.

## Known limitations
- The CSS model is illustrative and not calibrated to a physical book.
- The thickness slider is a visual effect only; it is not calculated from page count, paper bulk, binding, lamination or printer tolerances.
- The back-cover barcode is a decorative placeholder, not a valid ISBN/EAN barcode.
- Uploaded artwork is shown as a front-cover background only; it is not wrapped around a printer's full cover spread.
- No bleed, safe area, spine width calculation, CMYK conversion, colour profile, font embedding, barcode generation, image resolution preflight, PDF export, print template, 3D file export or print proof validation.
- No drag-to-rotate gesture; rotation is controlled through accessible range inputs.
- JSON export excludes the artwork binary.

## Production handoff requirements
A production cover package must be generated from the final approved edition specification and printer template. It must verify trim, page count, paper stock, binding, spine width, bleed, safe areas, barcode placement, image DPI, colour profile, font embedding/licensing, transparency and PDF/X or the printer's required standard. The author and production operator must approve a final proof before release.

## Future architecture
- Link a mockup to a specific book edition and immutable cover-design revision.
- Store artwork in private object storage with author/tenant RLS and malware scanning.
- Use an isolated render service with strict image dimension, pixel and file-size limits.
- Generate deterministic print cover PDF and separate low-resolution marketing mockups.
- Track renderer version, source checksums, font and image rights, preflight report and proof approval.
- Keep printer submission and production release as separately authorised actions.

## Activation gates
- Authenticated ownership and cross-author access tests.
- Private asset upload, retention, deletion and malware scan.
- Printer-specific template and validated spine calculations.
- Image/font rights and resolution checks.
- Deterministic rendering, preflight and visual regression.
- Human author/editor approval and production release audit.
