# PostgreSQL Worker Identity Integration Harness

**Disposable CI test only.** This harness creates temporary PostgreSQL roles and tables in the CI service database. It is not a Supabase migration and must never be run against a production project.

## What it tests
- Authenticated database principal is derived from PostgreSQL `session_user`, not a caller-supplied worker ID.
- Scanner worker roles can claim only scan jobs; parser capability is separate.
- Two independent PostgreSQL logins racing for one job result in exactly one live claim.
- Workers cannot directly read the job ledger tables.
- A worker cannot complete another worker's lease.
- Expired lease reclaim increments the fencing generation.
- Previous lease generation cannot complete after reclaim.
- Revoked worker identity is denied on its next claim.

## Run locally
Requires Docker or a disposable PostgreSQL 17 instance and `psql` installed. Use only a throwaway database:
```sh
docker run --rm --name orvania-worker-pg -e POSTGRES_PASSWORD=throwaway -p 5432:5432 -d postgres:17
PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD=throwaway bash tests/postgres-worker-gateway/run-tests.sh
```
The test roles use a fixed test-only password and must never be reused outside this disposable harness.

## Scope and limitations
- The harness uses a minimal isolated schema, not the ORVANIA production metadata tables or draft migrations.
- It validates PostgreSQL login identity and SECURITY DEFINER function privilege boundaries on PostgreSQL 17.
- It does not prove Supabase Auth/JWT behavior, Supabase pooler `session_user` semantics, Storage object capabilities, RLS integration, ClamAV/parser behavior, or production worker deployment.
- The SQL functions are test fixtures, not production RPCs. Production design must independently verify role ownership, connection pooling and grants in a disposable Supabase project.
- No production credentials, migrations, data, roles or infrastructure are touched.
