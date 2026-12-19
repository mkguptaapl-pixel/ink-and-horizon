# ORVANIA Phase 2 Security and Release Gates

**Status: engineering checklist — not production approval.**  
**Current decision: author manuscript creation and uploads remain disabled. No migration in this checklist is approved for production.**

This checklist separates passing repository tests from evidence that the real Supabase services enforce the intended controls. A successful synthetic PostgreSQL fixture or browser mock is necessary but not sufficient.

## 1. Current implementation boundary

| Capability | Current state | Release decision |
|---|---|---|
| Author sign-in UI | Implemented behind the Phase 2 branch | Keep behind review; no self-registration |
| Active author-to-Auth mapping | Draft migration and UI check exist | Must pass real Auth/PostgREST isolation tests |
| Author's published catalogue books | Author-scoped query implemented | Must verify against real RLS |
| Manuscript project/version schema | Draft migration and synthetic tests exist | Do not enable author project creation yet |
| Legacy manuscript bucket | Draft restrictive client-access lockdown exists | Must verify on a disposable Supabase project |
| Quarantine upload sessions | Metadata-only draft schema | Not an upload service |
| Scanner/parser workers | Local prototypes and architecture only | Not production processing |
| Clean artifacts/downloads | No complete trusted promotion/download path | Disabled |
| AI manuscript review | Specification only | Do not accept files or run AI review |
| Sales/royalties | No verified sales ledger integration | Do not display estimated figures as actual earnings |

## 2. Required migration sequence

The repository migration runner sorts numeric version prefixes. This is the filename order, **not an approved execution sequence**:

1. `20261215000000_author_accounts_foundation.sql`
2. `20261215000100_manuscript_storage_foundation.sql`
3. `20261216000000_disable_legacy_manuscript_client_storage.sql`
4. `20261216000100_quarantine_first_metadata_draft.sql` — **DRAFT ONLY; MUST NOT be applied**.
5. `20261216000200_manuscript_cross_row_integrity_draft.sql` — **depends on the prohibited draft above; MUST NOT be applied**.

Only the first three files are candidates for a separately reviewed disposable-only plan. Do not apply any of them until their dependencies, transaction boundaries, bucket prerequisites and rollback implications have been reviewed. The fourth and fifth files remain excluded from all hosted migration runs.

Before any disposable application:

- Review each migration against the exact current `supabase-schema.sql` and Supabase platform behavior.
- Confirm the target is a newly created disposable project with no real author data.
- Confirm the project is on a supported PostgreSQL version and required Supabase `auth` and `storage` objects exist.
- For any separately approved disposable-only subset, follow the reviewed execution plan exactly and retain the SQL/editor output and migration history. Never apply the two explicitly prohibited draft migrations.
- Stop on any warning, error, unexpected pre-existing object, or schema drift. Do not improvise a production repair.

The manuscript storage foundation contains historical owner-path policies and must never be run alone. The immediately following `20261216000000_disable_legacy_manuscript_client_storage.sql` migration reasserts the browser-role lockdown. Any disposable-only execution plan must apply these two in the reviewed order and validate the restrictive state immediately after the foundation transaction. The quarantine-first metadata migration is explicitly DRAFT ONLY and excluded; its dependent cross-row draft is excluded too. Keep author uploads disabled.

## 3. Mandatory real-service validation

Use a disposable Supabase project and two synthetic author accounts with separate author profiles. Run through the public Auth, PostgREST and Storage APIs using only a publishable/anon key.

| Test | Expected result | Evidence to retain |
|---|---|---|
| Author A signs in | Success | Redacted test report |
| Author B signs in | Success | Redacted test report |
| A reads own mapping | Exactly A's mapping | API response summary |
| A reads B's mapping | No row | API response summary |
| A changes own author_id/status | No change; reread unchanged | Before/after assertion |
| A reads own project | Allowed only when active | API assertion |
| A reads B's project | No row | API assertion |
| B creates project for A | Denied | API status and assertion |
| Editor enumerates mappings | No rows | API assertion |
| Admin reads mappings | Allowed | API assertion |
| Suspended author accesses workspace | Denied | API assertion |
| Anonymous reads legacy object | Denied for a confirmed existing object | HTTP status and seeded-object evidence |
| Authenticated author downloads legacy object | Denied for a confirmed existing object | HTTP status and seeded-object evidence |
| Anonymous/authenticated upload to legacy bucket | Denied | HTTP status |
| Existing legacy object after lockdown | Still retained; not publicly accessible | Pre/post object inventory |

A 404 alone is not proof of authorization denial unless the object was independently confirmed to exist before the test. Network failures, timeouts, missing status codes and HTTP 5xx responses are test failures, not security passes.

The expanded live harness now includes separate Author A, Author B, Editor and Admin identities. It checks Editor mapping enumeration/provisioning denial, Editor catalogue UPDATE but not DELETE, and Admin mapping access plus Admin-only deletion of temporary QA rows. It still does not validate the future quarantine/clean buckets, worker identity, signed upload sessions, malware scanning, parser isolation, signed downloads, backup restoration or production policy interactions. Record these as open release gates.

## 4. Required controls before accepting manuscript uploads

All of the following must be implemented and independently tested before an upload control is enabled:

- Server-verified Supabase JWT and active author mapping on every request.
- Server-generated opaque object keys; client filenames and paths are never authoritative.
- Short-lived, single-purpose upload authorization; no direct client write to the clean bucket.
- Quarantine bucket private by default, no public URLs, no browser listing/read.
- Upload size, MIME, extension and actual file-signature validation.
- Object immutability/no-upsert and replay protection.
- Malware scan and isolated parser execution with CPU, memory, time, archive expansion and output-size limits.
- Durable queue with atomic claims, lease expiry, fencing generations, retries, dead-letter handling and idempotency.
- Trusted worker identity and narrowly scoped capabilities; no service-role key in worker containers.
- Hash computed by trusted processing code and bound to immutable source object/version.
- Transactional state transitions and append-only audit events with actor, timestamp, correlation ID and reason.
- Clean artifact promotion only after all checks pass; author download only from an authorized ready artifact.
- Quotas, rate limits, abuse controls, monitoring, alerting and cost ceilings.
- Retention, deletion, backup and restore procedures tested without deleting evidence prematurely.
- Two-author negative tests, anonymous tests, editor/admin tests and concurrency/replay tests against real Supabase services.

## 5. Owner approval gates

These are separate decisions and must not be inferred from a general instruction to continue engineering:

1. **Review/merge:** each pull request, in dependency order.
2. **Disposable environment:** creation of a new Supabase project and synthetic test identities.
3. **Migration application:** explicit approval for applying reviewed migrations to the disposable project.
4. **Production migration:** separate explicit approval after disposable evidence and independent review.
5. **Production deployment/data changes:** separate explicit approval.
6. **Paid services/domains/third-party integrations:** separate explicit approval before any purchase or connection.

No credentials, passwords, service-role keys or recovery tokens should be pasted into chat, committed to Git, or included in test reports.

## 6. Evidence package required for sign-off

Keep a dated, redacted evidence package containing:

- Commit SHA and exact migration filenames applied.
- Supabase project reference confirmation that the environment is disposable (do not publish credentials).
- Migration history and sanitized SQL execution results.
- Auth/PostgREST/Storage test results for both authors, anonymous, editor and admin.
- Confirmed pre-existing legacy object evidence and post-lockdown denial results.
- CI run links and test reports.
- Open defects, exceptions, reviewer, owner decision and sign-off date.

A passing GitHub Actions run on synthetic PostgreSQL fixtures must be labelled **synthetic CI validation**. It must never be described as live Supabase validation or production security certification.

## 7. Current release decision

**Not production-ready for manuscript uploads.** Continue with review, test hardening and disposable-environment preparation only. Keep manuscript upload controls disabled, do not apply migrations to production, and do not merge protected pull requests without explicit owner approval.


## Four-role live test update — 16 December 2026

The disposable live test now requires separate synthetic Author A, Author B, Editor and Admin accounts. It exercises:
- private author mapping visibility and provisioning restrictions;
- Editor catalogue UPDATE allowed while Authors/Books DELETE is denied;
- Admin mapping access and Admin-only deletion of temporary test rows;
- Author A/B cross-owner isolation and anonymous legacy Storage denial.

This expands the test harness only. It does not certify any hosted Supabase project until the manually gated workflow has run successfully against a confirmed disposable project with independently verified seeded Storage object evidence.


## Private draft catalogue isolation addition — 16 December 2026

The live harness creates two disposable private draft book rows under the synthetic Author A and Author B profiles. It verifies each author sees only their own row and that Author A cannot retrieve Author B's row by guessed UUID. Both temporary rows are removed in a `finally` block. This complements the manuscript-project cross-owner test; it remains a harness assertion until run against the hosted disposable project.
