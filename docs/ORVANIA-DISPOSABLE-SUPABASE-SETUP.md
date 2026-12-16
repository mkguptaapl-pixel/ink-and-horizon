# ORVANIA Disposable Supabase Test Environment Setup

## Decision

Use a separate Supabase project on the Free plan for the first round of author-portal integration tests, provided the account has a free project slot. Supabase currently documents up to two active Free projects across organizations where the user is an Owner or Administrator. Free projects may pause after a week of low activity; this is acceptable for intermittent testing.

Official references:
- https://supabase.com/docs/guides/platform/billing-on-supabase
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://supabase.com/docs/guides/platform

## Strict separation

- Production project ref: `oorbdbpjfzypqhvjimfy`. Never use it for this test.
- Create a new project with a clearly disposable name, e.g. `orvania-author-qa-disposable`.
- Use a unique database password. Do not reuse production credentials.
- Never commit project passwords, API keys, Auth passwords, or connection strings.
- Never use a service-role or secret API key in browser code or the GitHub test workflow.
- Use synthetic records only: two test authors, two test Auth users, dummy catalogue books, and a deliberately seeded dummy legacy Storage object.
- Do not upload real manuscripts, author documents, personal data, or production exports.
- Do not enable manuscript uploads on the production site as part of this test.

## Dashboard setup checklist

1. Sign in at https://supabase.com/dashboard.
2. Check the organization/project selector and confirm whether a free project slot is available. The documented limit is two active Free projects across organizations where the user is Owner or Administrator.
3. Create a new project in a Free-plan organization. Suggested name: `orvania-author-qa-disposable`.
4. Set a unique database password and store it in a password manager. Do not send it in chat or add it to GitHub.
5. Wait for project provisioning to finish.
6. Record the new project reference and URL privately. Confirm the reference is NOT `oorbdbpjfzypqhvjimfy`.
7. Do not run SQL yet. For a blank disposable project, the eventual reviewed plan must start with `supabase-schema.sql` (baseline `admin_users`, `authors`, `books` and RLS), then consider the author-account migration, the manuscript-storage foundation immediately followed by the legacy-client-lockdown migration, and the Admin-only DELETE migration. This is only a proposed disposable test subset, not approval to execute it. The quarantine-first metadata migration is explicitly DRAFT ONLY / MUST NOT be applied; the cross-row integrity draft depends on it and MUST NOT be applied either. Keep both excluded until replaced by reviewed, testable migrations. No migration should be run until its exact SQL, prerequisites, transaction boundaries and rollback implications are independently reviewed and the owner explicitly approves the disposable run. Never run these scripts in production.
8. Create four separate synthetic Auth users: Author A, Author B, Editor, and Admin. Create two matching author profiles and active mappings for Author A and Author B.
9. In `public.admin_users`, grant the Editor test user role `editor` and the Admin test user role `admin`. Do not grant staff roles to either author test user.
10. Upload a harmless real test file (for example, `legacy-existing-object.txt`) into the private `orvania-manuscripts` bucket using the Supabase Dashboard Storage UI or a trusted one-off server-side process. Do not fabricate only a `storage.objects` metadata row with SQL: the underlying object bytes must exist. Record the exact object path and independently confirm the object is present before the live run; a missing-object 404 is not proof of access denial.
11. Run the manually gated workflow only after the disposable project is confirmed, all four identities and fixtures exist, and the workflow is explicitly approved and available on the default branch.

## GitHub Environment configuration (later)

The manually dispatched workflow expects a dedicated GitHub Environment named `orvania-disposable-supabase` and these eleven Environment secrets:

- `ORVANIA_TEST_SUPABASE_URL`
- `ORVANIA_TEST_SUPABASE_ANON_KEY`
- `ORVANIA_TEST_AUTHOR_A_EMAIL`
- `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL`
- `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_EDITOR_EMAIL`
- `ORVANIA_TEST_EDITOR_PASSWORD`
- `ORVANIA_TEST_ADMIN_EMAIL`
- `ORVANIA_TEST_ADMIN_PASSWORD`
- `ORVANIA_TEST_LEGACY_OBJECT_PATH`

Only a publishable/anon key is allowed. Never configure a service-role key, `sb_secret_` key, production project URL, or production credentials. Protect the environment with required reviewer approval where available. Do not paste secret values into issues, pull requests, source files, logs, or chat.

## Test and teardown policy

- First run migration-chain and RLS tests in the disposable project.
- Verify Author A cannot read or mutate Author B's mapping, books, project rows, or Storage objects, and vice versa.
- Verify anonymous restrictions; Editor mapping enumeration/provisioning denial and catalogue UPDATE-but-not-DELETE; Admin mapping access and Admin-only DELETE.
- Capture evidence without passwords, tokens, or private keys.
- Keep the disposable project only while needed. After tests, export non-sensitive evidence, then pause or delete the disposable project from the dashboard after owner review. Never delete or pause production.

## Current status

- A separate disposable Supabase project has now been created by the owner; project reference is intentionally kept out of this public runbook. It has not yet received migrations, synthetic Auth users, or test fixtures.
- No migrations have been applied to any new project.
- No synthetic Auth users or records have been created.
- No GitHub Environment secrets have been configured.
- The live integration workflow has not been run.
- Production remains untouched; author manuscript uploads remain disabled.


## Expanded hosted role matrix — 16 December 2026

The live harness now requires four independent synthetic identities: Author A, Author B, Editor and Admin. It verifies:
- Editor and Admin Auth identities match their expected `admin_users.role` grants.
- Editor cannot enumerate or provision author-account mappings; Admin can view all synthetic mappings.
- Editor retains catalogue UPDATE but cannot DELETE temporary Authors/Books rows, even when using the authenticated PostgREST API.
- Admin can DELETE only the temporary QA rows created by this run; the harness attempts cleanup in a `finally` block.
- Author A/B isolation for private draft books and manuscript projects, including guessed cross-owner book IDs, plus anonymous legacy Storage restrictions are covered.

Never use a real staff or author account for these tests. The workflow still has not been run against a hosted disposable project.


### Private catalogue row isolation check — 16 December 2026

The live integration harness now creates two temporary private draft book rows through the synthetic Admin account, one for each author profile. It verifies through separate authenticated PostgREST sessions that Author A sees only Author A's draft, Author B sees only Author B's draft, and a guessed Author B book UUID returns no row to Author A. The harness deletes both temporary rows in a `finally` block. This is CI-checked test code only; hosted verification still requires the disposable project and protected Environment.
