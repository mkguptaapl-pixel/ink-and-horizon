# ORVANIA Phase 1 Commercial Launch — Delivery Plan

**Status:** In development. This plan is scoped to the first commercial release, not a statement that production checkout or publishing operations are live.

## Launch scope

ORVANIA launches with exactly two paid author-service lines:

1. **eBook publishing** — manuscript assessment, optional editing/proofreading, EPUB formatting and validation, cover preparation, metadata, author proof approval and agreed digital delivery.
2. **Audiobook publishing** — script/pronunciation review, narration planning, recording or approved voice production, chapter editing, mastering, sample approval and agreed audio delivery.

Paperback publishing, video books, print fulfilment, advanced subscriptions and automated royalty dashboards are Phase 2. Keep their existing source code safe, but do not let them delay Phase 1.

## Commercial customer journey

1. Author selects eBook publishing or audiobook publishing.
2. Author submits a project enquiry without attaching a confidential manuscript to an unverified public form.
3. ORVANIA reviews scope, rights, language, word count/runtime and required deliverables.
4. ORVANIA issues a written, versioned quotation with currency, taxes/assumptions, exclusions, timeline and validity.
5. Author explicitly accepts the quotation and terms.
6. ORVANIA creates the order and invoice from the approved quote snapshot.
7. Author pays online through the approved payment gateway's hosted checkout.
8. Server verifies the payment with the provider and signed webhook; only then can the order move to paid/production.
9. Admin tracks production, author proof/sample approval and delivery.
10. Final deliverables and closure evidence are recorded.

## Payment gateway requirement

**Online payment is required for the commercial launch.** A mailto-only enquiry site or a manual bank-transfer-only process is not the intended final launch experience.

Required payment controls:
- Server creates provider order/payment intent from the accepted quote/invoice; never accept an amount supplied by browser code as authoritative.
- Provider-hosted checkout or tokenised fields; ORVANIA must not collect or store card PAN, CVV, UPI PIN, OTP or banking credentials.
- Verify payment signatures server-side and configure signed server-to-server webhooks.
- Idempotency for order creation, webhook event processing and refunds.
- Confirm exact amount, currency, provider account and invoice/order linkage before marking an order paid.
- Keep payment pending/failed/expired states honest; browser redirect is not proof of payment.
- Refunds require an authorised workflow and must be reconciled against the original transaction.
- Record provider fees, settlements and unmatched reconciliation exceptions separately.
- Keep live mode disabled until the owner approves the provider, fees, merchant account, legal/tax terms and release evidence.

## Sandbox implementation — Razorpay (test-mode adapter only)

Razorpay is a practical candidate for an India-first launch because its published standard pricing currently states:
- ₹0 setup fee and ₹0 annual maintenance charge.
- Standard domestic Payment Gateway platform fee of 2% + applicable GST per successful transaction.
- The official pricing page also advertises a conditional introductory offer for eligible new merchants; eligibility, excluded methods, KYC charges and duration/volume limits must be checked on the merchant account and must not be assumed.

Official references (re-check before account approval):
- Pricing: https://razorpay.com/pricing/
- Standard Checkout integration: https://razorpay.com/docs/payments/payment-gateway/quick-integration/integration-steps/
- Webhooks: https://razorpay.com/docs/webhooks

Razorpay is the selected sandbox implementation target for the next engineering step, based on the owner's instruction to proceed. This does not approve its live merchant terms, current fees, settlement cycle, or production use. No provider account has been connected. Live mode remains disabled and must require separate explicit approval. International collection pricing and availability must be reviewed separately.

## Release gates

### Business and legal
- Confirm legal contracting entity, business address, tax registration position and bank account.
- Approve eBook and audiobook packages, quote templates, pricing and delivery timelines.
- Review author agreement, rights/licensing, cancellation/refund policy, privacy notice, terms and manuscript retention/deletion policy with a qualified professional.
- Confirm that ORVANIA has documented rights for every catalogue item it offers.

### Product and security
- Working public pages and author enquiry journey for both services.
- Authenticated admin view for enquiries, quotes, orders and production status.
- Secure manuscript intake only after Storage access, author isolation, retention and malware scanning are verified.
- Provider sandbox order creation, signature verification, webhook replay/idempotency and payment-status tests.
- RLS negative tests for cross-author access and finance records.
- Mobile/desktop, keyboard accessibility and production build tests.
- Backup, recovery, audit and incident procedures.

### Owner approval
The owner must explicitly approve:
- Payment provider and its current fees/settlement terms.
- Merchant onboarding/KYC and use of the provider account.
- Any production secrets, live webhook configuration and first live charge.
- Merge and production deployment.

## Current implementation status

- The Next.js public site is being refocused on eBook and audiobook publishing.
- Checkout page copy explains the intended secure payment journey and clearly states that preview mode does not collect money.
- Existing payment/invoicing architecture PR #89 and issue #67 define provider-neutral controls; this launch branch must reuse those controls rather than create a weaker parallel payment flow.
- A server-only Razorpay test-mode adapter now creates INR orders from a server-approved quote snapshot, checks the provider response against the exact amount/currency, and verifies Checkout and raw-body webhook HMAC signatures. Automated unit tests are included.\n- No customer checkout route, quote/order database workflow, webhook receiver, merchant account connection, live payment gateway, merchant credentials, live charges, refunds, production migrations or deployment are active.

## Phase 2 — explicitly deferred

Paperback/print, video books, advanced reader subscriptions, DRM/offline playback, marketplace automation and automated royalty dashboards remain deferred until the eBook/audiobook service is operating and demand supports expansion.
