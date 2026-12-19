# ORVANIA PUBLISHING — Phase 2 Author Portal Foundation

## Status
Planning and architecture specification only. This document does not apply database migrations, change Supabase policies, create users, or modify production records.

## Objective
Create a secure author workspace where each authenticated author can see only their own profile, manuscripts, submissions, service requests, files, agreements, invoices, sales statements, and royalty reports. The existing admin portal and public catalogue must continue to work.

## Findings from the current repository
- Supabase Auth is already used by the admin portal.
- `public.admin_users` maps Auth user IDs to the `admin` or `editor` role.
- `public.authors` stores public author directory data and currently has no Auth user mapping.
- `public.books` references `authors.id`.
- Existing RLS policies permit public reads of visible authors and published books, and admin/editor management of catalogue records.
- Existing admin UI checks the `admin_users` grant before showing its dashboard.
- The current schema has no author identity mapping, manuscript submission, private file, service request, agreement, payment, sales, or royalty tables.

## Recommended architecture

### 1. Keep identity and public author records separate
Introduce a private mapping table, provisioned only by an authorised admin:
- `author_accounts`: `id`, `auth_user_id` (unique FK to `auth.users.id`), `author_id` (FK to `authors.id`), `account_status`, timestamps.
- Do not allow an author to insert or change their own mapping.
- An author must never be able to claim another author's `author_id`.
- Support one login per author initially; design for multiple authorised collaborators only as a later, explicitly approved feature.

### 2. Add author-owned workspace data
Proposed tables, all keyed to the existing author identity:
- `author_profiles_private`: contact and workspace preferences not intended for public catalogue display.
- `manuscript_projects`: title, language, genre, synopsis, current stage, owner author ID, timestamps.
- `manuscript_versions`: project ID, private storage object path, version number, checksum, uploaded-by Auth user, timestamp.
- `publishing_submissions`: project ID, submission route, status, submitted timestamp, reviewer/admin notes kept private.
- `author_service_requests`: service type, request details, status, quoted price, approval state, timestamps.
- `author_notifications`: author-scoped notification records and read state.
- `author_activity_log`: append-only audit events with actor, resource, action and timestamp; never expose internal security data to authors.

Future commercial tables (not part of the first dashboard release): `author_agreements`, `author_invoices`, `sales_statements`, `royalty_ledger_entries`, `payout_records`. Royalty balances must be derived from ledger entries and reconciled sales, not manually editable totals.

### 3. Row Level Security requirements
- Enable RLS on every new table before exposing it to the browser.
- Author read/write policies must resolve ownership through `auth.uid()` → `author_accounts` → `authors.id`; never trust a browser-supplied author ID by itself.
- Authors may read only their own projects, versions, submissions, requests, notifications, agreements, statements and ledger entries.
- Authors may create their own draft project/submission/request only where the workflow permits.
- Authors cannot approve submissions, change review decisions, set package prices, mark invoices paid, alter sales, edit royalty ledger entries, or change account mappings.
- Admin access must use the existing trusted admin role check; editors receive only the explicitly approved subset of admin operations.
- Keep public author and book policies intact. Do not widen anonymous access to private tables.
- Review policy recursion and SECURITY DEFINER functions carefully; set a fixed safe search_path and grant execute narrowly.
- Test access using at least two distinct author accounts, an editor, an admin, and a signed-out visitor.

### 4. Private file handling
- Create a private Supabase Storage bucket for manuscripts and contracts.
- No public URLs for manuscripts, contracts, invoices, or internal review reports.
- Use short-lived signed URLs only after server/database ownership verification.
- Restrict object paths to the authenticated author mapping and project ID.
- Validate extension, MIME type, size, and file signature where feasible; scan uploads before processing.
- Store checksum, version, upload actor, and timestamps. Preserve older versions; do not silently overwrite.
- Never expose service-role credentials in browser code.

### 5. Author portal user experience
Initial navigation:
1. Overview — project status, pending actions and notifications.
2. My Books — projects and published catalogue titles linked to the author.
3. Manuscripts — upload, version history and processing status.
4. Submissions — route, timeline, status and author-visible feedback.
5. Services — available services, request form, quote and approval.
6. Files & Agreements — private documents and signed agreements.
7. Sales & Royalties — visible only after verified sales/royalty workflows exist.
8. Account — profile and secure sign-out.

Use clear empty, loading, error, success and permission-denied states. The portal must be responsive and keyboard accessible. Do not display fabricated sales, royalties, package prices, distribution promises or AI review results.

## Delivery slices

### Slice A — Identity and access foundation
- Admin-controlled author account provisioning and invitation/reset flow.
- Author sign-in and sign-out.
- Private author mapping and RLS migration.
- Automated isolation tests with two authors and admin/editor roles.
- No manuscript upload until this slice passes.

### Slice B — Read-only dashboard
- Author overview, own profile, own books, own project/submission status.
- No payment or royalty values unless supported by verified records.

### Slice C — Manuscript workspace
- Private upload bucket, version history, file validation and secure downloads.
- Upload limits and retention policy documented before launch.

### Slice D — Submissions and service requests
- Author submission workflow, admin review queue, author-visible status timeline.
- Explicit author consent before paid service work begins.

### Slice E — Agreements and commercial records
- Agreement acceptance and immutable version history.
- Invoice and sales/royalty ledger only after accounting rules and reconciliation are approved.

## Release gates
- Existing admin login, author/book create/edit/delete controls, public catalogue, and public author visibility still pass regression tests.
- Two-author isolation tests prove no cross-author read, write, update, delete, or file access.
- Anonymous and unlinked Auth users cannot see author workspace data.
- No secrets, privileged keys, private files, or internal notes appear in browser assets or public endpoints.
- Migrations are reviewed, additive, reversible where practical, and tested in a non-production Supabase environment before production.
- No production schema or data changes without explicit owner approval.

## Out of scope for this foundation
- Taking payments or storing card details.
- Claiming retailer distribution APIs are connected.
- Generating or editing manuscripts without author approval.
- Displaying estimated royalties as confirmed payable balances.
- Changing existing admin role semantics or public catalogue policies.
