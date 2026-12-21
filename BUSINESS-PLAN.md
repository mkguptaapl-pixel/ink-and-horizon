# ORVANIA PUBLISHING

**Where Every Story Begins.**

An India-first, global-ready publishing business launching with eBook and audiobook publishing.

## Business model
- Traditional publishing: selective manuscript review; rights, royalty and responsibilities defined in a signed agreement.
- Paid self-publishing: author-funded services with written scope, deliverables, timeline and quotation.
- Bookstore: own titles and third-party titles, subject to distribution and author/publisher agreements.
- Initial digital formats: eBooks and audiobooks. Paperback and video books are deferred to Phase 2.
- Markets: India and international.

## Phase 1 commercial launch scope\n- Homepage and navigation focused on eBook and audiobook publishing only.\n- Dedicated service details, author enquiry, written quotation, author acceptance, order tracking and production hand-off.\n- A secure online payment gateway is a launch requirement: authors must be able to pay approved quotes/invoices online.\n- Checkout must use a provider-hosted or tokenised flow, server-side amount/currency derivation, signed webhooks, idempotency and payment reconciliation.\n- Never mark an order paid from a browser redirect alone.\n- Production payment activation requires owner approval of the provider, current fees, merchant KYC, legal/tax review, sandbox verification and live webhook configuration.\n- No live credentials or payment collection until all release gates pass.\n\n## Current website
- `index.html`: bilingual homepage, catalogue showcase, format overview and author enquiry form.
- `publishing-services.html`: publishing routes, author journey, FAQ and format/market overview.

## Launch status
This is currently a front-end website, not a live ecommerce or publishing-management system. The enquiry form opens a prefilled email draft and does not upload/store manuscripts. Configure the publisher contact email before launch.

## Recommended build phases
1. Confirm contact email, legal business details, book catalogue, author policies and service scope.
2. Add store catalogue, cart, checkout, order emails, tax/shipping and refund policy.
3. Add secure author registration, manuscript upload, submission tracking and contract records.
4. Add admin tools for book approval, inventory, orders, sales reports and author statements.
5. Add protected ebook delivery, audiobook streaming and video playback.
6. Add contract-based royalty calculations and auditable statements.
7. Complete privacy, terms, copyright permissions, payment-provider approval, security testing, backups and accessibility.

## Business safeguards
- Do not promise acceptance, sales, bestseller status or guaranteed author income.
- Do not publish third-party works without documented publishing/distribution rights.
- Signed agreements should define copyright ownership/licences, royalty basis, deductions, reporting, payment threshold, territory, formats and termination.
- Obtain professional legal/tax review for India and target international territories before accepting payments or manuscripts.

## Deployment
Enable GitHub Pages for this repository and select the `main` branch and root folder. Add a custom domain later if desired.
