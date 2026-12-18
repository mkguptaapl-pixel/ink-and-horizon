# ORVANIA Payments & Invoicing — Architecture and Release Contract

## Status and purpose

**Status: design specification only. No payment gateway, invoice issuer, tax engine, bank, payout rail or production database integration is active.**

This document defines the safe architecture and acceptance criteria for the future Payments & Invoicing workstream (GitHub issue #67). It complements, but does not replace, the browser-only finance prototype documented in `ORVANIA-AUTHOR-FINANCE-WORKSPACE.md` and the quote/agreement planning workflow in `ORVANIA-AUTHOR-PROJECT-CONTRACT-WORKFLOW.md`.

The design is provider-neutral and free-first. No paid provider, subscription, recurring cost, commercial fee, tax rate, royalty rate or supplier price is selected or assumed here.

## Product boundaries

The platform must keep these concepts separate:

1. Service catalogue entry — versioned description, scope, eligibility and availability.
2. Quote — versioned commercial proposal with line items, currency, tax treatment, assumptions, exclusions and validity.
3. Author acceptance — explicit acceptance of one immutable quote version; acceptance is not a payment.
4. Order — the confirmed customer instruction linked to the accepted quote snapshot.
5. Production job — operational delivery record linked to the order; it is not proof of payment.
6. Invoice or credit note — immutable financial document issued by the legally authorised contracting entity.
7. Payment intent — server-created request to a payment provider for a specific order/invoice amount and currency.
8. Payment transaction — provider-reported attempt and state, kept separate from the invoice.
9. Refund — separately authorised reversal referencing the original settled transaction.
10. Settlement and reconciliation — comparison between provider/bank evidence and the internal transaction ledger.
11. Royalty statement and payout — separate records governed by signed rights and royalty terms; not part of customer invoice settlement.

Never infer that a quote is accepted because a browser page was opened, an order is paid because an invoice exists, or a payment is settled because a client-side redirect reports success.

## Lifecycle and state transitions

### Quote
Draft → internal_review → approved_to_issue → issued → accepted / declined / expired / superseded.

Only approved pricing and tax treatment may move a quote to approved_to_issue. An accepted quote must retain the exact version, line items, currency, terms and author acceptance evidence used at acceptance.

### Order
Pending author acceptance → confirmed → in_progress → fulfilled / cancelled.

An order is created from the accepted quote snapshot. Scope or price changes require a versioned change request and renewed approval/acceptance where applicable.

### Invoice
Draft → reviewed → issued → partially_paid / paid / overdue / voided.

A credit note is a separate document referencing the issued invoice and reason. Issued invoice contents must not be edited in place; corrections create a replacement or credit-note trail according to approved accounting policy.

### Payment
Created → pending_provider → requires_action / processing → settled / failed / cancelled / expired.

Provider events may arrive late, more than once or out of order. State transitions must be validated against the provider adapter's verified event and the internal transition rules. A browser success page is never authoritative.

### Refund
Requested → finance_review → approved → submitted → pending / succeeded / failed.

A refund cannot exceed the refundable settled amount after previous refunds and adjustments. Refund submission requires a separate authorised approval. A provider API response is not the same as final bank settlement.

### Reconciliation
Imported → validated → matched / partially_matched / unmatched / exception → reviewed → closed.

All mismatches remain visible in an exception queue. Reconciliation must not silently rewrite original transactions or issued documents.

## Core data model

The implementation must inspect the live schema and existing migrations before proposing names or keys. The following are logical records, not instructions to blindly create tables.

- service_definition: service code, version, description, inclusion/exclusion, availability and approval status.
- quote: author/account, quote number, version, currency, expiry, totals, tax summary, terms snapshot, status and approver.
- quote_line: description, quantity, unit, unit amount, discount, tax category/reference, line total and assumptions.
- quote_acceptance: accepted quote version, actor, timestamp, evidence method and immutable content checksum.
- customer_order: accepted quote reference/version, order state, operational owner and timestamps.
- invoice: legal issuer reference, invoice number/series, issue date, supply details, currency, line/tax snapshots, totals, status and document checksum.
- credit_note: original invoice, reason, approved amount/lines, issue state and document checksum.
- payment_intent: order/invoice, provider, provider account/config reference, expected amount/currency, idempotency key, expiry and status.
- payment_transaction: provider transaction/event reference, amount/currency, verified status, timestamps and safe metadata.
- refund: original transaction, requested amount/reason, approver, provider reference and status.
- settlement_batch: provider settlement reference, settlement date, currency, gross, fees, adjustments and net amount.
- reconciliation_batch and reconciliation_item: source file/API batch, checksum, import metadata, matched transaction, discrepancy code and reviewer.
- finance_approval: action type, entity/version, requester, approver, decision, reason, timestamp and evidence reference.
- finance_audit_event: append-only actor/action/entity-version/outcome/reason metadata.

Store snapshots and references so later edits to a service or quote cannot alter a historical invoice, accepted quote or settlement result.

## Monetary and tax rules

- Never use binary floating-point arithmetic for money.
- Select and document one representation per boundary: integer minor units where provider APIs require them, or exact decimal/numeric storage with explicit scale. Convert only through tested, currency-aware functions.
- Every amount has an ISO currency code. Never add or compare amounts from different currencies without an explicitly approved FX source, rate timestamp, rate direction and rounding policy.
- Define currency precision and rounding per supported currency; do not assume every currency has two decimal places.
- Preserve source amount, converted amount, FX rate/source/time and rounding delta if conversion is later approved.
- Quote line totals, tax, discounts, deposits, refunds, fees and invoice totals must be reproducible from immutable input snapshots and a versioned calculation rule.
- Do not assume any GST, VAT, withholding, TDS, cess, surcharge, late fee or tax exemption rate. The legal/accounting reviewer must approve jurisdiction-specific rules, invoice fields, registration details, supply classification, place-of-supply treatment, rounding, numbering and record-retention requirements before implementation.
- A user-entered estimator is not a tax calculation or an official invoice.
- Tax treatment and compliance are release blockers until reviewed by a qualified professional for every enabled jurisdiction.

## Payment provider adapter

Provider choice remains open. Implement a narrow server-side adapter interface only after the owner selects a provider and approves its current fees, settlement terms, supported currencies, refund rules, privacy terms and sandbox availability.

The adapter contract should support:
- Create payment intent for a fixed order/invoice amount and currency.
- Retrieve payment status from the provider server-to-server.
- Verify signed webhook/event authenticity using the provider's documented scheme.
- Retrieve refund status and submit an approved refund.
- Retrieve settlement/payout reports for reconciliation.
- Normalize provider-specific errors and states without losing original event identifiers.

Provider credentials remain server-side in an approved secret store. Do not place secrets in HTML, browser JavaScript, repository files, issue comments, screenshots, analytics or logs. The browser may receive only a short-lived, purpose-limited client token where the approved provider flow requires one.

Never store PAN, CVV, PIN, full magnetic-stripe data, UPI PINs, OTPs or raw banking credentials. Prefer provider-hosted checkout or tokenised components, and document the resulting PCI responsibility boundary. No claim of PCI compliance or certification is made by this architecture.

## Webhook authenticity and idempotency

The webhook endpoint must:
1. Read the exact raw request bytes required by the provider's signature scheme.
2. Verify the signature using the server-side secret and documented algorithm before trusting the payload.
3. Validate timestamp/freshness and replay tolerance where supported.
4. Persist the provider event ID (and provider/account scope) under a unique constraint before processing side effects.
5. Treat duplicate delivery as an idempotent no-op after safe acknowledgement.
6. Reject invalid signatures and record only minimal security metadata; never log secrets or full payment credentials.
7. Validate provider, account, currency, amount, invoice/order linkage and expected state transition.
8. Queue asynchronous processing with bounded retries and a dead-letter/manual-review path.
9. Handle out-of-order events by retrieving authoritative provider state when needed.
10. Keep a traceable event-to-transaction-to-invoice relation.

Do not trust a client-supplied amount, currency, author ID, order ID, payment state, provider event ID or webhook URL as authority. The server derives payable values from the immutable accepted quote/order/invoice.

## Refunds, disputes and settlement

- Refund requests need a reason, source transaction, remaining refundable balance and an authorised approver distinct from the requester where feasible.
- Partial and multiple refunds must be supported only when provider and approved policy allow them.
- A failed, pending or disputed payment is not treated as settled revenue.
- Disputes/chargebacks create a separate case and ledger event; they must not be silently represented as refunds.
- Provider fees, settlement deductions, reversals, reserves and chargebacks remain separately identifiable.
- Reconcile each settlement currency independently. Never conceal a mismatch by adjusting an invoice or author balance.
- A payout to an author is a separate workflow with signed royalty terms, calculation version, approval and bank/provider reconciliation; customer payment success does not authorise royalty payout.

## Roles, privacy and authorization

Suggested permissions must be mapped to existing ORVANIA roles and validated against the actual Supabase schema:

- Author: read own quotes, accepted orders, issued invoices, payment status and approved credit-note/refund status; accept only their own eligible quote; request a refund where policy permits.
- Operations: manage delivery/order workflow, but cannot alter financial amounts or approve their own financial actions.
- Finance preparer: prepare quotes, invoice drafts, reconciliation batches and refund requests.
- Finance approver: approve controlled financial transitions; must not approve their own high-risk request.
- Admin: manage configuration and access under least privilege; admin status alone must not bypass audit, approval or provider verification.
- Auditor/read-only reviewer: inspect approved records and audit evidence without changing amounts or statuses.

All author-owned records must enforce tenant isolation at the database/API boundary. Never rely only on hidden UI controls. Test anonymous, author A, author B, editor, operations, finance preparer, finance approver and admin. Cross-author reads/writes and unauthorised financial transitions must fail.

Do not expose private invoices, bank/provider identifiers or author finance records in public catalogue responses. Avoid logging personal data beyond operational necessity. Define access, retention, correction and deletion policy with legal/accounting review.

## Reliability and operations

- Use unique idempotency keys for payment-intent creation, provider callbacks, refunds and settlement imports.
- Use transactional outbox/inbox patterns or an equivalent durable queue for external events and side effects.
- Apply bounded retries with backoff only to retryable errors; do not retry a non-idempotent side effect without an idempotency guarantee.
- Record a correlation ID across quote, order, invoice, intent, transaction, webhook, refund and settlement.
- Use explicit timeouts, rate limits, request-size limits, provider circuit breakers and safe error messages.
- Monitor event processing lag, signature failures, duplicate events, unmatched settlements, refund exceptions and reconciliation backlog. Alerts must not contain payment secrets or unnecessary personal data.
- Provide a kill switch that disables new payment intents and refunds while preserving read-only access to historical records.
- Backups and restore exercises must cover finance records, audit records, uploaded source statements and generated invoice documents.
- Document incident handling for suspected duplicate charge, misdirected refund, invalid webhook, provider outage, data exposure and reconciliation mismatch.

## API and user experience contract

- Quote acceptance is a distinct action with a clear version and terms summary.
- Payment UI displays the exact amount, currency, invoice/order reference and provider destination before handoff.
- Show pending/processing/failed/expired states honestly; never display “Paid” until a verified server-side provider result has been reconciled with the internal transaction.
- Allow safe retry only when the server establishes that a previous attempt did not settle or reuses a provider-supported idempotency key.
- Provide a clear support route and reference ID for failed or uncertain payments.
- Invoices and credit notes must be generated from server-approved snapshots, not browser form fields.
- Keep the author finance area disabled until all release gates are met.

## Test strategy and acceptance criteria

Use a provider sandbox and synthetic data only. No live payments or refunds.

Required test matrix:
- Quote versioning, expiry, acceptance, rejection and supersession.
- Server-side amount/currency derivation and tampered-client-request rejection.
- Currency precision, rounding, discounts, partial payments and decimal edge cases.
- Tax rule version selection and missing/unapproved rule blocking.
- Invoice numbering uniqueness, immutability, credit-note links and duplicate issue prevention.
- Payment-intent retries, timeouts, provider outage and uncertain outcomes.
- Valid/invalid webhook signatures, stale timestamps, replay, duplicate events and out-of-order delivery.
- Same event delivered concurrently; exactly one financial side effect.
- Wrong account, amount, currency, order or invoice linkage rejection.
- Partial/full refund, multiple refund limits, failed refund and approval separation.
- Settlement import duplicate checksum, matched, unmatched and partially matched rows.
- Dispute/chargeback records and manual-review route.
- RLS negative tests for every finance table and Storage object across author A and B.
- Audit log completeness, redaction and read-only auditor role.
- Kill switch, queue retry/dead-letter, backup/restore and rollback/disable rehearsal.
- Desktop/mobile accessibility and clear payment state messaging.

Release acceptance:
1. Contracting entity and jurisdiction are verified.
2. Legal/accounting review approves invoice, tax, privacy, retention, refund and consumer terms.
3. Owner approves provider choice, fees, spend, account and sandbox approach.
4. Provider sandbox and webhook signing tests pass.
5. Database migrations are reviewed, reversible and tested only in disposable projects.
6. RLS and negative authorization matrix passes.
7. Financial test vectors reconcile exactly and are reviewed by finance.
8. Audit, monitoring, alerting, backups and incident procedures are operational.
9. Independent security review and release-auditor sign-off are recorded.
10. Owner explicitly approves production activation after reviewing the evidence.

## Rollout stages

- Stage 0 — Current: architecture and controls only; no provider integration.
- Stage 1 — Offline simulator: synthetic quote/order/invoice/payment states; no network side effects.
- Stage 2 — Disposable database tests: schema, RLS, audit and deterministic financial fixtures.
- Stage 3 — Provider sandbox: signed webhook, intent, refund and settlement simulations behind disabled-by-default feature flags.
- Stage 4 — Controlled pilot: only after all legal, security, finance, operational and owner release gates.
- Stage 5 — General availability: monitored rollout with kill switch, daily reconciliation and incident ownership.

No stage automatically authorises the next. Production activation requires explicit approval.

## Known non-goals

This specification does not select a provider, set prices, define final tax rules, create invoice templates, implement a live checkout, connect a bank, issue invoices, charge authors, process refunds, calculate contractual royalties or initiate payouts. It is not legal, tax, accounting, payment-security or financial advice.

## Related repository work

- GitHub issue #67 — ORVANIA parallel delivery: payments and invoicing.
- `docs/ORVANIA-AUTHOR-FINANCE-WORKSPACE.md` — browser-only synthetic finance prototype.
- `docs/ORVANIA-AUTHOR-PROJECT-CONTRACT-WORKFLOW.md` — quote/agreement/project planning prototype.
- `docs/ORVANIA-SALES-ROYALTY-ANALYTICS.md` — synthetic sales and illustrative royalty analytics.
- `AGENTS.md` and mapped Supabase, application-security, QA and finance-royalties skills — mandatory implementation rules.
