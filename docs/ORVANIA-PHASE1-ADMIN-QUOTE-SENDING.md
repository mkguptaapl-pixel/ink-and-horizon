# ORVANIA Phase 1 — Admin quotation preparation and manual sending

## Workflow

1. An authorised administrator/editor opens a private enquiry.
2. The team prepares an internal quotation draft for eBook, audiobook, or both.
3. The quotation preview shows INR subtotal, tax, total, scope, terms and expiry.
4. The operator opens the prepared email in their own mail application, checks the recipient and message, and sends it manually.
5. Only after the email has actually been sent, the operator checks the confirmation and marks the quote as sent in ORVANIA.
6. The database changes the quote from `draft` to `sent`, records `sent_at`, and advances the enquiry to `quoted`.
7. The author can then see the quotation in the signed-in author workspace and explicitly accept it.

## Important email limitation

ORVANIA does not currently deliver email or track email delivery. The email link opens a prefilled message in the operator's default email application; the operator must review and send it. The separate confirmation is deliberately required before the quote becomes visible to the author. No paid email provider, API, subscription or SMTP credentials are required for this manual step.

## Database controls

- The send RPC checks the authenticated admin/editor role on the server.
- It locks the quote row and permits only an unexpired `draft`.
- It records `sent_at` and updates the related enquiry in one transaction.
- A normal author cannot call the send RPC.
- The author-facing RLS policy shows only `sent` and `accepted` quotes belonging to that author's active account mapping.
- The database does not send email, issue an invoice, create a payment attempt or collect money during this action.

## Migration and rollback

Apply `supabase/migrations/20261221000400_admin_mark_quote_sent.sql` after migrations 00100–00300 in a disposable Supabase project first. Rollback: `supabase/rollback/20261221000400_admin_mark_quote_sent_rollback.sql`.

CI uses isolated PostgreSQL 16 with synthetic records. A passing CI run is not approval to apply migrations to a hosted or production database.
