# ORVANIA Local Manuscript Job Ledger Prototype

**Status: local in-memory engineering prototype only. Not durable, not production-ready, and not connected to Supabase or real manuscript files.**

## Purpose

Exercise queue/ledger behavior deterministically before introducing a database-backed queue. The implementation is in `scripts/manuscript-job-ledger.mjs`; tests are in `tests/manuscript-job-ledger.test.mjs`.

## Supported behavior

- Server-supplied author mapping is mandatory at enqueue time; the future API must derive it from the authenticated session, never from a browser-supplied author ID.
- Idempotent enqueue using an operation-scoped idempotency key.
- Opaque queue envelope containing only `job_id` and `schema_version`.
- Atomic-in-process claim with a random lease token and bounded lease duration.
- Lease heartbeat, completion, permanent rejection, bounded retry, and dead-letter outcome.
- Expired lease reclamation and stale-worker commit rejection.
- Per-author active-job quota.
- Queue snapshots omit lease tokens.

## Local usage

```bash
npm run test:manuscript-job-ledger
```

The test suite uses an injected deterministic clock. It does not start worker processes or access files, network, Supabase, Storage, or credentials.

## Deliberate limitations

1. State exists only in process memory and disappears on restart.
2. JavaScript's single-process event loop is not a distributed lock or cross-process atomic claim.
3. No durable queue, PostgreSQL transaction, pgmq integration, worker identity authentication, or cryptographic attestation exists.
4. The prototype stores a server-provided author ID for quota accounting; it does not authenticate or authorize that identity.
5. No actual scan/extract/review job is executed by this ledger.
6. No AI review operation should be enqueued until explicit author consent, policy version, and revocation semantics are implemented.
7. The in-memory result object is test metadata only; never store extracted manuscript content or secrets in queue messages or logs.

## Promotion gates

Before a disposable Supabase implementation:
- Independently review job schema, unique idempotency constraints, transactional claim/lease RPC, lease fencing, retry scheduling, and dead-letter replay.
- Authenticate worker identities and grant only operation-specific permissions.
- Prove stale-worker fencing with concurrent integration tests.
- Test two authors, anonymous users, editor and admin roles against actual RLS and Storage policies.
- Keep scanner/parser isolated from queue administration and clean-bucket promotion.
- Add append-only audit events, quotas, retention, backups, and operational alerts.
- Obtain explicit owner approval before production migrations, deployments, real manuscript ingestion, or paid infrastructure.

This prototype is evidence of control-flow behavior only. It is not a claim of durable processing, distributed concurrency safety, or production security.
