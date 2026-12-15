# ORVANIA disposable Supabase live integration tests

This harness exercises real Supabase Auth, PostgREST RLS, and Storage API behavior. It is deliberately separate from the synthetic PostgreSQL CI fixture.

## Safety gate

- Run only against a newly created, disposable, non-production Supabase project.
- Never use the ORVANIA production project.
- The script rejects the known production project reference and requires `ORVANIA_DISPOSABLE_SUPABASE=true`.
- Use only a Supabase publishable key (`sb_publishable_...`) or legacy anon JWT whose decoded role is exactly `anon`, plus two dedicated synthetic author accounts. The harness rejects `sb_secret_...` keys and JWTs with any role other than `anon` before making network requests. Never use a service-role key.
- Do not put credentials in Git, source files, issue comments, or logs. Supply them through the local shell environment or a private CI secret store.
- The project must contain the reviewed draft migration chain and two distinct active `author_accounts` mappings to two distinct author profiles.
- The operator must independently confirm the exact `ORVANIA_LEGACY_OBJECT_PATH` exists before the run (for example, by checking the disposable project's Storage dashboard or trusted SQL). The anon-key harness cannot independently prove object existence when RLS hides the object; therefore a denied download alone is not proof that the seeded object existed.
- Apply migrations manually only in the disposable project, after review. The script does not apply migrations, create Auth users, seed mappings, or change Storage policies.
- The script creates one manuscript project under Author A and intentionally retains it for audit. It does not delete project data.
- The old `orvania-manuscripts` browser upload path must be disabled by the legacy-lockdown migration. Before running, seed one harmless test object in that bucket through trusted SQL and set its exact object path in `ORVANIA_LEGACY_OBJECT_PATH`.

## Environment variables

Required:
- `ORVANIA_DISPOSABLE_SUPABASE=true`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `AUTHOR_A_EMAIL`, `AUTHOR_A_PASSWORD`
- `AUTHOR_B_EMAIL`, `AUTHOR_B_PASSWORD`

Required:
- `ORVANIA_LEGACY_OBJECT_PATH`: a known object path pre-seeded by trusted SQL in the disposable legacy bucket. A known existing object is required so a missing-object response cannot be mistaken for an access-denial success.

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

Use real, provisioned test accounts instead of the example.invalid placeholders. Do not share passwords in chat.

## Coverage

- Both Auth accounts sign in independently.
- Each account can read only its own active author mapping.
- An author cannot change their own `author_id` mapping or set their own `account_status` to `suspended`; the mapping is re-read to confirm both values remain unchanged.
- Author A can create and read its own manuscript project.
- Author B and anonymous clients cannot read Author A's project.
- Author B cannot create a project under Author A's author profile.
- Authenticated and anonymous browser clients cannot upload to the disabled legacy manuscript bucket.
- A known, pre-seeded legacy object cannot be downloaded by either browser role.

## Limits and release gates

This does not test editor/admin authorization, suspended mappings, the future quarantine/clean buckets, worker credentials, malware scanning, parser isolation, signed upload sessions, signed downloads, backups, or production policy interactions. It is not production approval. Author uploads remain disabled until the complete quarantine-first control plane and worker pipeline are implemented and independently validated.
