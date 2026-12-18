# ORVANIA Author Finance Workspace — Prototype Contract

## Status and boundary
This document describes a browser-only, synthetic-data prototype. It is not connected to Supabase, accounting software, a bank, payment gateway, tax system or royalty distributor. The demo rows and ₹0.00 placeholders are not offers, invoices, balances, earnings or payment evidence. No payment, refund or payout action exists.

## Domain separation
Keep these records distinct; never infer one from another:
1. **Service definition** — versioned description, scope and eligibility; pricing requires approved commercial terms.
2. **Quote** — itemised proposed work, currency, tax treatment, expiry, assumptions and version. A quote is not an order or invoice.
3. **Customer order** — author-approved quote snapshot and fulfilment state.
4. **Production job** — operational work linked to an order; it does not establish payment.
5. **Invoice / credit note** — immutable issued financial document with jurisdiction-specific tax rules and corrections.
6. **Payment transaction** — provider reference, amount, currency, settlement and reconciliation status; never store card secrets.
7. **Refund** — separate linked transaction with reason, approval, provider reference and reconciliation.
8. **Royalty contract** — signed, versioned rules including rights, territory, format, rate/base, splits, reserves, thresholds, deductions and effective dates.
9. **Sales import** — source statement, file checksum, distributor, territory, format, units, returns, gross/net amounts, currency and import batch.
10. **Royalty statement** — immutable period snapshot, source rows, adjustments, calculation version and approval status.
11. **Payout batch / payout** — separately authorised disbursement, idempotency key, provider/bank reference and reconciliation.

## Required lifecycle examples
- Quote: draft → sent → accepted / declined / expired / superseded.
- Order: pending_author_approval → confirmed → in_progress → fulfilled; cancellation/refund is an explicit branch.
- Invoice: draft → issued → partially_paid / paid / overdue; credit note and refund are separate.
- Payment: initiated → pending → settled / failed; reversals are separate events.
- Royalty statement: importing → calculated → under_review → approved → published; corrected statements supersede, never silently overwrite.
- Payout: draft → approved → submitted → paid / failed / reversed.

## Security and integrity
- Tenant isolation: authors may read only their own orders, invoices, published statements and permitted payout status.
- Staff roles are least-privilege and actions are audited. Finance approval and payout approval should be separate permissions.
- Never trust client-supplied author IDs, prices, tax amounts, royalty rates, statement totals or payment status.
- Derive financial calculations server-side using decimal arithmetic, explicit currency precision, immutable input snapshots and versioned calculation rules.
- Verify payment provider webhooks, signatures, replay protection and idempotency. Reconcile provider settlements against internal ledger records.
- Do not expose service-role credentials, provider secrets, bank details or raw payment credentials in the browser.
- Logs should exclude manuscript text, credentials, full bank data and unnecessary personal data.
- Author-facing statements must disclose period, currency, calculation basis, adjustments, returns, withholding/tax handling and contract version.

## Release gates before real data
- Approve legal terms, signed royalty contract schema, jurisdictional tax/invoice requirements and finance controls.
- Design migrations only after inspecting existing schema and RLS policies; do not blindly apply to hosted production.
- Add negative cross-author RLS tests for every financial table and storage object.
- Add deterministic decimal calculation fixtures, rounding/FX/returns/splits/reserve tests and reconciliation tests.
- Add payment webhook signature, idempotency, duplicate delivery, refund and failure-path tests in disposable sandbox.
- Require finance review and explicit human approval for invoice issuance, royalty publication and payouts.
- Run privacy, retention, backup/restore, audit and incident-response checks.
- Keep the author-facing finance area disabled until the full release evidence is reviewed.

## Prototype features
- Four local tabs: orders, invoices, royalty statements and a user-entered simple percentage estimator.
- Synthetic example records, clearly labelled.
- No network requests, persistence, login dependency, invoice generation, payments, refund, sales import, royalty contract or payout.
