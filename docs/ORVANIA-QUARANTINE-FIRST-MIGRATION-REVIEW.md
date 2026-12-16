# ORVANIA Quarantine-First Metadata Migration Review Notes

**Status: draft for independent review only. Never apply this migration to production.**

## Files
- Migration draft: `supabase/migrations/20261216000100_quarantine_first_metadata_draft.sql`
- Related ADR: `docs/ADR-001-MANUSCRIPT-PROCESSING-RUNTIME.md`
- Control-plane contract: `docs/ORVANIA-MANUSCRIPT-CONTROL-PLANE-SECURITY-CONTRACT.md`

## What this draft does
Creates four metadata tables:
1. `manuscript_upload_sessions`: one upload session per version, server-generated quarantine object key, owner user, declared metadata, bounded size, expiry and session state.
2. `manuscript_processing_events`: bounded JSON audit event metadata.
3. `manuscript_artifacts`: metadata for immutable clean originals and derived artifacts with SHA-256.
4. `manuscript_processing_jobs`: durable job ledger fields, idempotency key, retry budget, lease owner/expiry and monotonically increasing lease generation.

All four tables have RLS enabled and no browser policies. All privileges are revoked from PUBLIC, anon and authenticated. This intentionally means no browser or ordinary authenticated client can use them.

## What it deliberately does NOT do
- Does not create Storage buckets or Storage policies.
- Does not issue upload URLs or create upload sessions through an API.
- Does not provide queue claim, heartbeat, completion, retry or dead-letter RPC functions.
- Does not grant access to service_role, a worker identity or an Edge Function.
- Does not modify the earlier manuscript project/version schema or change processing_status.
- Does not make any manuscript downloadable or mark any version ready.
- Does not create triggers for append-only enforcement, updated_at, cross-table ownership consistency or state transitions.
- Does not replace the earlier unsafe direct-to-final-bucket draft migration yet.

## Critical review findings / open questions
1. **Dependency order:** the author-account and manuscript project/version migrations are drafts and must be independently reviewed first. Confirm exact table names, primary keys, FK behavior and migration ordering before this file can be treated as executable.
2. **Cross-row integrity:** project_id must match the project referenced by version_id, and owner_user_id must map to that project's active author. The draft does not enforce these relationships with composite foreign keys/triggers; the control plane must not rely on application checks alone for production.
3. **Upload object immutability:** the unique object key prevents reuse in this table but does not enforce Storage no-upsert or prevent an object being overwritten outside the database.
4. **Audit append-only:** RLS/grants currently deny browser access, but a future privileged role could update/delete events. Add database-level append-only enforcement and narrowly scoped insert/read interfaces before production.
5. **Artifact trust:** SHA-256 format validation does not prove the hash was computed by a trusted worker. Provenance fields are not worker attestations.
6. **Queue correctness:** lease_generation is a fencing counter field only. No atomic claim/heartbeat/complete RPC exists; do not run workers against this schema yet.
7. **Privilege model:** service_role bypasses RLS and is too broad for a general worker. Define separate control-plane and worker roles or a tightly scoped gateway after inspecting actual Supabase role/Edge Function capabilities. Do not place a service-role key in scanner/parser containers.
8. **Storage policy inventory:** existing permissive Storage policies combine with OR. Audit every policy in the actual disposable project before adding quarantine/clean bucket policies.
9. **State machine:** session/job state transitions are not enforced by triggers/RPCs yet. A future implementation must use expected-predecessor checks and idempotent transactions.
10. **Retention and cleanup:** no cleanup/delete job or retention policy is implemented. Do not delete originals or quarantine evidence without approved retention rules.

## Static review checklist
- Confirm transaction boundaries and SQL syntax using the project's actual Postgres version.
- Confirm referenced manuscript tables exist on the exact dependency branch.
- Confirm every constraint/index behaves as intended under duplicate/concurrent requests.
- Confirm RLS enabled + no policies yields denied access for anon/authenticated.
- Confirm grants are absent for PUBLIC, anon and authenticated.
- Test two author accounts, anonymous, editor and admin using real JWT-authenticated clients (not SQL Editor).
- Test duplicate session/version/job insertion and concurrent idempotency.
- Test expired/replayed sessions, missing Storage object and DB/outbox failure recovery.
- Test job lease fencing, stale completion rejection, retry exhaustion and dead-letter behavior once RPCs exist.
- Audit all Storage policies and test quarantine/clean isolation.

## Rollback approach for a disposable test project
Only after a reviewed disposable-project application, rollback may drop these four new tables in dependency order:
1. `manuscript_processing_jobs`
2. `manuscript_artifacts`
3. `manuscript_processing_events`
4. `manuscript_upload_sessions`

Do not run rollback in production or where any test evidence/data must be retained. This draft has no destructive statements and does not alter existing tables.

## Release gate
Keep author project creation and uploads disabled. Do not apply any migration to production, create production buckets, deploy Edge Functions/workers, or connect paid services without explicit owner approval.
