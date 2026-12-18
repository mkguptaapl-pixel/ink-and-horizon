# ORVANIA Print Inventory & Fulfilment Studio

## Current prototype

The `print-inventory-fulfilment-studio.html` page is a browser-only inventory and print-job planning workspace linked from the author dashboard.

Current capabilities:
- Edition register with title, SKU/reference, format, storage location, opening on-hand, opening reserved and reorder threshold.
- Available quantity calculation: `on hand − reserved − damaged`.
- Separate customer-return inspection hold; returned units are not saleable until explicitly restocked.
- Local stock movements: receive stock, reserve, release reservation, record damage, receive return on inspection hold and restock inspected returns.
- Movement validation prevents negative stock/reservations, over-reservation, over-damage and restocking more than the inspection-hold quantity.
- Reorder-review indicator when available stock is at or below the edition's threshold.
- Print-job tracker with supplier label, quantity, due date and internal planning status.
- Local movement ledger and JSON report export.
- Synthetic sample inventory and job records.

All state exists only in page memory. It is not synced to a warehouse, supplier, print partner, reader order, accounting system or database. A print-job status does not issue a purchase order or dispatch instruction. A stock movement does not change real inventory.

## Inventory definitions

The prototype uses distinct values:
- **On hand:** physical quantity recorded in the selected stock location.
- **Reserved:** quantity set aside for confirmed/approved allocation, not available for new allocation.
- **Damaged:** quantity physically present but unavailable for sale.
- **Available:** on hand minus reserved minus damaged.
- **Returns on inspection hold:** customer returns received but not yet inspected; excluded from on-hand saleable stock until accepted and restocked.

A production implementation should additionally account for quarantined, in-transit, picked, packed, allocated to production, consigned and supplier-held inventory as separate states rather than overloading one quantity.

## Suggested production data model

- `inventory_location`: warehouse/site, address, handling capabilities, ownership and state.
- `inventory_sku`: edition, ISBN/SKU, format, pack size and stock policy.
- `inventory_balance`: SKU/location, on-hand, reserved, damaged, quarantine, in-transit and available.
- `inventory_movement`: immutable movement type, quantity, source/target location, actor, timestamp and reference.
- `inventory_reservation`: order/fulfilment/production requirement, SKU, quantity, expiry and status.
- `inventory_adjustment`: counted variance, reason, evidence, reviewer and approval.
- `return_receipt`: original order, returned quantity, condition, quarantine state, inspection and disposition.
- `print_job`: edition revision, print quantity, paper/trim/binding specs, supplier, due date and purchase-order reference.
- `supplier_quote`: supplier, cost, currency, terms, validity date, taxes and quote evidence.
- `print_batch`: supplier batch, produced quantity, batch identifier, inspection, accepted/rejected quantity and receipt event.
- `fulfilment_order`: order line, location, pick/pack state, carrier, tracking, dispatch and delivery.
- `quality_check`: sample plan, defects, proof, accepted/rejected disposition and signed reviewer.
- `inventory_audit_event`: actor, before/after quantities, action, reason, source and timestamp.

## Production stock lifecycle

1. **Edition setup:** bind ISBN/SKU, format, print specification, location and reorder policy to an approved edition.
2. **Print planning:** create a draft print job and link a supplier quote with validity, terms, currency, stock and delivery estimates.
3. **Approval:** authorise expenditure, quantity and supplier by the required finance/production roles.
4. **Supplier order:** issue a purchase order only after approved contract/quote and explicit human action.
5. **Production:** track print batch, quantity, proofs, quality checks, delays and supplier updates.
6. **Receipt:** receive accepted quantities against the approved batch; reject, quarantine or dispute defective quantities.
7. **Inventory allocation:** reserve stock for confirmed orders or other approved use.
8. **Pick/pack/dispatch:** ensure an order cannot reserve or ship more than available stock.
9. **Returns:** receive into inspection hold; restock only after quality inspection. Damaged/unusable returns must not become saleable.
10. **Reorder:** calculate reorder needs from available stock, lead times, demand policy and open purchase orders; never place supplier orders automatically without approval.

## Integrity and security requirements

- Inventory changes must be transactional and concurrency-safe. Two requests must not reserve the same available copy.
- Use immutable movements as the source of stock history; balances should be rebuilt/reconciled from ledger events.
- Restrict warehouse, supplier, cost and order data by role and tenant.
- Require reason/evidence for damage, shrinkage, manual adjustment and returns disposition.
- Keep print-job approval, supplier purchase order, stock receipt, order fulfilment and customer shipment as distinct audited events.
- No browser-side quantity is authoritative. The production backend must lock and recalculate current balances at commit time.
- Reconcile physical stock counts and supplier receipts periodically; retain adjustment evidence.
- Protect supplier contracts, addresses, bank details and commercial pricing with least privilege.
- Keep shipping addresses and customer details in a separate restricted fulfilment data path.
- Never treat a planned print job as a real order or approved cost.

## Reorder calculations

A future replenishment engine may use:
- Available stock = on hand − reservations − damage − quarantine − other unavailable states.
- Reorder trigger based on approved threshold, forecast demand and supplier lead time.
- Suggested quantity may consider minimum order quantity, pack size, open purchase orders, storage and cash/working-capital approval.

The current prototype only flags available stock at or below a manually entered reorder threshold. It does not forecast sales or recommend/submit a real order.

## Release gates

1. Confirm approved edition/ISBN and printer specifications.
2. Establish warehouse locations, SKU mapping and opening physical stock count.
3. Implement transactional ledger, atomic reservations and concurrent-update tests.
4. Implement supplier contracts, quote/PO workflow and approval limits.
5. Implement print batch receipt, quality inspection and return disposition.
6. Implement order fulfilment, shipping, delivery events and customer privacy safeguards.
7. Add reconciliation, adjustment audit, low-stock monitoring and alerts.
8. Add RLS and negative cross-tenant/role tests.
9. Test oversell, duplicate reservations, partial receipt, damage, return, cancellation, refund and stock restoration.
10. Complete finance, legal, operational, security and production approval.

## Current release boundary

This prototype does not connect to stock records, print suppliers, warehouses, courier providers, customer orders, payment or accounting systems. It does not place purchase orders, dispatch goods or reserve real inventory. No production database, customer data, credentials, supplier account, DNS or live deployment has been changed.
