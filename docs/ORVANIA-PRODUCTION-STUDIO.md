# ORVANIA Publishing Production Studio

## Status and boundary
This is a browser-only planning prototype. It does not connect to Supabase, store author inputs, upload manuscripts, create print-ready PDF/EPUB files, calculate a spine width, issue ISBNs, create an order/invoice, charge a payment, send files to a supplier or authorise a production release.

Inputs are held in the current page only. The JSON export is a local planning snapshot. It is not an approved production specification, purchase order, invoice, tax document or supplier commitment.

## Current prototype capabilities
- Edition specification fields: title, edition, format, trim dimensions, final page count, paper, GSM, interior ink, binding, quantity and ISBN responsibility.
- Supplier estimate based only on explicit supplier-entered values: unit cost, setup, shipping, tax rate, quantity and quote validity dates.
- Deterministic estimate: subtotal = unit cost × quantity + setup + shipping; tax = subtotal × quoted tax rate; total = subtotal + tax.
- Eight human approval checklist items covering manuscript/page count, rights, ISBN responsibility, supplier cover template, proof, supplier quote, commercial terms and explicit release.
- Local JSON export.

## Commercial and calculation controls
- No print costs, tax rates, supplier names, discounts, shipping assumptions, royalty rates or ISBN services are pre-filled as facts.
- Currency is explicit. All values are supplied by the user from a written quote.
- The prototype calculator uses JavaScript number arithmetic and is illustrative only. A production finance ledger must use decimal-safe arithmetic, currency-specific precision and immutable source snapshots.
- Tax calculation is only a simple estimate of the entered rate applied to the entered subtotal. It does not determine taxability, place of supply, withholding, duties, GST treatment or statutory compliance.
- Supplier, quote reference, date and validity should be backed by the original quote attachment and checksum in a future authorised system.
- Never derive the final spine width from generic page count alone. It must use the chosen printer's current template, paper caliper, binding and finishing specifications.

## Required production architecture before activation
1. book and edition own bibliographic and versioned format metadata.
2. production_specification owns versioned physical/digital manufacturing attributes and author/editor approvals.
3. supplier_quote records supplier, quote reference, issue/expiry, line items, currency, tax/discount/shipping assumptions, attachment evidence and accepted version.
4. customer_order records the authorised commercial scope separately from quote.
5. production_job records supplier instruction, job state, quantity, proof versions, approvals, print batch and fulfilment evidence.
6. invoice, payment_transaction and refund remain separate finance records; an invoice is not proof of payment.
7. audit_event records who changed each important field, when, from which version and with what approval evidence.

## Recommended lifecycle
draft_specification → specification_review → quote_requested → quote_received → quote_accepted → proof_preparation → proof_review → proof_approved → production_authorised → in_production → quality_checked → fulfilled.

Transitions must be permission-checked and audited. A checklist alone cannot trigger a transition. The production_authorised transition requires a separate authorised actor, verified rights, accepted quote, proof approval and all required commercial approvals. Rejection, cancellation, reprint, supplier delay, damaged stock and partial fulfilment need explicit exception states.

## Security and privacy
- Author records must be tenant-scoped with RLS and negative cross-author tests.
- Supplier quotation files and proof assets must be private and access-controlled.
- Never expose service-role credentials or provider secrets in browser code.
- Do not put manuscript text, private supplier documents or personal data in logs.
- Production file generation and malware scanning must run in isolated server-side workers with resource and file-size limits.
- Retain source versions, checksums, approvals and audit events according to an approved retention policy.

## Accessibility and quality
The prototype uses labelled inputs, semantic sections, keyboard-operable tabs, live status announcements, validation feedback and responsive layouts. Playwright covers boundary disclosures, specification validation, quote calculation, invalid tax input, checklist messaging, JSON export and dashboard navigation.

## Release gates
Before backend or production activation:
- Approve commercial terms, rights responsibilities, ISBN policy, tax treatment and supplier contract templates.
- Implement schema, RLS, storage policies, audit history and role separation in a disposable environment.
- Validate calculations against finance-approved decimal test vectors and actual supplier quote examples.
- Test tenant isolation, tampered client inputs, expired quotes, proof revisions, cancellation, partial fulfilment, reprints and refund/payment separation.
- Complete privacy, backup, monitoring, incident response and retention reviews.
- Obtain explicit owner approval before applying production migrations, sending a supplier order, accepting payments or releasing files for printing.
