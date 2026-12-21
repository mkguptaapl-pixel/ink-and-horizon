# ORVANIA Phase 1 — Commercial Workflow Schema Review

## Scope

This draft adds the database foundation for the Phase 1 business flow:

**Author enquiry → written quotation → accepted quote/order → invoice → payment attempt → production status.**

The only accepted publishing formats are eBook, audiobook, or both. Paperback and video-book services are deliberately excluded from this Phase 1 schema.

## Files

- `supabase/migrations/20261221000100_phase1_commercial_workflow.sql` — additive schema draft.
- `supabase/tests/phase1_commercial_workflow_security.sql` — read-only privilege/RLS structure assertions and policy inventory.
- `supabase/rollback/20261221000100_phase1_commercial_workflow_rollback.sql` — manual rollback for a disposable test project.

## Dependencies and execution order

1. Start with the existing `supabase-schema.sql` in a disposable Supabase project. It must provide `authors`, `admin_users`, and `is_orvania_admin()`.
2. Review the migration and security assertions with the actual Supabase project version and role grants.
3. Apply the migration only to that disposable project.
4. Run the security assertion file and inspect every returned policy.
5. Add multi-user integration tests for two active authors, one suspended author, an editor, an admin and an anonymous visitor.
6. Test invalid status transitions, duplicate quote conversion, duplicate invoice creation, duplicate provider order IDs, duplicate webhook event IDs, mismatched payment amounts, cross-order invoice/payment references, and replayed webhook events.
7. Roll back only the disposable project if any gate fails.

**No migration has been applied to any hosted database.**

## Security model

- Public/anonymous users cannot read or write any commercial table directly.
- Enquiries are inserted only by a future server-side intake endpoint using the service-role key. No manuscript upload is accepted in this workflow.
- Authors can read their own quote, order, invoice and payment attempt only when their author mapping is active.
- Admin/editor access to commercial records is read-only through the existing `is_orvania_admin()` role helper.
- Only trusted server functions should create or mutate quotes, orders, invoices, payment attempts, and webhook event records.
- The webhook idempotency ledger is inaccessible to browser roles.
- Quote, order and issued-invoice snapshots have database triggers that prevent silent edits to commercial terms.
- Order creation is checked against an accepted quote; invoice amounts must match the order; payment attempts must match the invoice and same order.
- Database triggers enforce allowed quote, order, invoice and payment status transitions.
- Payment webhook records store a payload SHA-256 digest and verification timestamp, not raw webhook bodies or secrets.

## Important limitations / remaining work

This is a schema foundation, not a working checkout or production workflow.

Still required before a public commercial launch:

- Server-side enquiry endpoint with validation, origin allowlist, anti-abuse controls, consent and retention rules.
- Admin quotation creation/revision and an auditable accept/reject process.
- Atomic quote acceptance that creates exactly one order and one invoice from the accepted server-side snapshot.
- GST-compliant invoice numbering, tax treatment, legal invoice fields and credit-note workflow reviewed by an Indian tax professional.
- Server-side Razorpay test-order creation using only an approved database quote; no browser-supplied amount.
- Checkout signature verification and raw-body webhook verification, event idempotency and payment reconciliation.
- Author/admin status dashboard, notifications and production tracking.
- Disposable-project RLS integration tests and end-to-end tests.
- Privacy notice, data retention/deletion, support and refund/cancellation terms.

## Payment safety

The Razorpay adapter in PR #179 is sandbox-only. This schema does not activate a merchant account, live keys, live payments, refunds or webhook deployment. Gateway fees and tax on fees must be disclosed before live activation.

## Rollback

The rollback file deletes all tables introduced by this migration, including their records. It is for disposable test projects only. Never run it against a live project.
