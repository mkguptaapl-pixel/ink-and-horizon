# ORVANIA PUBLISHING — Website Quality Audit

Audit date: 18 December 2026  
Audit basis: repository source on `main`, current Playwright suite, and publicly available competitor positioning. The live domain could not be independently rendered by the browser inspection tool in this audit, so visual findings below are based on the checked-in source and must be confirmed against the deployed site after release.

## Executive assessment

The site has a coherent literary visual direction (deep ink, warm paper, restrained gold, serif display typography) and a useful starting structure. It is not yet at the standard of a mature international publishing platform. The most important gaps are content credibility, consistent page design, discoverability, accessibility, and end-to-end testing—not simply adding more decoration.

## Findings

### High priority

1. **Public navigation exposes the Admin Portal.** A private sign-in destination should not be a primary public navigation item. Authentication remains the security boundary; hiding the link is only a UX improvement.
2. **Catalogue mixes real titles with placeholder cards.** “Stories in Hindi”, “Your Story, Published”, “Your name here”, and “The next story” read as unfinished demo content. Catalogue cards should represent real published or clearly labelled upcoming titles only.
3. **Catalogue metadata is too limited.** The current `books` table stores title, author, genre and status only. It does not store cover image, synopsis, language, format, ISBN, publication date, retailer URL or availability. The public catalogue therefore cannot yet deliver a rich, book-retail experience. Do not add production schema changes as part of a visual-only release.
4. **No complete book-shopping journey exists yet.** The repository has a homepage catalogue but no individual book detail pages, shopping cart, checkout, or verified retailer purchase links. The current card action is an enquiry, so the site should not imply that direct book purchasing is already available.
5. **Language filters overpromise.** The homepage offers English/Hindi filters, but the public catalogue query does not retrieve a language field. The filter model must match real metadata.
6. **Publishing enquiry is an email hand-off, not an online submission workflow.** The page correctly discloses this, but the CTA and confirmation should continue to make that clear. Do not imply the manuscript or enquiry is stored in a portal.
7. **Contact destination is a personal Gmail address embedded in client-side JavaScript.** Confirm an official role-based business email before replacing it; do not invent a contact address.

### Medium priority

8. **Publishing Services page is visually and structurally separate from the homepage.** It lacks the same full navigation, footer system and page-level polish.
9. **Mobile navigation needs stronger accessibility state.** The menu button should expose `aria-expanded` and `aria-controls`; keyboard focus and reduced-motion preferences should be respected.
10. **SEO/social metadata is minimal.** Add canonical and Open Graph metadata with accurate, non-inflated claims. Do not add fabricated reviews, sales numbers, distribution reach or awards.
11. **Author area contains placeholder profile cards.** Keep the founder/author profile factual and label the remaining space as an invitation or future directory rather than invented authors.
12. **Current E2E tests are a smoke baseline.** They check page presence and local links, but do not adequately verify mobile menu behavior, filters, language switching, form validation, keyboard focus, console errors, or the actual content of the services page.

### Existing strengths to preserve

- Clear ORVANIA PUBLISHING identity and literary visual palette.
- Responsive CSS foundations on the homepage.
- Explicit distinction between selective traditional publishing and paid self-publishing.
- Honest disclaimers that sales, acceptance and retail placement are not guaranteed.
- Admin page uses Supabase Auth and checks the signed-in user's admin role.
- Public catalogue uses Supabase's public read path; do not weaken RLS or expose privileged keys.

## Competitor benchmark

The review uses public-facing patterns from:
- [Ritera Publishing](https://riterapublishing.com/) — clear publishing routes, package comparison, author results and documented case studies.
- [Astitva Prakashan](https://astitvaprakashan.com/self-publishing-services/) — service discovery, author FAQs and clear next steps.
- [Reedsy](https://reedsy.com/blog/best-self-publishing-companies/) — specialist author services, professional marketplace positioning and author education.
- [IngramSpark](https://www.ingramspark.com/) — clear explanation of print-on-demand and distribution capabilities.

These are design and information-architecture references, not claims that ORVANIA currently offers the same scale, integrations or services.

## Recommended implementation sequence

1. Remove private admin navigation from the public menu; improve keyboard/mobile navigation and page metadata.
2. Remove placeholder catalogue/profile entries and align filters with data the application actually has.
3. Bring Publishing Services onto a consistent visual system; improve route comparison, deliverables, process, FAQs and clear quotation expectations without inventing prices.
4. Expand Playwright coverage for navigation, responsive behavior, filters, language switching, forms and page links.
5. Plan a separate catalogue and commerce phase for book detail pages, real cover art, synopsis, language, format, ISBN, publication date, purchase links and checkout. Review migrations and RLS before any production schema work.
6. Confirm official contact details and legal/privacy wording against real business operations before publishing changes.

## Safety and release controls

- Work on an isolated feature branch and submit a Draft PR.
- Do not deploy directly to the production domain.
- Do not alter production Supabase schema, policies, data, secrets, authentication or storage in this design phase.
- Keep the existing admin authentication and database authorization intact.
- Run automated checks and inspect the rendered desktop/mobile pages before requesting review.
