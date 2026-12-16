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
- A token refresh triggers author mapping re-verification; the workspace and previously displayed book list are hidden while that verification is pending.
- A change of Auth user identity invalidates the previous author workspace immediately.
- A stale verification response must never restore a workspace after sign-out or a newer auth event.
- No manuscript, private file, royalty or sales data is exposed in this release slice.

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
|---|---:|---:|---:|---:|
| Anonymous | Denied | Denied | Denied | Denied |
| Author A | Allowed | Denied | Own books only | Denied |
| Author B | Allowed | Denied | Own books only | Denied |
| Editor | Denied | Denied | Published public books only | Denied |
| Admin | Allowed | Allowed | All books | Allowed |

The author-account migration uses a dedicated is_orvania_account_manager() check that permits only role = admin to enumerate or provision mappings. This is intentionally stricter than the existing book/author catalogue permissions, where editors have management access.

## Manual SQL test procedure

1. Apply the base supabase-schema.sql in a disposable project.
2. Create the two author profiles and the admin/editor/author Auth users.
3. Grant admin/editor roles using the existing admin setup procedure.
4. Apply supabase/migrations/20261215000000_author_accounts_foundation.sql.
5. Insert the two mapping rows as an admin.
6. Use the Supabase client or REST API while signed in as each test identity; do not rely only on SQL Editor, which normally runs with elevated privileges.
7. For each actor, query author_accounts and record returned row IDs. Confirm Author A never receives Author B's row and vice versa.
8. Query books as Author A and Author B. Confirm each sees all and only their own author_id rows, including drafts, while neither can read the other author's drafts.
9. Confirm authors cannot insert, update, or delete catalogue books; editor and admin behavior remains as defined by the existing catalogue policies.
10. Attempt mapping insert/update/delete as Author A and Author B; each must be rejected by RLS.
11. Attempt to read mappings while signed out; no rows must be returned.
12. Suspend Author A and confirm the portal rejects access and the author-owned book policy no longer returns their rows. Restore the test fixture only after capturing the result.

## Required browser regression tests

The Playwright suite in tests/author-portal.spec.js covers mocked UI behavior:

- sign-in page has no public registration;
- active mapped author can enter the workspace;
- missing mapping is denied;
- suspended mapping is denied;
- mapping lookup/database error fails closed;
- token refresh hides the existing workspace and clears its book list while mapping is re-verified;
- a suspended account discovered during token refresh cannot retain its previously loaded workspace;
- a mapping lookup error during token refresh clears the previously loaded workspace and signs out;
- an Auth identity change during token refresh clears the prior author's workspace before the new identity is verified;
- a delayed verification response cannot reopen the workspace after sign-out;
- author can sign out;
- author book list is rendered using the verified author mapping (mocked UI behavior only).

These are UI regression tests only. They do not substitute for the database RLS verification matrix. Hiding the workspace during token refresh is an intentional fail-closed trade-off and may briefly show the sign-in panel during routine token refreshes.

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
