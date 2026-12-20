# ORVANIA Reader Account Sync — implementation brief

## Current boundary

The sample reader remains browser-local. Do not sync the `sample-preview` demonstration or create a fake purchase, licence, or published-book record.

The connected Supabase project currently has `authors`, `books`, and `admin_users`; all three have RLS enabled. The `books` table currently has no rows and supports only `draft` / `published` status. The migration history is empty. No schema has been changed for this feature.

## Proposed data model

Candidate SQL: `docs/security/reader-progress-account-sync.sql`.

One row per authenticated user and published book:

- `user_id`: immutable owner, FK to `auth.users`, cascade on account deletion.
- `book_id`: FK to `public.books`; the insert/update policy requires the book to be published.
- `last_chapter_index`: zero-based, non-negative chapter position.
- `font_size`: constrained to 14–28.
- `bookmarked_chapters`: zero-based integer chapter indexes, max 200, non-negative.
- `last_read_at`: database-maintained activity timestamp; a trigger refreshes it on every update.
- `created_at`: database default timestamp.
- Primary key: `(user_id, book_id)`.

The primary key makes a user's progress unique per book and supports idempotent upsert. The browser may update reading-state columns only; it cannot reassign `user_id` or `book_id`. The database trigger, not the browser, controls `last_read_at`.

## Authorization model

- Every row is private to its `auth.uid()` owner.
- SELECT, INSERT, UPDATE and DELETE have separate RLS policies.
- INSERT/UPDATE additionally require a published book.
- UPDATE has both `USING` and `WITH CHECK`; SELECT policy is present because PostgreSQL requires it for UPDATE.
- No grants to `anon`; authenticated receives only required table/column grants.
- Service-role access is for trusted server-side maintenance only; never ship its key to a browser.
- No `user_metadata` authorization, public `SECURITY DEFINER` helper, or owner-changing update.

## Application integration sequence

1. Finish Supabase Auth sign-in/sign-out and request-scoped server client/session verification.
2. Add a typed reader-progress repository that uses the signed-in user's JWT and upserts on `(user_id, book_id)`.
3. On opening a released book, fetch the account row and restore chapter, font size, and bookmarks.
4. Persist changes with bounded/debounced writes; use server `last_read_at` as a server-generated activity timestamp. Resolve concurrent devices with an explicit version/conflict strategy; do not silently overwrite a newer server record.
5. On sign-out, clear in-memory account state; never expose one account's progress to the next browser session.
6. Add multi-user integration tests and run database RLS tests before enabling the feature.

## Explicitly out of scope

This table is reading-state metadata, not proof of purchase and not a content licence. Before paid eBooks/audio/video are served, implement a separate entitlement/licence model and enforce it at every content-delivery boundary. Browser storage and RLS do not replace DRM, signed media URLs, or server-side licence checks.

The website already has a Supabase password sign-in/sign-out flow and callback route, currently presented as invitation-based author access. Reader self-registration/onboarding and a reader-facing account experience are not implemented. Supabase environment configuration may still be absent from the deployed web app. There are no verified published books, purchase entitlements, or media delivery. Keep reader account-sync UI disabled until those prerequisites exist.

## Author Workspace schema dependency

The current Author Workspace reads `public.author_accounts` and `public.manuscript_projects`, but the repository's original base schema creates only `admin_users`, `authors`, and `books`. The missing tables are defined as a separate review-only candidate in `docs/security/author-workspace-schema.sql`.

The candidate provides:
- A trusted `auth_user_id → author_id` mapping with active/suspended/revoked status. Mapping rows are provisioned by trusted server/admin operations; browser users receive read-only access to their own mapping.
- Private manuscript project metadata with author-level row isolation.
- Draft-only author project creation and edits. Project ownership and publication status are not client-editable.
- Admin read/manage policies using the private admin helper functions, plus server-maintained `updated_at`.
- No public manuscript access and no manuscript-file upload/storage feature.

The candidate is not applied to the connected Supabase project. The author dashboard's cloud-backed project functions must remain treated as unavailable until this schema and its RLS policies are approved and applied through a reviewed migration.

## Security blockers observed in the connected project

The latest Supabase Security Issues response still reports:
- `public.is_orvania_admin()` callable by `anon` and `authenticated` as SECURITY DEFINER.
- `public.is_orvania_owner()` callable by `authenticated` as SECURITY DEFINER.
- Leaked Password Protection disabled.

The helper-function remediation SQL is already drafted at `docs/security/supabase-admin-helper-remediation.sql` in the earlier foundation work, but has not been applied. Review and test that remediation in an isolated development database first. Enable leaked-password protection through Auth configuration before production sign-up is opened.

## Validation status

- The PR includes `.github/workflows/supabase-local-tests.yml`, which initializes an ephemeral local Supabase stack in GitHub Actions, generates timestamped migrations with the Supabase CLI, applies the base schema and candidate schemas, runs pgTAP, and removes the containers.
- The initial 10-assertion pgTAP suite passed on commit `de80ad9e84b330c431f2239c9374a4b7fbb4d896` (workflow run 50659979294). The website test workflow also passed on that commit (run 50659979303), including TypeScript, lint, production build, Playwright route tests, and the general website tests.
- The reader-progress pgTAP suite has since been expanded to 18 assertions to cover immutable account/book ownership, server-owned activity timestamps, input bounds, and owner deletion. The author workspace suite adds 14 assertions for account mapping isolation, private profile access, project tenant isolation, draft-only project creation, ownership immutability, and prevention of client-side account provisioning or publication-status changes. Both expanded suites are being validated in the latest CI run; do not treat them as passed until that run completes.
- `docs/security/reader-progress-account-sync.sql` and `docs/security/author-workspace-schema.sql` remain candidate scripts, not permanent migrations and not applied to any connected or production database.
- The CI workflow generates migration filenames with `supabase migration new`; do not hand-author timestamped migration names.
