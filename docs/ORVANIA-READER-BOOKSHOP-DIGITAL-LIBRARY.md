# ORVANIA Reader Bookshop & Digital Library

## Current prototype

The `reader-bookshop-library.html` page is a browser-only storefront and reader-library concept linked from the public website navigation.

Current capabilities:
- Searchable demo catalogue with genre filters and title/author sorting.
- Book cards with author, genre, illustrative cover, format options, description and clearly disclosed demo status.
- Listing detail panel and wishlist toggle.
- Local-only basket preview with item count, illustrative totals and remove/clear controls.
- A checkout preview message that explicitly creates no order, payment or stock reservation.
- Reader library concept with sample records and original demonstration reading passages.
- Responsive layout for desktop and mobile.

The seeded catalogue includes ORVANIA/author project examples for design demonstration. It is not a live book catalogue. Edition formats, status, prices, availability, stock, shipping, publication dates and purchase eligibility require separate confirmation before real listings. The in-development title is deliberately marked unavailable for purchase. Basket and wishlist state exist only in page memory and disappear when the page is closed. No customer account or private library is connected.

## Proposed live commerce scope

1. **Catalogue management**
   - Separate work, book, edition, format, language, ISBN/EAN, cover asset, description, categories, keywords, age/audience guidance, publication status and territory.
   - Distinguish publication status from commerce availability. A draft or pre-release book must not be purchasable.
   - Keep source of truth for public descriptions and listing versions.

2. **Edition and price management**
   - Separate ebook, paperback, hardcover, audiobook and other licensed formats.
   - Maintain price by currency, territory, tax treatment, effective dates and channel.
   - Snapshot the exact price, tax, currency, edition, discount and shipping terms into an order at purchase time.
   - No implied currency conversion; record FX source, timestamp and fee only when a documented conversion is needed.

3. **Customer identity and privacy**
   - Reader accounts with verified email, recovery, consent and data export/deletion controls.
   - Separate reader identity from author workspace accounts and internal staff roles.
   - Enforce per-customer library entitlements and tenant/role rules server-side.
   - Avoid storing payment-card data. Use an approved hosted/tokenized payment provider and store only provider transaction references and reconciliation metadata.

4. **Basket and checkout**
   - Recalculate price, tax, discount, shipping, inventory and eligibility server-side at checkout.
   - Create idempotent pending order; use provider-hosted checkout; verify signed webhooks; do not trust browser success redirects.
   - Support payment failure, cancellation, duplicate webhook, refund, partial refund, chargeback and abandoned cart.
   - Do not grant digital access until verified payment and fulfilment policy pass.
   - Separate physical fulfilment/shipping from digital entitlement delivery.

5. **Digital library**
   - Create entitlements only after confirmed paid/comped order or a separately authorised grant.
   - Private storage or secure delivery with short-lived signed URLs, access logging, rate limits and permitted download/reading scope.
   - Version digital editions; bind entitlement to edition revision, not a mutable catalogue row.
   - Define DRM/accessibility trade-offs; never promise DRM or device compatibility until tested.
   - Revoke access appropriately on refunds, chargebacks, fraud or rights withdrawal, with a clear customer-support process.

6. **Physical book inventory and fulfilment**
   - Separate on-hand, reserved, damaged, returned and available stock; use atomic stock reservation to prevent overselling.
   - Track warehouse/location, batch/print run where useful, packing, courier, tracking, delivery and returns.
   - Support print-on-demand as a distinct supplier fulfilment route with supplier job IDs and status reconciliation.
   - A customer order does not automatically mean a printer order; production release requires independent approval.

7. **Customer support and finance**
   - Receipts/invoices must use the correct legal entity and tax registrations and be issued only by an approved service.
   - Refund/credit note, payment reconciliation, chargebacks and sales tax/GST rules need country-specific review.
   - Keep customer support notes minimal and role-restricted; audit refunds and manual library grants.

## Suggested entities

- `book_work`: canonical work, author, editorial status and source identity.
- `book_edition`: format, language, edition/revision, ISBN/EAN, publication status and rights linkage.
- `catalogue_listing`: territory, channel, listing copy, categories, imagery and live status.
- `edition_price`: currency, territory, tax treatment, valid dates and approval.
- `inventory_balance`: location, on-hand, reserved, damaged and available quantity.
- `reader_account`: identity, consent and account state.
- `basket` / `basket_item`: reader, edition, quantity and presentation-only price snapshot.
- `customer_order` / `order_line`: immutable price/tax/discount/edition snapshot and fulfilment route.
- `payment_transaction`: provider, external transaction ID, state, amount, currency and verified webhook evidence.
- `refund`: original transaction, amount, reason, status and credit note.
- `digital_entitlement`: reader, edition revision, grant source, start/end, scope and revocation state.
- `library_access_event`: reader, entitlement, action, timestamp and risk metadata.
- `shipment` / `fulfilment_job`: physical stock, supplier, packing, courier and delivery events.
- `sales_reconciliation`: provider statement, order mapping, fees, returns, tax, currency and reconciliation state.
- `commerce_audit_event`: actor, entity/version, action, approval, timestamp and result.

## Security, integrity and compliance

- Use RLS and server-side role checks for reader accounts, orders, entitlements, addresses, invoices and digital assets; include cross-account negative tests.
- The client must never set final price, discount, tax, stock, paid status, entitlement or refund status.
- Use idempotency and signed webhook validation for all payment and fulfilment events.
- Do not store card PAN/CVV or request payment credentials in custom forms; delegate payment details to an approved hosted provider.
- Encrypt private customer information; minimise retention and restrict staff access.
- Add fraud/rate-limit controls, inventory concurrency protection, reconciliation, backup/restore and incident-response runbooks.
- Confirm regional consumer-protection, ecommerce, privacy, GST/tax, accessibility, copyright and digital-content rules before release.
- Keep marketing consent separate from purchase/reader-account consent.
- The public site should clearly state seller of record, refund/return policy, digital access terms, shipping, delivery and contact route once the business has approved them.

## Release gates

1. Confirm the publisher's legal seller entity and applicable tax registrations.
2. Finalise catalogued works, edition rights, ISBNs, prices and territories.
3. Implement reader authentication, RLS and negative cross-account tests.
4. Integrate one approved payment provider using hosted checkout and signed webhook verification.
5. Build transactional order, refund, invoice and reconciliation workflows.
6. Implement secure digital entitlement delivery and refund/chargeback revocation.
7. Implement stock reservation, fulfilment and return management for print books.
8. Add support, privacy/data-subject request, audit, monitoring and operational procedures.
9. Test payment failure, webhook replay, duplicate orders, stock race, refund, access revocation and security abuse.
10. Complete legal, financial, accessibility and security approval before production launch.

## Current release boundary

This prototype does not sell books, verify stock, create orders, collect customer data, process payments, deliver purchased files, issue invoices or grant paid library access. No payment provider, retailer, warehouse, shipping service, database migration, production secret, domain or live deployment has been changed.
