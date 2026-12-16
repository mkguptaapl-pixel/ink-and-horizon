# ORVANIA PUBLISHING — Publishing Operations and Royalty Model

**Status:** Operating model and calculation specification. Prices are not supplier quotes and must be validated before publication.

## Operating principles
- Author-first, transparent and contract-based.
- Separate publishing service fee, optional add-ons, printing, shipping, marketplace fees, taxes and royalty deductions.
- No guaranteed sales, distribution acceptance, bestseller ranking, media coverage or review count.
- Author approves final manuscript, cover, metadata, proof, price and release.
- Supplier rates, taxes, marketplace fees and delivery dates must be verified and time-stamped.

## Package design
Use package templates rather than vague all-inclusive claims. Each package version must specify editorial scope and word-count band; proofreading scope and number of passes; interior formatting and number of formats; cover concept/design and revision limit; ISBN/metadata responsibilities and applicable charges; print proof, production, distribution and marketing scope; author-supplied inputs and deadlines; delivery milestones, acceptance criteria and exclusions; cancellation/refund rules and third-party charges.

Proposed package ladder (names and inclusions require commercial approval):
| Package | Intended author | Core promise | Exclusions to disclose |
|---|---|---|---|
| Starter | Author who needs publishing setup | Metadata, formatting readiness and guided setup | Editing, printing, paid ads, guaranteed sales |
| Professional | Author seeking editorial and production support | Defined editorial pass, cover and print/eBook preparation | Supplier print/shipping, optional promotion |
| Signature | Author seeking managed production | Named project manager, proof rounds, production coordination | External media guarantees, unlimited revisions |
| Custom | Special formats or complex requirements | Written scope, milestones and line-item quote | Anything not included in signed scope |

Do not publish prices until direct costs, tax treatment, support burden and competitor/customer validation are complete.

## Print specification inputs
Trim size (width × height), page count, page direction, paper type, GSM, opacity, colour/mono interior, binding, cover stock, lamination/finish, bleed, quantity, print location, proof copies, packaging, shipping origin/destination, delivery service, insurance, supplier quote date, validity and minimum order quantity.

## Print-cost calculation
Print unit cost = quoted unit manufacturing cost + allocated setup/plate cost per copy + approved finishing cost.

Landed unit cost = print unit cost + packaging per copy + shipping allocation + insurance allocation + applicable non-recoverable tax.

Order production cost = quantity × landed unit cost + one-time setup charges.

Break-even copies = fixed project costs / (net selling price per copy - variable cost per copy).

Use decimal currency with explicit tax inclusion/exclusion and rounding rules. If no supplier quote exists, label all values as estimates and show the assumption date; never invent a quote.

## Production workflow
1. Intake and contract: verify manuscript, rights, service scope and author details.
2. Editorial: assigned editor, tracked changes, author decision and version record.
3. Design: cover brief, concepts, revision, author approval.
4. Typesetting: interior, metadata and accessibility checks.
5. Proof: digital/physical proof, correction log and explicit author approval.
6. Preflight: trim, bleed, spine, fonts, images, colour and file integrity.
7. Supplier order: approved quote, quantity, address, tax and payment confirmation.
8. Fulfilment: production, dispatch, tracking, delivery and exception handling.
9. Sales reporting: import channel statements and reconcile returns/refunds.
10. Royalty statement: calculate contract-authorised deductions and provide supporting lines.

## Order and inventory states
draft → quoted → awaiting_author_approval → awaiting_payment → confirmed → in_production → quality_check → dispatched → delivered.

Exception states: on_hold, supplier_delay, damaged, returned, cancelled, refunded. Every transition records actor, timestamp, reason and source evidence. Do not mark an order paid based only on browser redirect.

## Royalty statement model
For each statement period, show gross units and gross sales by channel/edition; discounts, cancellations and returns; tax withheld/collected by channel and treatment; marketplace/payment fees; printing and fulfilment charges where contract assigns them to author; other contract-authorised deductions with invoice/evidence reference; prior balance/advances if contractually applicable; net amount payable, currency, FX rate/source/date, payment status and statement version.

Net author payable = collected sales proceeds - refunds/chargebacks - channel/payment fees - contract-authorised print/fulfilment costs - contract-authorised taxes/withholding - other explicitly authorised deductions.

Do not deduct general company overhead or unapproved expenses from author royalties. Keep publishing-service fees separate from royalty calculations unless the signed contract explicitly states otherwise.

## Financial controls
- Separate maker/checker for payment and royalty adjustments.
- Immutable ledger events; corrections use reversing entries, not silent overwrites.
- Reconcile supplier invoices, channel statements, bank receipts and author payouts.
- Maintain currency, FX source/date and tax jurisdiction on each transaction.
- Refunds and chargebacks create linked ledger entries.
- Provide downloadable statement and dispute workflow.

## Market and supplier validation
Before setting final prices: obtain at least three current supplier quotes per print region/format where practical; confirm shipping, taxes, proof, setup, returns and payment terms; interview authors and test package willingness-to-pay with paid pilots; benchmark competitors using current public price lists and comparable scope; measure direct labour, support, revision and payment costs; review package contribution margin and refund/dispute rate quarterly.

## Acceptance criteria
- Every package has a versioned scope and explicit exclusions.
- Every print estimate exposes its assumptions and quote date.
- No order advances without required author approvals and verified payment.
- Royalty statement reconciles to source sales and contract.
- Author can see each deduction and challenge a statement.
- Supplier and distribution integrations are described as active only after verification.
