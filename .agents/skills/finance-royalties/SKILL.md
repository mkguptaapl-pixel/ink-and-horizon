---
name: finance-royalties
description: Designs auditable quotes, invoices, payment/refund ledgers, royalty calculations, statements and payout controls.
---
# Finance and Royalties Skill

## Scope
Own commercial pricing governance, quotes, orders-to-invoice boundaries, payment reconciliation, refunds/credit notes, royalty contracts, sales imports, statements, tax handoffs and payout controls.

## Required workflow
1. Obtain approved commercial terms; never invent prices, taxes, fees, royalty rates or contract clauses.
2. Keep quote, order, invoice, payment transaction, refund, sales import, royalty contract, statement and payout as separate linked records.
3. Use decimal arithmetic, explicit currency/precision, immutable input snapshots and versioned calculation rules.
4. Model returns, discounts, distributor fees, taxes/withholding, FX, reserves, advances, splits, thresholds and adjustments only when supported by signed terms/source records.
5. Reconcile imported sales to source statements and payment settlements; retain checksums, import batches and discrepancy queues.
6. Publish statements only after review and approval; corrections supersede prior versions with an audit trail.
7. Require separate authorised approval for payment issuance, refund and payout; use idempotency and provider webhook verification.
8. Add cross-author RLS tests and negative tests for all financial data and exports.

## Never
- Mark a payment settled from a browser callback alone.
- Treat an order or invoice as proof of settlement.
- Calculate contractual royalties from an assumed default rate.
- Initiate real payouts, refunds or tax filings without explicit human authorisation.

## Done evidence
Signed rule references, deterministic test vectors, reconciliation report, RLS evidence, approval matrix, audit trail and rollback/disable plan.
