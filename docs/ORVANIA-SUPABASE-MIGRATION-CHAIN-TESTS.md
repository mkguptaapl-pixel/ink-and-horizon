# ORVANIA disposable Supabase migration-chain and RLS tests

## Purpose
Run the actual draft author-account, manuscript project/version, quarantine metadata, and cross-row integrity migrations in order against an ephemeral PostgreSQL 17 fixture with minimal Supabase-compatible Auth and Storage schemas.

This provides SQL/RLS regression coverage without connecting to a Supabase project. The fixture is synthetic and does not reproduce every Supabase implementation detail.

## What the CI test covers
- Applies every SQL migration in the same filename order used by the Supabase migration runner. The quarantine metadata migration has a lower numeric version than the cross-row integrity migration, so its referenced tables exist before the composite constraints are added.
- Checks migration version prefixes are unique and rejects mixed-width versions where an 8-digit legacy version is a prefix of a longer version. This guards against ambiguous ordering in migration tooling while retaining the existing legacy filenames; any normalization of already-established migration history must be handled as a separately reviewed change.
- Tests active author mapping isolation, private book visibility, project ownership, project/version insertion, append-only version permissions, and Storage object visibility.
- Confirms Author A cannot read Author B's private project or upload under B's project path.
- Confirms suspended accounts cannot read/create projects.
- Confirms editor cannot enumerate or provision author mappings while an admin can read mappings.
- Executes cross-row ownership constraints through the full migration chain.

## Legacy Storage lockdown regression
The earlier `20261215000100_manuscript_storage_foundation.sql` draft creates a direct client upload policy on the legacy `orvania-manuscripts` bucket and uses `ON CONFLICT DO NOTHING` for bucket creation. The follow-up `20261216000000_disable_legacy_manuscript_client_storage.sql` migration:
- Forces the existing legacy bucket's `public` flag to false, including when the bucket row already existed.
- Adds a restrictive RLS policy for `anon` and `authenticated` that blocks all client operations on this bucket. Because restrictive policies are ANDed with permissive policies, a separate broad permissive policy cannot reopen access.
- Retains existing objects; it does not delete manuscripts or data.

The fixture deliberately starts with a public bucket and a broad permissive Storage policy, then verifies that the hardening migration blocks author reads and writes. This validates the SQL policy logic in the synthetic fixture, not every live Supabase Storage endpoint or project-specific policy.

## Scope limitations
- `auth.uid()` is a small test shim reading `request.jwt.claim.sub`; it is not Supabase JWT verification.
- Storage tables/functions are simplified test doubles; they do not prove every Supabase Storage API behavior or live-project policy.
- This does not validate production data, migration lock impact, backups, RLS behavior for every deployed role, worker identity, scanner efficacy, or Edge Function authorization.
- No real Supabase URL, key, credential, project, or author manuscript is used.

## Run locally
Use a disposable PostgreSQL 17 database only: `psql -v ON_ERROR_STOP=1 -f tests/supabase-migration-chain/run.sql`.

Never point this test at production. CI runs it automatically in an ephemeral service container.

## Upload enablement remains blocked
Even after this lockdown migration, manuscript uploads must remain disabled until a real server-authorized quarantine-first pipeline, verified JWT/control-plane authorization, malware scanning, safe parsing, clean promotion, ready-only downloads, quotas, audit, backup/retention, and disposable live-Supabase integration tests are complete.
