# ORVANIA SEO, AI discovery and public-site audit

**Review date:** 19 December 2026  
**Scope:** Public website and a development-only SEO/accessibility improvement branch.  
**Development branch:** `feat/orvania-seo-ai-discovery`  
**Status:** Draft changes only. No production deploy, DNS change, indexing submission or live crawler-policy change was performed.

## Executive summary

A live public-domain review found that the homepage was reachable, but the public sitemap URL returned HTTP 404. A separate static audit could not complete its HTML validation stage. The website analyzer returned a grade of **C (76/100)** across four pages and reported a mobile PageSpeed score of **100/100**.

The strongest reported gaps were publisher trust signals, missing Organization structured data and missing XML sitemap discovery. The development branch now contains corrected metadata, Organization JSON-LD, a two-page canonical sitemap, an AI-readable `llms.txt`, a proposed search-only AI crawler policy and corrected editorial text colours. These changes are not live until the relevant Draft PR is reviewed, merged and separately deployed.

## Evidence from public-domain checks

### Website Analyzer

- Overall grade: C, 76/100.
- Readers and Conversion: 58/100.
- Search Visibility: 66/100.
- Speed and Mobile: 100/100.
- AI Search Readiness: 78/100.
- Security and Trust: 84/100.
- Accessibility: 90/100.
- 20 review signals across four pages: two high-priority, ten medium and eight low.
- Top findings: missing publisher trust signals, no Organization entity markup, and no XML sitemap found.

The mobile score is the result reported by the analyzer, not a guarantee that every device/network will score 100. The overall grade is not a search ranking or indexing result.

### Public homepage audit

- Homepage response: HTTP 200.
- Two sampled links were checked; both returned HTTP 200.
- No broken links were found in that two-link sample.
- Three informational SEO notes were reported: short meta description, absent canonical declaration and incomplete Open Graph metadata.
- HTML validation was unavailable during that live-page audit. This must not be represented as a successful live HTML validation.
- The bounded sitemap-first site audit found only the root candidate because sitemap discovery failed; its coverage was partial, not a site-wide pass.

### Sitemap endpoint

The live `https://orvaniaglobal.com/sitemap.xml` check returned HTTP 404. This explains the incomplete sitemap-first audit. The repository branch already had a sitemap file, but that file was not present at the tested public endpoint at audit time. The development fix therefore does not imply that the public domain has been updated.

### Launch-check plugin limitation

The Website Launch Check service returned HTTP 404 from its plugin endpoint. No launch score or security-header result is claimed from that tool.

## Changes in this Draft branch

### Homepage metadata and Organization identity

- Added a self-referencing canonical URL.
- Added Open Graph title, description, URL, image and image-alt text.
- Added Twitter title, description, card type and image.
- Added an Organization JSON-LD entity containing only the confirmed public brand name, canonical URL, logo URL and a modest description.
- Shortened the homepage title and meta description after the metadata plugin flagged the initial values as longer than its common editorial range.

The current social image is the existing brand SVG. A dedicated, approved 1200×630 social-preview graphic remains a worthwhile follow-up; no unapproved brand artwork or factual claims were invented.

### Publishing-services page

- Added Open Graph URL/image and Twitter metadata.
- Added Organization JSON-LD using the same public organization details.
- Kept the current canonical URL and existing page content.

### Canonical sitemap

The new sitemap lists only:
- `https://orvaniaglobal.com/`
- `https://orvaniaglobal.com/publishing-services.html`

The sitemap intentionally excludes pages observed in this branch with `noindex,nofollow` declarations, including the privacy draft, author account/dashboard and development studios. Do not add those pages until they are public, indexable and their content is ready.

### Robots.txt and AI discovery

- Retains a general public crawl allowance while disallowing admin, author, API and Supabase paths.
- Proposes allowing AI answer/search crawlers while blocking a set of AI model-training crawlers.
- Lists the canonical sitemap URL.
- Adds root `llms.txt` with only the public homepage and publishing-services page.

**Owner decision required:** The `search_only` crawler policy is a proposed public content-use preference. It will affect which AI crawler classes are asked to access public pages if deployed. Review and approve or change it before production release. Robots rules are crawl instructions, not access control; private content must remain protected by authentication, authorization and server-side data policies.

The `llms.txt` format is a proposed discovery convention. It does not guarantee that any AI tool will fetch, understand or cite the website.

### Accessibility palette

The initial contrast check identified several low-contrast gold/grey text combinations on light backgrounds. The branch now uses:
- Editorial gold text: `#846333`.
- Muted body text: `#526267`.

WCAG 2.2 AA contrast checks reported:
- `#846333` on the sampled light surfaces: ratios 5.10:1, 5.46:1, 4.55:1, 4.51:1 and 4.71:1.
- `#526267` on the same surfaces: ratios 5.89:1, 6.30:1, 5.26:1, 5.21:1 and 5.44:1.
- Sampled text combinations on dark brand surfaces and primary button text also passed normal-text AA.

These are tool-checked colour pairs, not a complete manual WCAG audit. Keyboard operation, screen-reader announcements, zoom/reflow and actual rendered contrast on every component still require browser review.

## Validation performed on branch content

- SEO metadata audit on homepage source: no errors or warnings; two informational notes before title/description shortening.
- JSON-LD syntax audit: one block checked, zero issues.
- Local CSS parsing: zero syntax errors on homepage CSS and publishing-services CSS.
- Final SEO metadata audit on homepage and publishing-services HTML: zero actionable issues.
- JSON-LD syntax audit: one Organization block checked on each page; zero syntax issues. This is JSON syntax validation, not a full Schema.org eligibility review.
- Local CSS parsing: zero syntax errors on homepage CSS and publishing-services CSS.
- Sitemap inventory of the branch-supplied XML: two valid canonical page URLs, zero duplicates, zero invalid/external entries and zero observed canonical/noindex/robots conflicts. Independent full discovery was not supplied, so the inventory remains coverage-limited.
- WCAG contrast checker: all sampled final foreground/background pairs passed normal-text AA.
- Nu HTML Checker was temporarily unavailable during the final raw-HTML validation attempt. HTML validation therefore remains unverified by that checker.
- Exact-head GitHub Actions run [#50378144757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50378144757) on commit `8ef09a35b8194fcecd5083ed5ae004c29b960e28`: all three jobs succeeded.
  - Playwright: desktop and mobile Chromium suite passed; HTML report artifact uploaded.
  - Agent skill registry, Python scanner unit tests and Supabase Edge Function type-check passed.
  - Disposable PostgreSQL suite applied the author enquiry, identity, private Storage, quarantine, milestone and admin-control migrations; all associated RLS/grant/runtime checks passed in the ephemeral database.
  - Disposable real-ClamAV EICAR integration passed using the in-memory fixture.
- This is repository CI and ephemeral-database evidence. It does not prove hosted disposable Supabase credentials/redirects, production deployment, hosted scanner operations, Google indexing or a full manual accessibility audit.

The public-site scan and repository source are different evidence sources. A green branch CI run does not make the production domain reflect this branch.

## Publisher trust signals still requiring owner input

The analyzer's missing-trust-signals finding cannot be responsibly cleared by fabricating business or editorial facts. Before the public launch, ORVANIA should approve and publish:

1. The exact legal operating entity, registered address and official business contact.
2. A named editorial/review owner and an accurate explanation of how editorial decisions are made.
3. A corrections/complaints policy, including a real contact route and response expectation.
4. Final privacy contact, data-retention period, hosting/service-provider disclosures and applicable legal terms.
5. Approved rights, permissions, refund/withdrawal and fulfilment policies, consistent with signed author agreements.

A draft privacy notice already states that several operational/legal details need confirmation. It must not be presented as a final legal policy until reviewed.

## Release gates and next work

1. Merge and deploy the approved SEO/AI-discovery PR through the normal release process, then re-check live `/sitemap.xml`, `/robots.txt`, `/llms.txt`, homepage metadata and headers.
2. Submit the sitemap through Search Console only after the live endpoint is verified and the domain property is controlled by ORVANIA.
3. Decide the AI training/search crawler policy before publishing it.
4. Approve missing legal and editorial trust details without inventing them.
5. Create an accessible, brand-approved social preview graphic.
6. Run an additional browser-based WCAG review and verify keyboard/mobile navigation, consent interaction and all public links.
7. Re-run SEO/AEO and launch readiness after deployment; record exact dates, scores and coverage.

## Safety boundary

This branch does not activate author login, manuscript uploads, payments, royalties, distribution, customer support email, production API or a live database. No production secrets, real customer records or private manuscripts were used. No merge or deployment was performed as part of this audit.
