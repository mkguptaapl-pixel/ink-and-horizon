# ORVANIA author authentication and workspace — test setup

**Status: implementation prepared; authentication remains disabled.** This document is for the approved disposable Supabase project only. Do not apply the author migration to production until the owner has approved a separate release plan.

## What is implemented in this branch

- Email/password author registration with a 12-character minimum and confirmation-email messaging.
- Email/password sign-in and password recovery/update flows.
- A signup trigger that creates a private author profile only when signup metadata identifies the account as an author.
- An author-to-auth-user mapping table with row-level security (RLS).
- Private author dashboard that reads only the signed-in author's profile and book records.
- Suspended-account behavior: private workspace records are hidden; public catalogue visibility remains.
- A hard project guard in the browser code: the author portal will connect only to the approved disposable project ref `amxedgyomoyylifblzxv`.
- No service-role key is used in the browser.

The author portal uses `author-auth-config.js`, not the existing public-site `supabase-config.js`. The new config is deliberately disabled and has an empty publishable key. The existing site configuration is unchanged.

## Database prerequisites and migration order

The author identity migration depends on the existing baseline schema:

- `public.authors`
- `public.books`
- `public.admin_users`
- `public.is_orvania_admin()`
- `auth.users`

On the disposable project only, inspect the existing schema before applying anything. If `authors`, `books` and `admin_users` are already present, do not re-run `supabase-schema.sql`. If the baseline is genuinely absent, review and apply it once. Then apply these migrations in order:

1. `supabase/migrations/20261218000100_author_enquiries.sql`
2. `supabase/migrations/20261218000200_author_identity_and_workspace.sql`

Do not re-run the baseline schema blindly on a populated project. Back up and inspect existing schema/policies first.

The second migration creates `public.author_accounts` only when absent, using the existing ORVANIA-compatible table shape; it preserves an existing table, its data, keys, constraints, administrator policies and grants. It creates `public.is_orvania_account_manager()`, the `auth.users` signup trigger and the missing private-profile read policy. Existing author-owned book and account-mapping policies are preserved. New self-service signups must include `account_type: "author"`; staff accounts are not automatically provisioned as authors and cannot grant themselves staff access. The migration does not revoke authenticated administrator CRUD grants; RLS policies continue to restrict those operations to account managers.

## Configure the disposable test project

1. In Supabase Dashboard, verify the project ref is exactly `amxedgyomoyylifblzxv`.
2. Confirm Email authentication is enabled.
3. Enable email confirmation. Do not disable confirmation to make tests easier.
4. Set the Site URL to the approved preview URL used for testing.
5. Add exact redirect URLs for:
   - `https://orvaniaglobal.com/author-dashboard.html`
   - `https://orvaniaglobal.com/author-account.html`
   - The exact isolated preview host's `/author-dashboard.html` and `/author-account.html` paths, if using a hosted preview.
   - For local development only: `http://127.0.0.1:4173/author-dashboard.html` and `http://127.0.0.1:4173/author-account.html`.
6. Review the Email provider's confirmation and recovery templates. Before real launch, configure a reliable custom SMTP provider and test deliverability, expiry and single-use behavior.
7. Obtain the disposable project's **publishable/anon key** from Supabase API settings. Never use a `service_role`, secret, or personal access token in browser code.

To test the website UI, update `author-auth-config.js` in a private local working copy with `enabled: true` and the disposable project's publishable key. Keep `projectRef` and `url` unchanged. Do not commit the key to a public branch. Do not change `supabase-config.js`. The project guard will reject a different Supabase project. Return the config to disabled after testing.

## Test identities and fixtures

The manual GitHub Actions workflow `.github/workflows/author-rls.yml` is restricted to the disposable project hostname and requires repository Actions secrets. Never paste passwords or keys into an issue, pull request, commit, or chat.

Create these test identities in the disposable project only:

- Admin: create through Supabase Auth; add its UUID to `public.admin_users` with role `admin`.
- Editor: create through Supabase Auth; add its UUID to `public.admin_users` with role `editor`.
- Author A, Author B and Suspended Author: register through the author signup page so the `account_type=author` metadata and trigger create their profiles. Verify each email.
- For the suspended fixture, update only its mapping row to `account_status='suspended'`.

Add test book fixtures for Author A and Author B, including at least one draft each, through an authorized SQL/editor process in the disposable project. Do not use real manuscripts or real customer records.

Store the test identities and passwords as the exact GitHub repository Actions secrets expected by `.github/workflows/author-rls.yml`:

- `ORVANIA_TEST_SUPABASE_URL`
- `ORVANIA_TEST_SUPABASE_ANON_KEY`
- `ORVANIA_TEST_ADMIN_EMAIL`, `ORVANIA_TEST_ADMIN_PASSWORD`
- `ORVANIA_TEST_EDITOR_EMAIL`, `ORVANIA_TEST_EDITOR_PASSWORD`
- `ORVANIA_TEST_AUTHOR_A_EMAIL`, `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL`, `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_SUSPENDED_EMAIL`, `ORVANIA_TEST_SUSPENDED_PASSWORD`

The live RLS test obtains short-lived access tokens at runtime; do not store JWTs as GitHub secrets. Trigger the workflow manually only after all disposable fixtures and secrets are ready.

## What the author dashboard currently does — and does not do

Currently implemented: authenticated access check, email-confirmed check, active author mapping check, private profile display, and read-only listing of up to 50 books linked to that author.

Not implemented yet: manuscript uploads, contracts, invoices, milestone editing, payments, royalty calculations/statements, notifications, author-to-editor messaging, or file storage. The dashboard deliberately does not pretend those features are available.

## Release gates before real customers

- Apply and validate migrations in disposable Supabase only.
- Run ephemeral PostgreSQL migration/RLS CI and manual live disposable RLS tests.
- Test signup, confirmation, login, logout, recovery-email generic responses, same-site recovery redirects, password-strength/match validation, expired links, duplicate signup, suspended accounts, and session expiry.
- Browser mocks cover author signup consent/metadata, generic login failures, recovery-email requests, and recovery password validation/update. These tests do not replace real email delivery or hosted Supabase RLS validation.
- Verify one author cannot read or modify another author's records; verify editor/admin boundaries.
- Configure custom SMTP, domain redirect allowlist, privacy notice, terms, retention and support process.
- Add monitoring, abuse controls, backup/restore and incident response.
- Perform a separate production project review and obtain explicit approval before any production migration or config change.

Until these gates pass, the author portal must remain disabled. No production deployment is included in this branch.
