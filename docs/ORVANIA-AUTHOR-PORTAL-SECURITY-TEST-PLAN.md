# ORVANIA Author Portal — Security Test Plan

## Purpose and release gate

This plan validates author identity mapping and private-data isolation before any real author is invited. The current author portal is a UI foundation only. Its browser tests use mocked Supabase responses and do not prove database security.

**Do not apply the draft migration to production.** First create a disposable Supabase project with the same schema and RLS configuration, then test the migration and policies there.

## Current scope

- author_accounts maps one Supabase Auth user to one author record.
- Mapping creation, updates and deletion are admin-only.
- An author may read only their own mapping.
- An active author may read only book rows whose author_id matches their mapped author profile.
- Authors cannot create, update, or delete catalogue book rows.
- Only an active mapping may enter the author workspace.
- Missing mapping, suspended mapping, and mapping-query errors must fail closed.
- No manuscript, private file, royalty or sales data is exposed in this release slice.

## Latest automated verification (17 December 2026)

On commit `715119f91d8465ef23c079d20dde365b15f13288`, GitHub Actions run [#50099581929](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50099581929) completed successfully:
- Static author-migration security assertions: passed.
- Dependency installation audit: 0 vulnerabilities reported across 4 audited packages.
- Playwright: **48/48 tests passed**, with 24 desktop Chromium and 24 mobile Chromium executions.
- HTML test report uploaded as the `orvania-playwright-report` workflow artifact.

This verifies the current mocked browser journeys and static migration assertions. It does not establish live Supabase/PostgreSQL behavior, production response headers, accessibility conformance, or storage isolation.

## CI hardening added (17 December 2026)

The workflow has now been extended to run `npm audit --audit-level=high` and repeat the full Playwright suite three times per project via `npm run test:e2e:stable`. The first 48-test run on commit `715119f` passed. The repeat-run and explicit audit gates passed in GitHub Actions run [#50099999477](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50099999477) on commit `953a497ea5d7e7d85343594253a55a86b4cdfc40`: **144/144 Playwright executions passed** (48 test cases repeated three times across desktop and mobile Chromium), static migration assertions passed, and `npm audit --audit-level=high` reported 0 vulnerabilities. A later documentation-only commit records the same evidence.

## Current CI evidence (17 December 2026)

The Author Portal branch's GitHub Actions Playwright workflow completed successfully: **48 tests passed** across desktop Chromium and mobile Chromium. The nine Author Portal test cases ran in both projects. These tests use mocked Supabase responses and prove browser behavior only; they do not validate PostgreSQL RLS or a live Supabase project.

The repository currently keeps the original baseline schema in the root-level `supabase-schema.sql`; it is not yet a timestamped migration under `supabase/migrations/`. For the disposable-project exercise, apply that baseline schema to a clean disposable project first, then apply `supabase/migrations/20261217100000_author_accounts_foundation.sql`. Do not assume the new migration is independently runnable against an empty database.

No Supabase database connector is available in this development session, so no live database migration or RLS test has been executed. The migration remains a draft until a real disposable-project test is recorded.

A static SQL review identified and corrected a malformed dollar-quote delimiter in the `public.is_orvania_admin()` function on the development branch (commit `ce52570dc43c71c5bff9cc6fd138147e0fb9956f`). A second review found that the public catalogue policy queried the private `author_accounts` table directly, which could fail for anonymous callers without table privileges. The migration now uses the narrowly scoped `public.is_active_orvania_author()` SECURITY DEFINER predicate instead (commit `f5c7bcaf387ac1801043511415ed9bcfbc17ff0a`); anonymous users receive EXECUTE on this boolean helper, not SELECT access to the mapping table. Both are source-level corrections only; neither has been validated by applying the migration to PostgreSQL. Live disposable-project validation remains mandatory.

## Required database test identities

Create the following in a disposable Supabase project only:

- Admin account: an existing user with admin_users.role = admin.
- Editor account: an existing user with admin_users.role = editor.
- Author A and Author B: two separate Auth users.
- Author profile A and Author profile B: two separate rows in public.authors.
- Two mapping rows, each linking exactly one Auth user to its corresponding author profile.

Never use production customer data or copy real passwords into test fixtures.

## RLS verification matrix

| Actor | Read own mapping | Read other mapping | Read catalogue books | Insert/update/delete mappings |
|---|---:|---:|---:|
| Anonymous | Denied | Denied | Published books only | Denied |
| Author A | Allowed | Denied | Own books only | Denied |
| Author B | Allowed | Denied | Own books only | Denied |
| Editor | Denied | Denied | All books (existing admin/editor catalogue helper) | Denied |
| Admin | Allowed | Allowed | All books | Allowed |

The author-account migration uses a dedicated is_orvania_account_manager() check that permits only role = admin to enumerate or provision mappings. This is intentionally stricter than the existing book/author catalogue permissions, where editors have management access.

## Manual SQL test procedure

1. Apply the base supabase-schema.sql in a disposable project.
2. Create the two author profiles and the admin/editor/author Auth users.
3. Grant admin/editor roles using the existing admin setup procedure.
4. Apply supabase/migrations/20261217100000_author_accounts_foundation.sql.
5. Insert the two mapping rows as an admin.
6. Use the Supabase client or REST API while signed in as each test identity; do not rely only on SQL Editor, which normally runs with elevated privileges.
7. For each actor, query author_accounts and record returned row IDs. Confirm Author A never receives Author B's row and vice versa.
8. Query books as Author A and Author B. Confirm each sees all and only their own author_id rows, including drafts, while neither can read the other author's drafts.
9. Confirm authors cannot insert, update, or delete catalogue books; editor and admin behavior remains as defined by the existing catalogue policies.
10. Attempt mapping insert/update/delete as Author A and Author B; each must be rejected by RLS.
11. Attempt to read mappings while signed out; no rows must be returned.
12. Suspend Author A and confirm the portal rejects access and the author-owned book policy no longer returns their rows. Restore the test fixture only after capturing the result.

## Automated live Supabase read-only RLS harness

A credential-driven REST harness is available at `scripts/test-author-rls.mjs`. It uses Node's built-in `fetch`, the disposable project's publishable/anon key, and test-user email/password credentials. It signs each test user in at runtime to obtain short-lived JWTs; JWTs are never stored as long-lived GitHub secrets. It never uses a service-role key and performs GET requests only after authentication.

Run it only against the disposable project after the baseline schema and author-account migration have been applied:

```bash
npm run test:security:rls
```

Required environment variables (supply locally; never commit values or paste tokens into chat):

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `ORVANIA_TEST_ADMIN_EMAIL` and `ORVANIA_TEST_ADMIN_PASSWORD`
- `ORVANIA_TEST_EDITOR_EMAIL` and `ORVANIA_TEST_EDITOR_PASSWORD`
- `ORVANIA_TEST_AUTHOR_A_EMAIL` and `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL` and `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_SUSPENDED_EMAIL` and `ORVANIA_TEST_SUSPENDED_PASSWORD`

The disposable project must contain two active author mappings and one suspended mapping, at least one draft book for each active author, and at least one published catalogue book. The Admin and Editor identities must have the corresponding `admin_users.role` values. Obtain user JWTs through normal Supabase Auth test sign-ins; do not use a service-role key.

A manually triggered GitHub Actions workflow is also available at `.github/workflows/author-rls.yml`. Before dispatching it, add these repository Actions secrets using credentials from the disposable test project only:

- `ORVANIA_TEST_SUPABASE_URL`
- `ORVANIA_TEST_SUPABASE_ANON_KEY`
- `ORVANIA_TEST_ADMIN_EMAIL`
- `ORVANIA_TEST_ADMIN_PASSWORD`
- `ORVANIA_TEST_EDITOR_EMAIL`
- `ORVANIA_TEST_EDITOR_PASSWORD`
- `ORVANIA_TEST_AUTHOR_A_EMAIL`
- `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL`
- `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_SUSPENDED_EMAIL`
- `ORVANIA_TEST_SUSPENDED_PASSWORD`

The workflow hard-checks the Supabase hostname against the approved disposable project ref `amxedgyomoyylifblzxv` before using any token. It is manual-only and read-only. Never add production credentials or a service-role key to these secrets. Dispatch the workflow from the Actions tab only after all disposable fixtures and secrets have been prepared.

The harness verifies anonymous denial from `author_accounts`, Admin mapping visibility, Editor mapping denial, per-author mapping isolation, per-author book isolation including drafts, Admin/Editor catalogue parity, anonymous published-only visibility, and suspended-user behavior. A suspended account is treated as a normal public reader: it may see the public published catalogue but must not see author-workspace drafts.

This harness is read-only and does not validate mapping/book INSERT, UPDATE or DELETE denial, storage isolation, signed URL expiry, or production headers. Those remain separate release gates. CI syntax-checks the harness but does not execute it without disposable-project credentials.

## Required browser regression tests

The Playwright suite in tests/author-portal.spec.js covers mocked UI behavior:

- sign-in page has no public registration;
- active mapped author can enter the workspace;
- missing mapping is denied;
- suspended mapping is denied;
- mapping lookup/database error fails closed;
- author can sign out;
- author book list is rendered using the verified author mapping (mocked UI behavior only).

These are UI regression tests only. They do not substitute for the database RLS verification matrix.

## Additional launch requirements not yet implemented

- Private Supabase Storage bucket with policies tied to the authenticated user's author mapping.
- Signed upload/download URLs with short expiry.
- File type, size, malware scanning and checksum validation.
- Two-author storage isolation tests, including guessed object paths and signed URL expiry.
- Audit events for account provisioning, manuscript upload, download and deletion.
- MFA policy for administrators and editors.
- Rate limiting and monitoring for authentication and upload endpoints.
- Legal/privacy terms, retention and deletion workflows.

## Acceptance criteria

The author portal must not be opened to real authors until:

- migration passes in non-production;
- the full RLS matrix passes through real authenticated Supabase sessions;
- two-author database and storage isolation tests pass;
- browser tests pass on desktop and mobile;
- security review confirms no service-role key or privileged credential is present in browser code;
- owner approves the production migration and release explicitly.
