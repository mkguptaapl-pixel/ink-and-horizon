# ORVANIA PUBLISHING — Website audit and redesign notes

**Review date:** 18 December 2026  
**Scope:** Public homepage, publishing-services page, admin entry-point placement, catalogue behaviour, test setup and competitor-facing information architecture.  
**Release status:** Development review only. No production deployment or Supabase schema/data/policy changes are included.

## Executive assessment

The existing site already has a distinctive editorial palette (deep blue-green, warm paper and muted gold), a serif/sans-serif pairing, a bilingual switch, a public catalogue query and a protected admin login. The core visual direction is worth retaining.

The main gap is not simply colour or decoration. The visitor journey needs clearer hierarchy: readers should find books, while authors should quickly understand publishing routes, likely services, next steps and commercial safeguards. Public pages must also distinguish a working feature from a planned or enquiry-only service.

## Findings from the repository

| Area | Finding | Redesign response |
|---|---|---|
| Navigation | Admin Portal was visible in the public header. | Removed the admin link from public navigation; admin.html remains available by direct URL and still requires authentication/authorisation. |
| Author enquiry | The form opens a pre-filled mailto draft; it does not submit to a server or save a record. | Kept the current behaviour and made the limitation visible before the visitor submits. |
| Catalogue | Homepage had two static entries; Supabase records were appended without checking for duplicate titles. | Kept the known featured entries and added duplicate-title protection to the read-only catalogue loader. |
| Author directory | Two placeholder author cards could be mistaken for actual people. | Removed fictional/empty profile cards; only known profiles and public database profiles are shown. |
| Publishing routes | The services page explained traditional and paid self-publishing, but the route comparison and pricing explanation were visually dense. | Reworked into two clear route cards, a five-step journey, service categories, quote contents and FAQs. |
| Trust and claims | Generic global-reader language did not explain what an author can rely on. | Replaced with process commitments: written scope, written terms, rights/royalties by agreement and no guaranteed sales/rankings. |
| Mobile access | Mobile menu toggled visually but did not expose expanded state to assistive technology. | Added aria-controls, aria-expanded, close-on-navigation, Escape handling and visible focus treatment. |
| SEO/share metadata | Basic title/description existed; social preview and canonical metadata were limited. | Added canonical, Open Graph and Twitter summary metadata on the public pages. |
| Test isolation | Public-page browser tests could read from the configured Supabase project. | Public catalogue tests now use mock client fixtures; no production records are written or required for the UI tests. |

## Competitor review and lessons

Reviewed public-facing information architecture and service presentation on 18 December 2026:

- Bookbins (https://bookbins.in/): clear separation of publishing, marketing, author services, store, events, authors and newsletter. Its language support and quote journey are useful references.
- White Falcon Publishing (https://whitefalconpublishing.com/): prominent process explanation, author dashboard/sales visibility, rights messaging and a publishing calculator. ORVANIA should not copy unverified claims or imply equivalent live functionality.
- 24by7 Publishing (https://www.24by7publishing.com/): broad service breadth and self-service links. Its large menu demonstrates why ORVANIA should prioritise a smaller, clearer navigation system.
- Reedsy (https://reedsy.com/): product-led architecture around professional services, writing tools, learning and book discovery. This is a useful longer-term reference for an author workspace.
- Jaguar Books pricing (https://jaguarbooks.com/pricing/): example of separating complete publishing packages from individual services and answering buying questions.

### ORVANIA positioning opportunity

Build a focused, author-first experience around **clear publishing routes + written scope + realistic expectations + reader discovery**. A credible, transparent process is a stronger differentiator at the current stage than claiming an extensive reader network, global placement or a large operational team.

## Design decisions in this update

1. Preserve the ORVANIA logo and the editorial deep-teal / warm-paper / muted-gold identity.
2. Use a more consistent grid, card rhythm, type hierarchy, rounded surfaces and responsive spacing.
3. Make Books, How It Works, Services, Our Approach and Contact the public navigation priorities.
4. Explain traditional publishing consideration separately from author-funded paid self-publishing.
5. Do not display invented reviews, readership figures, client logos, author profiles or sales guarantees.
6. Keep audio/video and wider distribution described as project-dependent rather than universally available.
7. Keep the admin route protected; remove its prominent public menu placement.
8. Keep the email-draft enquiry limitation explicit until a genuine backend submission flow is implemented.

## Remaining launch blockers / items requiring business confirmation

- Confirm the official public contact email before launch. The current form still opens a draft addressed to the email already present in the repository.
- Decide actual service rates or approve a custom-quotation-only public position.
- Finalise author agreements, rights/licence clauses, cancellation/refund terms, privacy notice and manuscript-retention policy with appropriate professional review.
- Confirm which ISBN, print, ebook and distribution services ORVANIA can operationally deliver and under what terms.
- Add real approved book-cover assets, complete metadata and verified buy links before presenting a full retail catalogue.
- Implement a secure server-side enquiry/submission workflow before advertising online manuscript upload or submission tracking.
- Verify DNS, HTTPS, GitHub Pages/custom-domain deployment and the live pages from a normal browser. A repository audit alone does not prove the public domain is serving the latest branch.

## Safety and release boundary

This update changes only static public-page presentation, explanatory copy, tests and documentation on the existing development branch. It does not deploy the site, merge a pull request, touch production Supabase tables/policies/data, or add secrets. Review the pull request and its CI result before any release decision.
