# ORVANIA PUBLISHING

**Where Every Story Begins.**

An India-first, global-ready digital publishing business. The initial service launch is focused on eBook and audiobook publishing.

## Business model

- **Paid self-publishing services:** author-funded services with a written scope, deliverables, quotation, timeline and terms.
- **Selective traditional publishing:** only under a signed agreement that defines rights, responsibilities, royalties and territories.
- **Digital catalogue:** ORVANIA titles and third-party titles only where distribution and publishing rights are documented.
- **Phase 1 formats:** eBooks and audiobooks.
- **Deferred:** paperback/print fulfilment, video books, advanced subscriptions and automated royalty dashboards.
- **Markets:** India first, with international expansion subject to payment, tax, rights and distribution readiness.

## Phase 1 commercial journey

1. Author chooses eBook publishing, audiobook publishing or both.
2. Author submits a project enquiry. The public enquiry form must not accept manuscript attachments.
3. ORVANIA reviews project scope, rights, language, length/runtime, deliverables and timeline.
4. ORVANIA prepares a written quotation with price, currency, tax treatment, assumptions, exclusions, validity and terms.
5. Author reviews and explicitly accepts the quotation.
6. ORVANIA creates an order and invoice from the accepted quote snapshot.
7. Author pays through an approved hosted checkout.
8. Server-side signature verification and signed webhook reconciliation confirm settlement. A browser redirect alone must never mark an order paid.
9. ORVANIA records production status, author proof/sample approvals and final delivery evidence.

## Payment and commercial controls

- The current implementation work uses Razorpay **sandbox/test mode only**. This is an engineering integration, not approval to activate a merchant account or collect live payments.
- The server derives amount and currency from the issued invoice; browser-supplied amounts are never authoritative.
- Payment status is settled only from a verified provider webhook after event idempotency, provider order, amount and currency checks.
- No live credentials, real payment collection, hosted migration or production deployment is authorised by the current development work.
- Before live activation, the owner must approve the provider and current fees, merchant onboarding/KYC, settlement arrangements, refunds/disputes, legal/tax terms, production secrets and the first live charge.
- Provider fees and any applicable GST must be verified against the provider's current merchant terms; do not rely on historical or promotional pricing assumptions.

## Product and implementation status

The Next.js application is being developed through a series of draft, unmerged pull requests. The current code work includes:
- public eBook/audiobook service and author enquiry journeys;
- private admin enquiry and quotation workflows;
- author quote acceptance and order creation;
- admin invoice draft/issuance and author invoice visibility;
- a Razorpay sandbox checkout adapter, author checkout verification and signed webhook settlement;
- isolated PostgreSQL/RLS workflow tests and website checks.

These changes are not a production launch. The relevant pull requests remain draft/unmerged, and the hosted Supabase migrations/functions, payment merchant configuration and production deployment have not been activated. The current website and reader previews must not be represented as a fully operational commercial publishing service.

## Manuscript confidentiality — mandatory

- Original manuscripts and finished book files must remain under ORVANIA's direct operational control.
- Never send manuscripts, PDFs, EPUBs, extracted text or audio masters to external AI, proofreading, OCR, translation, conversion, analytics, file-sharing, email or support-ticket services.
- Do not add manuscript attachments to the public enquiry form.
- No manuscript upload, private cloud storage or production eBook entitlement system is enabled until the security design and release gates are completed.
- Readers must access entitled editions only through the authenticated ORVANIA website. Do not provide reader-facing PDF/EPUB downloads, public storage URLs or permanent share links.
- Browser-only controls cannot prevent screenshots, photography, screen recording or every form of copying. Never claim perfect DRM.
- Staff access must be role-limited and audited. Retention, deletion, backup encryption and incident response must be defined before real manuscripts are accepted.

See **docs/ORVANIA-MANUSCRIPT-CONFIDENTIALITY-AND-WEB-READER.md** for the detailed architecture requirements and release gates.

## Launch prerequisites

### Business, legal and operations
1. Confirm the contracting legal entity, business address, bank account and tax-registration position.
2. Approve service packages, pricing, delivery timelines, quote templates and production acceptance criteria.
3. Review author agreements, copyright/licensing, rights warranties, royalty terms (where applicable), cancellation/refund policy, privacy notice, terms and retention/deletion policy with qualified professionals.
4. Establish author support, complaint handling, payment reconciliation, refund and dispute processes.
5. Confirm documented rights for every title offered in the catalogue.

### Product and security
1. Complete and review the draft enquiry-to-quote-to-order-to-invoice workflow.
2. Finish sandbox payment testing and payment reconciliation; do not enable live mode before owner approval.
3. Complete role/ownership negative tests, security review, accessibility checks, mobile/desktop tests, backups and recovery procedures.
4. Design and implement private manuscript storage and protected reader delivery only after the confidentiality threat model and release gates are approved.
5. Verify that no manuscript content leaks into logs, analytics, payment metadata, external services or public URLs.

## Phase 2 — deferred

Paperback and print fulfilment, video books, offline reader access, advanced DRM/licence services, subscriptions, marketplace automation and automated royalty dashboards remain deferred until the eBook/audiobook service is operational and demand supports expansion.

## Deployment and owner approval

No production deployment, hosted database migration, live payment activation, real manuscript intake or PR merge is authorised merely by this plan. Each requires explicit owner approval after the relevant technical and business release evidence is reviewed.
