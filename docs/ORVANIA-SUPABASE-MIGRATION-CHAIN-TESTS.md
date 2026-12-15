# ORVANIA disposable Supabase migration-chain and RLS tests

## Purpose
Run the actual draft author-account, manuscript project/version, quarantine metadata, and cross-row integrity migrations in order against an ephemeral PostgreSQL 17 fixture with minimal Supabase-compatible Auth and Storage schemas.

This provides SQL/RLS regression coverage without connecting to a Supabase project. The fixture is synthetic and does not reproduce every Supabase implementation detail.

## What the CI test covers
- Applies the current base schema and the four draft migrations in dependency order.
- Tests active author mapping isolation, private book visibility, project ownership, project/version insertion, append-only version permissions, and Storage object visibility.
- Confirms Author A cannot read Author B's private project or upload under B's project path.
- Confirms suspended accounts cannot read/create projects.
- Confirms editor cannot enumerate or provision author mappings while an admin can read mappings.
- Executes cross-row ownership constraints through the full migration chain.

## Known release blocker reproduced by this test
The older `20261215_manuscript_storage_foundation.sql` draft still creates a direct client upload policy on the legacy `orvania-manuscripts` bucket. A mapped active author can insert an object before a matching version metadata row exists. The select policy hides that unregistered object from author download, but it does not prevent direct upload into the legacy bucket.

The test records this behavior explicitly as a known limitation. A passing CI result does **not** mean manuscript uploads are safe or ready to enable. Before any author upload feature is enabled, the legacy direct-upload policy/bucket must be removed or rendered unusable in a reviewed migration, and a server-authorized quarantine-first flow must be implemented with verified object metadata, malware scanning, safe parsing, clean promotion, and ready-only downloads.

## Scope limitations
- `auth.uid()` is a small test shim reading `request.jwt.claim.sub`; it is not Supabase JWT verification.
- Storage tables/functions are simplified test doubles; they do not prove Supabase Storage API behavior or existing permissive policies in a live project.
- This does not validate production data, migration lock impact, backups, RLS behavior for every deployed role, worker identity, scanner efficacy, or Edge Function authorization.
- No real Supabase URL, key, credential, project, or author manuscript is used.

## Run locally
Use a disposable PostgreSQL 17 database only: `psql -v ON_ERROR_STOP=1 -f tests/supabase-migration-chain/run.sql`.

Never point this test at production. CI runs it automatically in an ephemeral service container.
