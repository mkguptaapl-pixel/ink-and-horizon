# ORVANIA Phase 1 — Author quotation review and acceptance

## Scope

This workflow is limited to eBook and audiobook publishing quotations. An author can see only quotations belonging to their active author account and formally marked `sent`. Draft quotations remain private to the authorised ORVANIA team.

## Author journey

1. An administrator prepares a quotation draft from an enquiry.
2. A separate authorised send workflow must mark the quotation as `sent` and set `sent_at`. Email delivery is not part of this implementation.
3. The author signs in to `/author` and reviews the quote reference, INR subtotal, tax, total, included services, terms and expiry.
4. The author must explicitly tick the acceptance confirmation and submit.
5. The database verifies the active author mapping, quote ownership, `sent` status and expiry under a row lock.
6. Acceptance changes the quote to `accepted` and creates one `awaiting_payment` order with a complete immutable quote snapshot.

## Security and integrity

- The browser cannot directly update quotes or insert orders.
- The acceptance RPC is callable only by authenticated users and derives author identity from `auth.uid()`; it does not trust a browser-supplied author ID.
- Row-level security exposes only sent/accepted quotes belonging to the active author mapping.
- The database order trigger verifies the accepted quote, author, amounts, currency and full snapshot.
- A unique constraint on `publishing_orders.quote_id` prevents duplicate orders for one quote.
- Cross-author acceptance, draft acceptance and expired-quote acceptance are rejected.
- Admin/editor visibility remains governed by the existing admin policy.

## Explicit exclusions

Acceptance does not issue an invoice, collect payment, send email, start production, upload a manuscript or activate a Razorpay checkout. Those are separate workflows and must be implemented and verified before commercial use.

## Migration

Apply `supabase/migrations/20261221000300_author_quote_acceptance.sql` only after the Phase 1 commercial workflow and admin quote-draft migrations, in a disposable Supabase project first. The matching rollback is `supabase/rollback/20261221000300_author_quote_acceptance_rollback.sql`.

The GitHub workflow tests the migration against an isolated PostgreSQL 16 database with synthetic accounts and records. Passing CI is not a substitute for reviewing and validating the migration against the intended hosted Supabase project.
