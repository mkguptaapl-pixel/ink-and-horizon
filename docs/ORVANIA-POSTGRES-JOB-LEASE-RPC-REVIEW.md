# ORVANIA PostgreSQL Job Lease RPC Review and Test Plan

**Status: inert SQL draft. No worker role, grant, API route or production execution is enabled.**

## Draft migration
`supabase/migrations/20261216_manuscript_job_lease_rpcs_draft.sql`

## Operations defined
- `orvania_claim_manuscript_job`: one eligible job selected with row locking and `SKIP LOCKED`; increments attempt and monotonically increasing lease generation.
- `orvania_renew_manuscript_job_lease`: renews only an unexpired lease held by the exact worker ID and generation.
- `orvania_complete_manuscript_job`: accepts completion only from the current unexpired lease holder and generation.
- `orvania_fail_manuscript_job`: transitions to retryable or dead-letter based on bounded attempt count; stores only a constrained error code.

All functions use SECURITY DEFINER and an empty fixed search_path with schema-qualified object references. EXECUTE is revoked from PUBLIC, anon and authenticated. No role is granted execution, including service_role. They are intentionally inert pending a separate worker-authentication design.

## Critical design limitations
1. The worker ID parameter is not authentication. Anyone who can execute the function could spoof it. Do not grant execution until a trusted gateway authenticates workers and maps them to a constrained database identity.
2. No automatic reaper currently moves an expired final-attempt lease to dead_letter. A job that loses its worker on its final allowed attempt can remain expired/leased until a reviewed reaper is added.
3. Claim audit event records the state as leased; the previous state is not currently preserved in the event row. Treat this as a draft audit-quality defect to fix before runtime use.
4. No queue payload or manuscript content is returned; the function returns only job/version/project IDs, type, attempt, generation and expiry. A worker must independently obtain a narrowly scoped file capability through a future gateway.
5. No per-worker job-type allowlist, concurrency quota, heartbeat rate limit or worker revocation mechanism is implemented.
6. SQL has not been run against PostgreSQL/Supabase. Function ownership, role semantics, extension availability, constraints and RLS behavior require disposable-project validation.
7. Functions do not advance manuscript processing state, promote files, compute hashes, create artifacts or mark a manuscript version ready.

## Required database tests
Use two independent DB sessions and dedicated test jobs in a disposable project:
- Concurrent claimers never receive the same live lease.
- Expired lease reclaim increments generation.
- Previous generation cannot renew, complete or fail after reclaim.
- Wrong worker ID cannot mutate a lease.
- Expired lease cannot renew or complete.
- Attempt count increments exactly once per successful claim.
- Retry delay bounds and max-attempt dead-letter transition.
- Job types remain isolated.
- No eligible job returns an empty result.
- Audit event is emitted exactly once for successful transitions.
- Browser roles cannot execute functions or read/write ledger tables.
- No function privilege is accidentally granted to service_role or other broad roles.
- Function search_path is empty and all object references are schema-qualified.

## Release gates
- Add and test an expired-final-attempt reaper with audit.
- Preserve previous state in claim audit.
- Define authenticated worker gateway and a dedicated least-privilege DB role; do not trust caller-supplied worker ID.
- Independently review SECURITY DEFINER ownership and role privileges.
- Apply only to disposable Supabase after all prerequisite migrations are reviewed.
- Execute concurrency/fencing tests with real separate sessions.
- Keep uploads disabled and do not apply to production without explicit owner approval.
