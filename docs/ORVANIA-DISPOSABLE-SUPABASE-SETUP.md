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
7. In the new project's SQL Editor, apply the reviewed schema/migration chain only after confirming the files and order in this repository. Never run these scripts in production.
8. Create two synthetic Auth users (Author A and Author B), two matching author profiles, and their mappings. Add editor/admin test identities only if the complete RLS matrix is being executed.
9. Seed dummy book rows for both authors and a dummy object in the legacy bucket if the legacy-object denial test is to be run.
10. Run the manually gated workflow only after the disposable project is confirmed, all fixtures exist, and the workflow is explicitly approved and available on the default branch.

## GitHub Environment configuration (later)

The manually dispatched workflow expects a dedicated GitHub Environment named `orvania-disposable-supabase` and these seven Environment secrets:

- `ORVANIA_TEST_SUPABASE_URL`
- `ORVANIA_TEST_SUPABASE_ANON_KEY`
- `ORVANIA_TEST_AUTHOR_A_EMAIL`
- `ORVANIA_TEST_AUTHOR_A_PASSWORD`
- `ORVANIA_TEST_AUTHOR_B_EMAIL`
- `ORVANIA_TEST_AUTHOR_B_PASSWORD`
- `ORVANIA_TEST_LEGACY_OBJECT_PATH`

Only a publishable/anon key is allowed. Never configure a service-role key, `sb_secret_` key, production project URL, or production credentials. Protect the environment with required reviewer approval where available. Do not paste secret values into issues, pull requests, source files, logs, or chat.

## Test and teardown policy

- First run migration-chain and RLS tests in the disposable project.
- Verify Author A cannot read or mutate Author B's mapping, books, project rows, or Storage objects, and vice versa.
- Verify anonymous and editor restrictions, and admin-only mapping management.
- Capture evidence without passwords, tokens, or private keys.
- Keep the disposable project only while needed. After tests, export non-sensitive evidence, then pause or delete the disposable project from the dashboard after owner review. Never delete or pause production.

## Current status

- No disposable Supabase project has been created.
- No migrations have been applied to any new project.
- No synthetic Auth users or records have been created.
- No GitHub Environment secrets have been configured.
- The live integration workflow has not been run.
- Production remains untouched; author manuscript uploads remain disabled.
