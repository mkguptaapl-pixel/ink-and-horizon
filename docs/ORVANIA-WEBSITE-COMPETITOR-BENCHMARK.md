# ORVANIA PUBLISHING — Website Benchmark & Product Recommendations

Research prepared: 18 December 2026
Scope: publishing businesses, academic author portals, SaaS onboarding and professional-services websites.
Purpose: translate proven public website patterns into an original ORVANIA customer journey. This is a qualitative desk review, not a claim of user testing or competitor financial verification.

## 1. Reference websites and patterns

| Reference | What the public site demonstrates | Transferable lesson for ORVANIA |
|---|---|---|
| BookBaby — https://www.bookbaby.com/ | Full-service self-publishing positioning; explains editing, cover design, formatting, printing, distribution and marketing; emphasizes author rights. | Explain the full publishing lifecycle and rights clearly. Separate services and distribution from promises of commercial success. |
| Cambridge University Press Author Hub — https://www.cambridge.org/authorhub/about-us | Dedicated author portal for sales information, royalty statements, publishing/marketing resources, editorial contact and author discounts. | An author login should lead to a useful workspace, not just a decorative sign-in page. Plan project status, approved documents, sales/royalty visibility and direct support. |
| IngramSpark — https://www.ingramspark.com/ | Self-service publishing/distribution platform with technical file and account requirements. | Explain platform-specific production requirements and distinguish publisher services from retailer/distributor services. |
| Stripe signup guidance — https://stripe.com/en-br/guides/atlas/optimize-your-customer-sign-up-and-sign-in-experience | Familiar sign-up patterns and reducing friction between website and account creation. | Keep login and create-account visible; ask only necessary details; explain the next step after registration. |
| SaaS website conversion patterns — https://www.suffdigital.com/resources/guides/best-saas-websites | Visible primary CTA, clear pricing, proof near conversion, objection handling and short signup paths. | Put packages, author account and trust information in the main navigation. Do not make visitors hunt for pricing or the next action. |
| Professional-services website examples — https://elementor.com/blog/professional-services-website-examples/ | Trust built through genuine testimonials, case studies, human expertise, clear navigation and mobile usability. | Use real author feedback, verified book examples, team credentials and transparent process. Never invent testimonials, awards or client counts. |
| Professional-services pricing guidance — https://www.broworks.net/blog/essential-website-page-types-for-business | Pricing pages can show scope, starting structures, what changes the quote, proof and a next step even when a fixed price is not suitable. | ORVANIA can show tiered packages and included services now, while final prices are quoted from word count, language, editing depth, formats and third-party costs. |

## 2. Gaps found in the ORVANIA website branch reviewed

- Homepage header had no author login or account-creation route.
- Publishing Services page explained routes and individual services, but had no named package tiers.
- Existing pricing copy explained why custom quotations are used, but did not help authors compare service levels.
- Homepage explained process and transparency, but did not yet make the ORVANIA differentiation easy to scan.
- Admin login exists for staff; it is not an author account portal and must not be presented as one.
- No verified public author profile/workspace schema or customer-facing auth flow was found in the reviewed branch. Production Supabase configuration exists in the repository; it must not be used for untested public sign-ups.

## 3. Changes proposed / previewed

1. Main navigation entry points for Log in and Create account.
2. A separate author-account page clearly labelled as a non-functional preview until auth, profile tables, RLS, email verification, password recovery and account deletion are implemented and tested.
3. Three package pathways:
   - Book Ready — production preparation for a near-final manuscript.
   - Author Complete — coordinated editorial, design and publishing preparation.
   - Author Signature — broader formats and separately scoped marketing.
4. Each package uses a custom quotation until supplier costs, service delivery costs, tax treatment and margin are validated. No invented rupee prices.
5. A Why ORVANIA section focused on verifiable operating commitments: route clarity, written scope, rights/royalties clarity, human review, no guaranteed-sales claims and modular formats.
6. Mobile navigation and tests should expose all customer journeys.

## 4. Critical product and trust rules

- Never advertise a package as including editing, ISBN, printing, distribution, audiobook or marketing unless the service is actually available and its scope/cost is approved.
- Do not imply traditional publishing acceptance is guaranteed.
- Do not promise bestseller status, sales, rankings, reviews or retailer placement.
- Publish fixed prices only after costing each deliverable, vendor charges, revision limits, taxes, payment milestones, cancellation/refund terms and margin.
- Do not launch public self-signup until the author data model, RLS policies, email verification, password reset, rate limits, abuse controls, privacy notice, deletion/export process and end-to-end tests are complete.
- The staff admin account and author account must use separate authorization policies. A user signing up as an author must never receive staff/admin privileges from client-controlled metadata.

## 5. Recommended next implementation order

1. Finalise package scope and approve price bands.
2. Design author account database schema and RLS policies in the disposable Supabase project only.
3. Build email-verified author sign-up, login, password recovery and protected author dashboard.
4. Add enquiry-to-account linking with explicit consent and safe ownership checks.
5. Add project milestones, document approvals and financial/royalty views only when source data is reliable.
6. Add real testimonials and case studies only after customer permission and evidence are available.
7. Run responsive, accessibility, security and end-to-end tests before production deployment.

## 6. Source links

- BookBaby: https://www.bookbaby.com/
- Cambridge University Press Author Hub: https://www.cambridge.org/authorhub/about-us
- IngramSpark: https://www.ingramspark.com/
- Stripe signup guidance: https://stripe.com/en-br/guides/atlas/optimize-your-customer-sign-up-and-sign-in-experience
- SaaS conversion patterns: https://www.suffdigital.com/resources/guides/best-saas-websites
- Professional-services website examples: https://elementor.com/blog/professional-services-website-examples/
- Pricing page guidance: https://www.broworks.net/blog/essential-website-page-types-for-business
