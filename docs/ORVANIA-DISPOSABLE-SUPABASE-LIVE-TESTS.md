# ORVANIA disposable Supabase live integration tests

This harness exercises real Supabase Auth, PostgREST RLS, and Storage API behavior. It is deliberately separate from the synthetic PostgreSQL CI fixture.

## Safety gate

- Run only against the disposable project `amxedgyomoyylifblzxv` or another explicitly approved disposable project. Never use the ORVANIA production project.
- Both scripts require `ORVANIA_DISPOSABLE_SUPABASE=true` and reject the known production project reference.
- The live integration harness accepts only a Supabase publishable key (`sb_publishable_...`) or a legacy anon JWT whose decoded role is exactly `anon`. It rejects secret keys and JWTs with any role other than `anon`.
- The separate fixture seeder requires a Supabase secret API key (`sb_secret_...`) or a legacy JWT with role `service_role`. It is a trusted local-only setup utility; never run it in a browser, frontend, CI log, or production project.
- Never put credentials in Git, source files, issue comments, screenshots, or logs. Supply them through the local PowerShell environment only. Never paste keys or passwords into chat.
- The project must contain the applied and reviewed schema/migrations and two distinct active `author_accounts` mappings to two distinct synthetic author profiles.
- The fixture seeder creates one harmless text object in the legacy bucket through the trusted Supabase Storage API, verifies it with the privileged client, does not overwrite existing objects, and does not delete it.
- The anon-key integration harness checks that the exact object path exists indirectly by requiring the operator to seed and verify it first; a denied download alone cannot prove object existence when RLS hides the object.
- The live harness creates one manuscript project under Author A and intentionally retains it for audit. It does not delete project data or change policies.
- Author manuscript uploads remain disabled. Browser roles cannot INSERT manuscript-version metadata; only a trusted quarantine/scanning service may create immutable version rows after validating the actual object. This fixture is solely for verifying that anonymous and authenticated browser clients cannot access the legacy bucket.

## Environment variables

For the fixture seeder:
- `ORVANIA_DISPOSABLE_SUPABASE=true`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (local-only; secret API key or legacy service_role JWT)
- `ORVANIA_LEGACY_OBJECT_PATH` (for example `integration-test/legacy-existing-object.txt`)

For the live integration harness:
- `ORVANIA_DISPOSABLE_SUPABASE=true`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `AUTHOR_A_EMAIL`, `AUTHOR_A_PASSWORD`
- `AUTHOR_B_EMAIL`, `AUTHOR_B_PASSWORD`
- `ORVANIA_LEGACY_OBJECT_PATH` (the exact path successfully seeded above)

## Run on Windows PowerShell

Run from the repository root. First seed the harmless object using the trusted local helper. Retrieve the disposable project's secret key from Supabase Dashboard and paste it only into your local PowerShell session; do not share it.

```powershell
$env:ORVANIA_DISPOSABLE_SUPABASE = "true"
$env:SUPABASE_URL = "https://amxedgyomoyylifblzxv.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<disposable-project-secret-key>"
$env:ORVANIA_LEGACY_OBJECT_PATH = "integration-test/legacy-existing-object.txt"
npm run seed:supabase-legacy-fixture
Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY
```

After the seeder reports that the object was verified, configure the anon key and the two synthetic test-account credentials locally:

```powershell
$env:SUPABASE_ANON_KEY = "<public-anon-key>"
$env:AUTHOR_A_EMAIL = "author-a-test@orvania.invalid"
$env:AUTHOR_A_PASSWORD = "<Author-A-test-password>"
$env:AUTHOR_B_EMAIL = "author-b-test@orvania.invalid"
$env:AUTHOR_B_PASSWORD = "<Author-B-test-password>"
npm run test:supabase-live
```

Do not share passwords or keys in chat. Do not use the service-role key for the live integration harness. If the fixture path already exists, the seeder refuses to overwrite it; choose a new unused path under `integration-test/` and use that same path for the live test.

## GitHub Actions workflow (manual and protected)

The hosted workflow `.github/workflows/supabase-live-integration.yml` is manually dispatched and binds its job to the GitHub Environment named `orvania-disposable-supabase`. Configure that Environment before any hosted run:

1. Restrict deployment branches to `main` only.
2. Add at least one required reviewer and enable prevention of self-review where available.
3. Add the following as **Environment secrets** (not repository-wide secrets):
   - `ORVANIA_TEST_SUPABASE_URL`
   - `ORVANIA_TEST_SUPABASE_ANON_KEY`
   - `ORVANIA_TEST_AUTHOR_A_EMAIL`
   - `ORVANIA_TEST_AUTHOR_A_PASSWORD`
   - `ORVANIA_TEST_AUTHOR_B_EMAIL`
   - `ORVANIA_TEST_AUTHOR_B_PASSWORD`
   - `ORVANIA_TEST_LEGACY_OBJECT_PATH`
4. Confirm the URL resolves only to the explicitly approved disposable project and that the object path names a real, harmless fixture object already uploaded there.
5. Dispatch the workflow from `main` only after the migration subset, synthetic accounts, mappings, and fixture have been independently prepared and reviewed.

The workflow supplies the disposable opt-in itself and reads credentials only from the protected Environment. It does not apply migrations, create accounts, seed objects, alter policies, or deploy application code. A successful hosted test is not production approval. The GitHub Environment's reviewer and branch restrictions must be checked in repository Settings; source code cannot verify those settings.

## Coverage

- Both Auth accounts sign in independently.
- Each account can read only its own active author mapping.
- An author cannot change their own `author_id` mapping or set their own `account_status` to `suspended`; the mapping is re-read to confirm both values remain unchanged.
- Author A can create and read its own manuscript project.
- Author B and anonymous clients cannot read Author A's project.
- Author B cannot create a project under Author A's author profile.
- Neither Author A nor Author B can INSERT manuscript-version metadata, including forged cross-author rows; both can only read rows permitted by RLS.
- Authenticated and anonymous browser clients cannot upload to the disabled legacy manuscript bucket.
- A known, pre-seeded legacy object cannot be downloaded by either browser role; only HTTP 400/403 are accepted as access-denial results.

## Limits and release gates

This does not test editor/admin authorization, suspended mappings, future quarantine/clean buckets, worker credentials, malware scanning, parser isolation, signed upload sessions, signed downloads, backups, or production policy interactions. It is not production approval. Browser INSERT/UPDATE/DELETE on manuscript-version metadata remains disabled; only a trusted server-side quarantine/scanning service may create immutable version rows after object validation. Author uploads remain disabled until the complete quarantine-first control plane and worker pipeline are implemented and independently validated.
