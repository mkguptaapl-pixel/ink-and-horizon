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


## 7. Additional cross-industry review — 18 December 2026

Additional public references checked for this iteration:

- **BookBaby** (https://www.bookbaby.com/): its public journey explains the publishing plan, production, distribution and direct-to-reader sales in a sequence. It also presents a specialist-assisted quote route. ORVANIA applies the lesson through a short homepage package overview that links to full package scope, while avoiding claims about sales channels that are not yet contracted.
- **IngramSpark** (https://www.ingramspark.com/how-it-works): its onboarding explains the inputs an author needs and separates publishing, distribution and learning resources. ORVANIA should similarly explain what manuscript files and decisions are needed before quoting.
- **Cambridge University Press Author Hub** (https://www.cambridge.org/authorhub/about-us): its author portal describes practical account value—sales information, royalty statements, resources and editorial contact. ORVANIA's planned author workspace should have real project and document value after secure authentication is implemented, not just a login form.
- **SaaS conversion guidance** (https://saasassistant.co/blog/saas-homepage-design/): recommends a clear navigation path, visible pricing, trust evidence, FAQs and signup access. ORVANIA applies the navigation and next-step clarity, but must not manufacture customer logos, reviews or usage metrics.
- **Professional-services website structure** (https://templates.webflow.com/html/webra-website-template): demonstrates a familiar sequence of service categories, process, case studies, pricing, testimonials, FAQs and contact. ORVANIA should add case studies and testimonials only when genuine, permissioned evidence exists.

### Applied changes in this iteration

1. Moved author **Log in** and **Sign up** links into visible header actions instead of leaving them as ordinary navigation links.
2. Added a homepage overview of the three existing service pathways: Book Ready, Author Complete and Author Signature. Each links to the detailed packages page.
3. Made the differentiation section's eyebrow explicit: **Why Choose ORVANIA**.
4. Kept all package pricing as custom quotation until actual service costing, vendor charges, taxes and margin are validated.
5. Kept author account controls clearly marked as inactive preview. No live sign-up is advertised until email verification, password recovery, RLS, ownership controls, abuse protection, privacy and end-to-end tests are completed.

### Research sources

- BookBaby public publishing journey: https://www.bookbaby.com/
- IngramSpark how it works: https://www.ingramspark.com/how-it-works
- Cambridge Author Hub: https://www.cambridge.org/authorhub/about-us
- SaaS homepage patterns: https://saasassistant.co/blog/saas-homepage-design/
- Professional-services template patterns: https://templates.webflow.com/html/webra-website-template
