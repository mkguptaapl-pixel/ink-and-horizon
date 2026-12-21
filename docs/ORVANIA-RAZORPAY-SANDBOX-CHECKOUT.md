# ORVANIA Phase 1 — Razorpay sandbox checkout

This integration is intentionally TEST-mode only. It does not enable live merchant payments.

## Checkout flow

1. An author signs in and opens an issued invoice in the author workspace.
2. The browser asks the same-origin Next.js endpoint `POST /api/payments/razorpay` for a checkout order using only the invoice UUID.
3. The server verifies the author session and invoice visibility, reads the invoice amount from Supabase, and creates a Razorpay order using server-only test credentials.
4. The authenticated author RPC `author_prepare_razorpay_payment` locks the order/invoice, checks ownership and payable status, snapshots the exact INR paise amount, and reuses an existing active attempt on retries.
5. Razorpay Checkout returns its payment ID, order ID and signature. The same-origin verification endpoint validates the signature against the server-stored provider order ID and records only the authorised state.
6. A Razorpay webhook is accepted only after HMAC verification over the exact raw request bytes. The Edge Function calls the service-role-only database RPC.
7. The database checks event idempotency, provider order ID, amount and currency before marking the payment attempt captured, invoice paid and order paid. Repeated webhook event IDs are ignored.

## Webhook events

- `payment.captured`: authoritative settlement event. It marks the payment attempt captured and the linked invoice/order paid.
- `payment.failed`: marks an active attempt failed. The author can retry checkout; only one active attempt per invoice is allowed.
- Other signed events are acknowledged but ignored by this initial workflow.

The webhook ledger stores only the provider event ID, SHA-256 payload digest, signature-verification timestamp and processing state. Raw webhook bodies, card data, credentials and payment secrets are not stored.

## Required server secrets (never commit real values)

Next.js server environment:
- `RAZORPAY_MODE=test`
- `RAZORPAY_KEY_ID=rzp_test_...`
- `RAZORPAY_KEY_SECRET=...`
- `RAZORPAY_WEBHOOK_SECRET=...`

Supabase Edge Function secrets:
- `RAZORPAY_MODE=test`
- `RAZORPAY_WEBHOOK_SECRET=...`
- `SUPABASE_URL=...`
- `SUPABASE_SERVICE_ROLE_KEY=...`

Use the same webhook secret for the sandbox endpoint and server verification. Keep the service-role key and Razorpay secret out of browser variables and source control. Do not configure live keys in this phase.

## Confidentiality boundary for manuscripts and finished books

Payment processing is separate from book-file handling. No manuscript, PDF, EPUB, book text or audio master is sent to Razorpay or included in payment metadata, logs, webhook payloads or support messages. Payment records contain only the minimum invoice/order identifiers and payment details needed for reconciliation. Book files remain in private ORVANIA-controlled storage and reader access is through the ORVANIA website only; no reader-facing PDF download or public storage link is allowed.

## Limits and launch gates

- No real payment is collected by CI; tests use synthetic PostgreSQL fixtures and mocked provider HTTP responses.
- The webhook Edge Function is not deployed and no secrets are configured by this code change.
- Razorpay test account, webhook URL registration and provider-side sandbox test transactions still require operator setup.
- Checkout UI and final receipt/PDF are separate work items; this branch builds the secure server/payment settlement foundation.
- Before live activation, perform Razorpay merchant onboarding, confirm business/legal/tax details, review refunds/disputes and reconciliation, configure production secrets separately, and obtain explicit approval to leave test mode.
