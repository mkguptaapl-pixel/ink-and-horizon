# ORVANIA disposable Supabase live integration tests

This harness exercises real Supabase Auth, PostgREST RLS, and Storage API behavior. It is deliberately separate from the synthetic PostgreSQL CI fixture.

## Safety gate

- Run only against a newly created, disposable, non-production Supabase project.
- Never use the ORVANIA production project.
- The script rejects the known production project reference and requires `ORVANIA_DISPOSABLE_SUPABASE=true`.
- Use only a Supabase publishable key (`sb_publishable_...`) or legacy anon JWT whose decoded role is exactly `anon`, plus four separate synthetic Auth accounts: Author A, Author B, Editor and Admin. The harness rejects `sb_secret_...` keys and JWTs with any role other than `anon` before making network requests. Never use a service-role key.
- Do not put credentials in Git, source files, issue comments, or logs. Supply them through the local shell environment or a private CI secret store.
- The project must contain the baseline `supabase-schema.sql` plus only the separately reviewed and owner-approved disposable migration subset, four separate synthetic Auth users (Author A, Author B, Editor, Admin), and two distinct active `author_accounts` mappings to two distinct author profiles. Do not apply `20261216000100_quarantine_first_metadata_draft.sql` or its dependent `20261216000200_manuscript_cross_row_integrity_draft.sql`; both are explicitly excluded from hosted runs.
- The operator must independently confirm the exact `ORVANIA_LEGACY_OBJECT_PATH` refers to a real stored object before the run (for example, by checking the disposable project's Storage dashboard). Upload a harmless file through the Dashboard Storage UI or a trusted one-off server-side process; do not fabricate only a `storage.objects` metadata row with SQL, because the underlying object bytes must exist. The anon-key harness cannot independently prove object existence when RLS hides the object; therefore a denied download alone is not proof that the seeded object existed.
- Apply migrations manually only in the disposable project, after review. The script does not apply migrations, create Auth users, seed mappings, or change Storage policies.
- The script creates one manuscript project under Author A and intentionally retains it for audit. It does not delete project data.
- The old `orvania-manuscripts` browser upload path must be disabled by the legacy-lockdown migration. Before running, upload one harmless real test object to that bucket through the Supabase Dashboard Storage UI or a trusted one-off server-side process, then set its exact object path in `ORVANIA_LEGACY_OBJECT_PATH`.

## Environment variables

Required:
- `ORVANIA_DISPOSABLE_SUPABASE=true`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `AUTHOR_A_EMAIL`, `AUTHOR_A_PASSWORD`
- `AUTHOR_B_EMAIL`, `AUTHOR_B_PASSWORD`
- `EDITOR_EMAIL`, `EDITOR_PASSWORD`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`

Required:
- `ORVANIA_LEGACY_OBJECT_PATH`: the exact path of a real object uploaded to the disposable legacy bucket through the Dashboard Storage UI or a trusted one-off server-side process. The underlying object bytes must exist so a missing-object response cannot be mistaken for successful legacy-bucket access denial.

## Run on Windows PowerShell

From the repository root:

```powershell
$env:ORVANIA_DISPOSABLE_SUPABASE = "true"
$env:SUPABASE_URL = "https://YOUR-DISPOSABLE-PROJECT.supabase.co"
$env:SUPABASE_ANON_KEY = "<public-anon-key>"
$env:AUTHOR_A_EMAIL = "author-a-test@example.invalid"
$env:AUTHOR_A_PASSWORD = "<test-account-password>"
$env:AUTHOR_B_EMAIL = "author-b-test@example.invalid"
$env:AUTHOR_B_PASSWORD = "<test-account-password>"
$env:ORVANIA_LEGACY_OBJECT_PATH = "test-fixtures/legacy-existing-object.txt"
npm run test:supabase-live
```

Use four real, provisioned synthetic test accounts instead of the example.invalid placeholders. Do not share passwords in chat.

## Coverage

- All four Auth accounts sign in independently and resolve to four distinct Auth user IDs.
- Author A and Author B each have a distinct active author mapping; each can read only its own mapping.
- Editor has the `editor` staff grant and Admin has the `admin` staff grant.
- An author cannot change their own `author_id` mapping or set their own `account_status` to `suspended`; the mapping is re-read to confirm both values remain unchanged.
- Author A can create and read its own manuscript project.
- Author B and anonymous clients cannot read Author A's project.
- Author B cannot create a project under Author A's author profile.
- Authenticated and anonymous browser clients cannot upload to the disabled legacy manuscript bucket; the response must be an HTTP 400 or 403 policy-denial response.
- A known, pre-seeded legacy object cannot be downloaded by either browser role; the response must be an HTTP 400, 403, or 404 access-denial/hidden-object response.
- Storage denial assertions reject missing HTTP status (for example, DNS/TLS/timeouts), unexpected success, and server errors; these cannot be mistaken for a security pass.

## Limits and release gates

This does not test editor/admin authorization, suspended mappings, the future quarantine/clean buckets, worker credentials, malware scanning, parser isolation, signed upload sessions, signed downloads, backups, or production policy interactions. It is not production approval. Author uploads remain disabled until the complete quarantine-first control plane and worker pipeline are implemented and independently validated.

## Run through GitHub Actions (after prerequisite review)

The repository also contains a manually dispatched workflow at `.github/workflows/supabase-disposable-live.yml`. It is intentionally restricted to the `main` branch and requires the exact acknowledgement `I_CONFIRM_DISPOSABLE_ONLY`.

Before adding any secrets:

1. Use only the separately created disposable Supabase project; never reuse production or a project containing real author data.
2. Do not apply the full migration chain. The only proposed test subset is the baseline `supabase-schema.sql`, followed by the separately reviewed author-account migration, the manuscript-storage foundation immediately followed by the legacy-client-lockdown migration, and the Admin-only DELETE migration. This subset still requires explicit owner approval before execution. The quarantine-first metadata migration and its dependent cross-row integrity draft are prohibited from hosted runs. Provision four separate synthetic Auth users (Author A, Author B, Editor, Admin), two separate author profiles and active mappings for the authors, plus a harmless real object uploaded to the legacy bucket through the Dashboard Storage UI or a trusted one-off server-side process. Confirm the exact object path independently.
3. In GitHub, open **Settings → Environments** and create an environment named `orvania-disposable-supabase`.
4. Configure deployment branches to allow only `main`. Add a required reviewer and enable prevention of self-review where available. Do not proceed if the environment cannot be protected appropriately.
5. Add these eleven values as **Environment secrets** (not repository-wide secrets): `ORVANIA_TEST_SUPABASE_URL`, `ORVANIA_TEST_SUPABASE_ANON_KEY`, `ORVANIA_TEST_AUTHOR_A_EMAIL`, `ORVANIA_TEST_AUTHOR_A_PASSWORD`, `ORVANIA_TEST_AUTHOR_B_EMAIL`, `ORVANIA_TEST_AUTHOR_B_PASSWORD`, `ORVANIA_TEST_EDITOR_EMAIL`, `ORVANIA_TEST_EDITOR_PASSWORD`, `ORVANIA_TEST_ADMIN_EMAIL`, `ORVANIA_TEST_ADMIN_PASSWORD`, and `ORVANIA_TEST_LEGACY_OBJECT_PATH`.
6. The key must be a publishable key or legacy anon JWT with role `anon`. Never add a service-role or secret key.
7. After the prerequisite pull requests are reviewed and merged in dependency order, open **Actions → ORVANIA Disposable Supabase Live Validation → Run workflow**, select `main`, and choose `I_CONFIRM_DISPOSABLE_ONLY`. Review the environment deployment approval prompt before approving.

The workflow does not apply migrations, provision users, seed objects, or clean up test data. It only runs the live integration harness. The harness intentionally retains the test project row for audit. Storage denial checks require an HTTP response in the expected denial range; transport failures and HTTP 5xx responses fail the run rather than counting as access denial. Remove test accounts and the disposable project only through the operator's separately reviewed cleanup procedure after preserving the test evidence.

Do not configure secrets or dispatch this workflow until the dedicated disposable project and protected GitHub Environment are ready. No production migration or rollout is implied by a successful disposable test.

