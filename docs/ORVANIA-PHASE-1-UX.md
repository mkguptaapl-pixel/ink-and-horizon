# ORVANIA PUBLISHING — Phase 1 Website Experience Specification

## Product direction
Build a premium, trustworthy, international publishing-house website. All public-facing website content and interface copy must be in English. Development discussion with the owner may be in Hindi; this does not change the website language.

## Design principles
- Editorial and literary, not a generic SaaS template.
- Clear author-first value proposition and transparent publishing terms.
- Warm ivory surfaces, deep ink/navy foundations, restrained brass accents.
- Elegant serif display typography paired with a highly readable sans-serif body font.
- Responsive layouts, keyboard access, visible focus states, readable contrast, and reduced-motion support.
- No unsupported claims about guaranteed sales, global distribution, bestseller status, or integrations.

## Public information architecture
1. Home — publishing-house proposition, featured catalogue, formats, author invitation, trust signals, contact.
2. Books — searchable/filterable catalogue with book detail pages as the catalogue grows.
3. Publishing Services — traditional submission route and paid self-publishing route, with clear scope and terms.
4. Pricing — transparent package comparison and optional services; prices must be costed before publication.
5. About — mission, editorial standards, rights and author-first principles.
6. Contact — publishing enquiry and support channels.
7. Author Portal — separate authenticated workspace; never expose another author's records.
8. Admin Portal — separate restricted workspace; preserve existing Supabase Auth and role checks.

## Homepage acceptance criteria
- English-only visible copy and document language en.
- Responsive navigation and working internal links.
- Featured books and public author profiles continue to load from approved public Supabase queries.
- Publishing enquiry clearly explains what happens; it does not imply that manuscripts are uploaded or stored if they are not.
- Existing public catalogue, admin login, and book/author management remain functional.
- Empty, loading, error, and success states are understandable.
- No secrets or privileged keys in browser assets.

## Publishing services acceptance criteria
- English-only content.
- Traditional publishing is described as selective, without a promise of acceptance.
- Self-publishing scope, deliverables, costs, rights, royalties, and limitations are confirmed in writing before payment.
- No guarantee of sales, rankings, reviews, or retailer placement.

## Phase 1 delivery sequence
1. Establish a passing desktop/mobile regression baseline.
2. Standardise English-only public content and navigation.
3. Finalise shared design tokens and accessible components.
4. Refine homepage and publishing services page.
5. Add pricing/about/contact pages only after content and commercial terms are approved.
6. Verify the result with Playwright on desktop and mobile before merging.

## Release gate
Do not merge if existing login, catalogue, author visibility, local links, or desktop/mobile checks regress. Security-sensitive changes require Backend/Security and QA review.

## Branding consistency
- ORVANIA PUBLISHING is the sole current public-facing brand.
- The repository README title and description must match the homepage and publishing-services page.
- The retired INK & HORIZON name must not appear in current public-facing copy or repository presentation. The existing GitHub repository slug may remain unchanged.
- A Playwright regression test checks the README branding so future changes do not reintroduce the retired name.
