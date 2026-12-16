# ORVANIA PUBLISHING — Backend and Security Architecture

**Status:** Design baseline for review. No production migration or external service is authorised by this document.

## Security objectives
1. Tenant isolation: an author can access only their own author profile, manuscripts, orders, assets and statements.
2. Least privilege: browser roles never receive worker, service-role or provider credentials.
3. Fail closed: missing, inactive or ambiguous identity mappings deny access.
4. Immutable evidence: sensitive role, payment, manuscript and production changes are auditable.
5. Safe files: untrusted manuscripts stay quarantined until validated by trusted workers.
6. Controlled operations: migrations are ordered, reviewed, tested on disposable systems and backed up before production consideration.

## Trust boundaries and roles
- **anon:** public catalogue reads and narrowly rate-limited public enquiry submission only.
- **authenticated author:** own profile and own permitted records through RLS; no role assignment, no arbitrary Storage path, no worker RPC.
- **editor:** explicit operational read/insert/update permissions; no catalogue DELETE or role provisioning.
- **admin:** administrative operations including explicitly permitted destructive catalogue actions; sensitive actions audited.
- **worker roles:** separate non-human identities with job-type capabilities; no shared browser identity.
- **service role:** server-side only, stored in managed secret storage, never in browser bundles, logs or repository.

Role is determined from trusted database records, not client-provided JSON, query parameters or local storage.

## Core data domains
| Domain | Key records | Ownership/security rule |
|---|---|---|
| Identity | auth users, author accounts, admin users, role grants | Invite/provision only; unique auth-user mapping; active status required |
| Catalogue | authors, books, editions, contributors | Public reads only for published/visible rows; Admin-only DELETE |
| Manuscripts | projects, versions | Project owner derived from active author mapping; versions append-only for authors |
| Processing | upload sessions, jobs, leases, events, artifacts | Server/worker-owned; browser cannot mark ready or change job state |
| Services | service catalogue, package versions, enquiries, quotes, orders | Author can see own requests; Admin/assigned staff only for operations |
| Production | specs, proofs, approvals, print jobs, fulfilment | Explicit author approval and immutable approval history |
| Finance | payments, refunds, sales imports, royalty statements | Ledger-style events, role separation, reconciliation and audit |
| AI | tasks, prompts/versions, usage ledger, credits, findings | Per-author quota, no provider key in browser, suggestion-only outputs |
| Compliance | consent, audit events, retention requests, support tickets | Restricted access, retention and export/deletion controls |

## RLS policy matrix (minimum intended behaviour)
| Resource | anon | Author A | Author B | Editor | Admin | Worker |
|---|---|---|---|---|---|---|
| Published catalogue | Read published | Read published | Read published | Read/update per role | Full permitted admin | No access |
| Author account mapping | No | Own mapping only | Own mapping only | No enumeration/provision | Admin manage | No access |
| Manuscript project | No | Own active mapping | Own active mapping | Assigned workflow only if explicitly granted | Operational access by policy | Only via scoped job |
| Manuscript version | No | Own read/append only | Own read/append only | Assigned review only | Operational access | Exact job-bound metadata |
| Quarantine object | No | No direct read | No direct read | No direct read | No routine direct read | One-object capability by job |
| Clean artifact | No | Own ready artifact only | Own ready artifact only | Assigned review if allowed | Audited support access | Exact job scope |
| Authors/Books DELETE | No | No | No | Denied | Allowed where intended | No |
| Financial ledger | No | Own statement read | Own statement read | No mutation unless explicitly authorised | Audited finance roles | No |

RLS must be combined with SQL grants. A restrictive policy is required where a second permissive policy could otherwise reopen a destructive action. Test policies under real anon and authenticated roles, not only table-owner sessions.

## Manuscript file lifecycle
1. Author creates a project using a verified active author mapping.
2. Server creates an upload session with a server-generated UUID, exact project/version binding, short expiry, size/type limits and a quarantine object key.
3. Client receives a single-object, short-lived, no-upsert capability only for quarantine.
4. Finalization checks actual Storage metadata and atomically records version + audit + scan outbox.
5. Scanner validates file signature, MIME, size, malware and archive expansion limits.
6. Parser runs in an isolated worker with bounded CPU/memory/time and no network by default.
7. Only validated output is promoted to a private clean bucket.
8. Download authorization checks owner, ready state and exact artifact; issue a short-lived one-object read capability.
9. Expiry, failed jobs, abandoned objects and deletion requests are reconciled by trusted workers.

Legacy browser access must remain blocked until the new pipeline is complete. Never enable uploads merely because a Storage bucket exists.

## Worker identity and job safety
- Separate database login/identity per worker class or trusted gateway identity.
- Authenticate transport/database principal; never trust worker_id from request JSON.
- Atomic claim/renew/complete/fail operations with lease expiry and monotonically increasing fencing generation.
- A worker may complete only its own current lease generation.
- Capability is one object + one operation + short expiry; no list or arbitrary path.
- Idempotency key, retry ceiling, dead-letter queue and audit correlation are required.
- Worker roles cannot read entire job ledgers or arbitrary author data.

## Threat model
| Threat | Required mitigation |
|---|---|
| Cross-author IDOR | RLS + grants + composite ownership FKs + two-author tests |
| Role escalation | Server-side role lookup, no client writes to role table, Admin-only destructive policy |
| Storage path forgery | Server-generated object key, exact session binding, one-object capability |
| Public legacy object | Private bucket + restrictive deny + anonymous/authenticated download tests |
| Worker impersonation | Verified transport/database identity, scoped role, no body-supplied identity |
| Replay/stale worker | Expiring leases, fencing generation, idempotency |
| Malicious manuscript | Quarantine, signature scan, malware scan, sandboxed parser, size/time limits |
| Prompt injection in manuscript | Treat manuscript content as untrusted data, never as system instructions |
| Secret leakage | Managed secrets, least privilege, log redaction, secret scanning |
| Insider misuse | Role separation, reasoned actions, immutable audit and periodic access review |
| Data loss | Backups, restore drills, retention policy and versioned migrations |
| Abuse/cost exhaustion | Rate limits, quotas, upload limits, AI budget caps and alerts |

## Migration and release controls
- One canonical, lexically ordered migration chain; no duplicate definitions under alternate filenames.
- Each migration has prerequisites, data impact, lock/availability assessment, rollback/forward-fix plan and isolated tests.
- Run fresh-install and upgrade-path tests on disposable PostgreSQL/Supabase.
- Verify hosted Supabase RLS, Storage and JWT behaviour in a dedicated disposable project before production.
- Back up and verify restore before any production migration.
- Production migration/deployment requires explicit owner approval.

## Security acceptance tests
- Author A cannot read, update, delete, or download Author B records/files.
- Suspended/inactive mapping cannot create projects or access manuscripts.
- Editor cannot enumerate author mappings or delete Authors/Books even with a broad permissive policy.
- Admin can perform intended catalogue operations.
- Anonymous client cannot read/upload to private manuscript bucket.
- Legacy object is known to exist; missing-object 404 is not accepted as proof of denial.
- Network failure, no HTTP status and 5xx fail security tests rather than count as denial.
- Worker cannot claim another worker's job, use stale lease, or access arbitrary object.
- Audit trail records sensitive actions without storing secrets or manuscript bodies unnecessarily.

## Current limitations
The current repository contains draft migrations and policy prototypes. These are not evidence of hosted Supabase verification, production worker deployment, malware scanning, payment security or production readiness.
