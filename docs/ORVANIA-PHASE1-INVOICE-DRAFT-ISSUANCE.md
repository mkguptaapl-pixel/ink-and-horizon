# ORVANIA Phase 1 — Invoice draft and issuance

This workflow covers eBook and audiobook publishing orders only.

## Operator workflow

1. An author accepts a quotation in the author workspace. The acceptance RPC creates an immutable order snapshot in `awaiting_payment`.
2. An authorised ORVANIA admin/editor creates one invoice draft for that order.
3. The invoice draft copies the order's INR subtotal and tax amounts exactly and snapshots the author name, email and book title from the original enquiry.
4. The draft remains private to admins/editors. It is not visible to the author and cannot be used to create a payment attempt.
5. After checking invoice number, recipient, amounts, tax treatment and due date, an authorised admin/editor explicitly issues the invoice.
6. Only issued/paid invoices become visible to the linked active author account.

## Guardrails

- One invoice per order; the database unique constraint and row lock prevent duplicate drafts.
- Invoice creation is rejected unless the order is awaiting payment and traces to an accepted quote.
- Amounts and currency are copied from the immutable order and checked by the database trigger.
- The invoice number is supplied by the operator and must be unique.
- The optional due date must be in the future.
- Issuance is a separate, audited application action; invoice snapshot fields become immutable after issuance.
- Ordinary authors cannot execute invoice administration RPCs.
- No email is sent, no PDF is generated, no payment attempt is created and no live payment provider is contacted by these RPCs.

## Important commercial/legal review

The workflow does not invent a GST rate, GSTIN, place of supply, HSN/SAC code, registered business address, statutory invoice wording or tax treatment. The draft snapshots the tax amount already approved in the accepted quote. Before issuing a real invoice, ORVANIA must configure and verify the legal seller details and tax fields applicable to its actual business and transaction, and obtain appropriate accounting/tax review. The current invoice data model is a workflow foundation, not a representation that a statutory tax invoice is legally complete.

## Validation

The CI migration suite applies this migration to disposable PostgreSQL 16 and tests:
- authorised editor draft creation and issuance;
- author denial of invoice administration;
- author invisibility of drafts and visibility after issuance;
- order/quote amount integrity and issued-invoice read isolation.

No hosted database migration, production invoice, email, PDF or payment is performed by CI.
