# ORVANIA Sales & Royalty Analytics Studio

## Current prototype

The `sales-royalty-analytics-studio.html` page is a browser-only author reporting concept linked from the author dashboard.

Current capabilities:
- Manual statement-row entry: channel/source label, statement period, territory, format, currency, units, returns, net receipts, entered royalty rate and a short reference note.
- Validation prevents negative counts/receipts, fractional unit counts, returns greater than units sold and royalty rates outside 0–100%.
- Calculates net units as units sold minus returns.
- Calculates an illustrative royalty amount as net receipts multiplied by the user-entered rate.
- Statement review states: pending review or reconciled.
- Currency filter and status filter for the table.
- Summary and period bars grouped by currency; no cross-currency grand total or implicit FX conversion.
- Local JSON analytics report export.
- Synthetic sample statements only; no provider imports or persistence.

The exported report contains only local statement entries, summary metrics and a prototype disclaimer. The UI labels the results as estimates; the tool does not verify contracts, provider statements, returns, withholding, taxes, exchange rates, invoices, liabilities or actual payouts.

## Financial calculation boundary

For a user-entered statement row:
- `net units = reported units sold − reported returns/reversals`
- `illustrative royalty = net receipts × user-entered royalty rate ÷ 100`

This arithmetic is not a royalty contract engine. Real contracts may calculate on list price, net receipts, publisher receipts, wholesale price, territory-specific rates, formats, thresholds, advances, escalators, bundles, returns, discounts, reserves or other provisions. A production implementation must encode the executed agreement version and every relevant rule explicitly, with an independently reviewed calculation engine.

Do not add INR, USD, GBP or EUR amounts together. Each amount must remain in its statement currency unless an approved FX policy specifies the source, rate, timestamp, conversion date, fees and rounding rules. The same currency separation applies to sales, refunds, royalty liabilities and payouts.

## Proposed production data model

- `sales_import_job`: tenant/author, provider, statement period, import source, source checksum, parser version, mapping version, status and audit metadata.
- `sales_statement`: provider statement ID, territory, edition/ISBN, format, currency, period start/end, original file, checksum and verification state.
- `sales_line`: statement, SKU/ISBN, gross units, returns, net units, list price, gross receipts, discounts, fees, taxes, net receipts, currency and source row.
- `sales_adjustment`: correction, reversal, reserve, return, chargeback, tax or fee adjustment linked to original statement rows.
- `royalty_contract`: executed agreement reference, version, effective date, currency, territories, formats, rates and calculation basis.
- `royalty_rule`: rate table, tier, threshold, territory/format scope, basis, rounding rule, tax treatment and effective dates.
- `royalty_calculation_job`: deterministic engine version, contract version, source statement snapshot, calculation version, idempotency key and run status.
- `royalty_line`: author, edition, territory, period, units, basis, rate, amount, currency and source lineage.
- `royalty_statement`: immutable period statement, opening/closing balances, adjustments, advance recoupment, reserve, tax withholding and approval status.
- `payout_batch`: approved statement lines, payment provider/bank reference, currency, dates and reconciliation status.
- `finance_audit_event`: actor, role, action, before/after versions, timestamp and source references.

## Production workflow

1. **Source intake:** accept only authorised distributor statements or scoped provider exports; preserve original file, checksum, source and statement period.
2. **Parsing:** parse in an isolated worker; validate schema, encoding, file size, currency, dates, duplicate rows and expected columns.
3. **Mapping:** map provider SKU/ISBN/format/territory to immutable edition records; unmapped rows go to a review queue.
4. **Reconciliation:** detect missing periods, duplicates, returns/reversals, FX mismatches, inconsistent totals and statement-level fees.
5. **Contract selection:** choose the executed royalty contract version that was effective for each sale and its exact territory/format.
6. **Calculation:** execute deterministic, versioned rules; record input/output lineage and rounding at line level.
7. **Review:** author/finance reviewer inspects exceptions, adjustments, tax and advances; approvals are role-authorised and audited.
8. **Statement:** issue immutable statement snapshot with period, currency, basis, calculations, adjustments and disclosures.
9. **Payout:** release funds only after finance approval and verified bank/payment details through a restricted workflow.
10. **Reconciliation:** match payout provider/bank response, failures, reversals, withholding and outstanding balances.

## Integrity, security and privacy

- RLS and strict role isolation for authors, finance operators, editors and administrators.
- An author can only read their own statement/contract data and their own edition sales allocation.
- Source statement rows are immutable once ingested; corrections are separate, auditable adjustment entries.
- Use idempotency to prevent duplicate imports and payout runs.
- No client-side amount, royalty rate, tax, currency, payment state or bank detail is authoritative.
- Finance and bank details must be separately protected with least privilege, encryption, masking and access audit.
- No raw bank account numbers or tax identifiers in ordinary report exports.
- Include currency code, decimal precision, rounding rule, FX source/date (where used), tax basis and calculation engine version.
- Maintain audit events for import, mapping, adjustment, contract change, recalculation, statement issuance and payout release.
- Use signed provider webhooks and independent reconciliation for payment statuses; never trust browser redirects.
- Retain original source statements and calculation snapshots according to approved financial retention policy.

## Release gates

1. Confirm author/distributor contracts and rights allocations.
2. Verify actual provider statement schemas, territories, currencies and fee fields.
3. Implement authenticated imports, private storage, parser sandbox and malware checks.
4. Build immutable edition/SKU mapping and source-line reconciliation.
5. Obtain finance/legal approval of royalty contract rules, taxes and rounding.
6. Validate calculations with golden test cases signed off by finance.
7. Implement RLS, cross-author negative tests, audit and role separation.
8. Implement statements and corrections before payouts.
9. Add verified bank/payment onboarding, dual approval and payout reconciliation.
10. Complete security, privacy, accounting and operational sign-off.

## Current release boundary

This prototype does not connect to distributors, retailers, banks, payment providers, accounting platforms or actual royalty contracts. It does not import real sales, issue tax invoices, establish amounts owed, submit statements or pay royalties. No production database, customer financial data, credentials or live deployment has been changed.
