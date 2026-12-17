# ORVANIA PUBLISHING — Author Portal Implementation Blueprint

**Status:** Author Portal UI foundation, Playwright mock tests, and an additive database migration draft have been added on the development branch. The migration has NOT been applied to any Supabase project; no production change is authorised by this document.
**Branch:** `orvania/phase-0-platform-audit`

## 1. Current verified foundation

The current SQL schema contains `admin_users`, `authors` and `books`. It does not yet contain an author-to-auth-user mapping, manuscript records, private manuscript storage metadata, author enquiries, orders, payments or royalty ledgers. The existing browser configuration uses the Supabase publishable/anon key; privileged service-role access must remain server-side.

## 2. First releasable author-portal scope

Build the first release around a narrow, useful author experience:
- Sign in and sign out using Supabase Auth.
- Show only the signed-in author's own profile and submissions.
- Edit permitted profile fields.
- Submit a publishing enquiry with title, genre, language, synopsis and contact details.
- View enquiry/submission status and editorial messages.
- No manuscript binary upload in this first release.
- No payments, royalty claims, sales figures or distribution promises.

This avoids collecting sensitive manuscript files before private Storage, scanning and retention controls are tested.

## 3. Proposed identity and data model (not yet applied)

### Author account mapping
Create a dedicated mapping table such as `author_accounts`:
- `user_id`: UUID, primary key, references `auth.users(id)`.
- `author_id`: UUID, unique, references `public.authors(id)`.
- `created_at`, `updated_at`.

An author must never be able to choose or update their own `author_id`. Mapping creation and reassignment are Admin-only server/database operations.

### Enquiry/submission metadata
Create a separate `author_submissions` table:
- UUID primary key.
- `author_id` foreign key.
- `book_title`, `genre`, `language`, `synopsis`, `contact_email`.
- `status` constrained to an explicit workflow (for example `received`, `under_review`, `more_information_requested`, `accepted`, `declined`, `withdrawn`).
- Admin-only internal notes kept separate from author-visible status/messages.
- Created/updated timestamps.

Do not put private internal editorial notes in a row that authors can select.

## 4. Authorization rules required before UI release

- Anonymous users: no access to private author accounts or submissions.
- Author A: read/update only the explicitly allowed fields of Author A's profile; read only Author A's submissions; cannot change owner IDs, status, internal notes or other authors' records.
- Author B: same rules, with no access to Author A.
- Editor: access limited to editorial workflow actions defined by the business role.
- Admin: account mapping and full workflow administration.
- RLS must enforce these rules; hiding controls in JavaScript is not security.
- Use restrictive grants and column-level or server-mediated updates where authors may edit only selected columns.
- Add positive and negative tests, including cross-author read/write attempts.

## 5. Manuscript uploads are a separate gated release

Before enabling file upload:
1. Private Supabase Storage bucket; no public object URLs.
2. Storage object paths tied to the authenticated author identity and server-verified submission.
3. File type, size and extension allowlists; inspect actual file signatures.
4. Quarantine/scanning workflow before editorial access.
5. Version history, retention/deletion policy and upload audit events.
6. Test anonymous denial, cross-author denial, editor/admin access and signed URL expiry on a disposable Supabase project.
7. Do not log manuscript contents, signed URLs or secrets.

## 6. Implementation sequence

1. Confirm current Auth and Admin role model; review the dependent account-mapping and RLS PRs.
2. Design and review additive SQL migrations plus rollback scripts.
3. Apply migrations only to the disposable test project after explicit owner approval.
4. Run RLS tests for anonymous, Author A, Author B, Editor and Admin.
5. Build the author portal UI against the verified schema.
6. Add Playwright tests for sign-in, profile, submission creation, status visibility, error states and mobile layout.
7. Conduct privacy/security review; only then prepare a production release proposal.

## 7. Current development artifacts

- `author-portal.html`: Supabase Auth sign-in, admin-provisioned mapping verification, fail-closed handling, sign-out and author-scoped book display.
- `tests/author-portal.spec.js`: mocked Playwright coverage for sign-in, missing/suspended mappings, lookup errors, sign-out, account switching and safe text rendering.
- `supabase/migrations/20261217100000_author_accounts_foundation.sql`: additive draft for `author_accounts`, admin-only account mapping management, active-author book access and author-aware public catalogue policy.
- `docs/ORVANIA-AUTHOR-PORTAL-SECURITY-TEST-PLAN.md`: disposable-project RLS test matrix and release criteria.

The migration's account-manager helper uses an empty search path and schema-qualified objects. The author-aware public-book policy preserves public published-catalogue access for anonymous/ordinary readers while preventing active author accounts from receiving other authors' published rows through the public policy.

The current portal is not linked from the public homepage and must not be opened to real authors until the migration is reviewed and validated against the disposable Supabase project. Playwright mocks are UI tests, not proof of live RLS isolation.

## 8. Explicit non-goals

This blueprint does not claim that an author portal, manuscript upload, payments, royalties, AI review or distribution is currently operational. It does not authorise production SQL, storage configuration, account creation, payment processing or deployment.
