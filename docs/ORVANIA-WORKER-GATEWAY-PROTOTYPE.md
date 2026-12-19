# ORVANIA Worker Gateway Executable Policy Prototype

**Status: local adapter-driven prototype. Not a production authentication service.**

## Files
- `prototypes/worker-gateway/worker-gateway.mjs`
- `tests/worker-gateway.test.mjs`

## Run
```sh
node --test tests/worker-gateway.test.mjs
```

No external dependency, Supabase project, credential, network service or secret is required.

## What the prototype demonstrates
- A trusted authentication adapter supplies the worker principal; request body fields such as `worker_id` are ignored.
- Active/revoked worker registry and job-type capability checks.
- Claim, renew, complete and fail operations are bound to authenticated principal, lease generation and expiry.
- Object capabilities are issued only for the object binding returned by trusted job metadata; caller-supplied bucket/path values are ignored.
- Capability lifetime is bounded.
- Scanner, parser and AI job types are distinct.

## Important limitations
- Tests use fake authentication tokens, an in-memory registry and an in-memory job store. They do not validate passwords, JWT signatures, PostgreSQL roles, Supabase pooler identity, row-level security, Storage policies, or real signed URLs.
- The `authenticate`, `registry`, `jobs` and `issueObjectCapability` adapters are trust boundaries. Production implementations must authenticate from a verified transport/database principal and must not derive identity from request JSON.
- In production, the job store must perform atomic SQL lease/fencing checks; this JavaScript layer is not a substitute for database transactions.
- The object capability issuer must create one-object, one-operation, short-lived authorization and must not expose bucket listing or arbitrary object paths.
- Do not deploy this module as a public endpoint or connect it to production credentials.
