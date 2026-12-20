# ORVANIA PUBLISHING — Supabase Access Control Matrix

**Status:** Security design and source-level baseline only. This document does not certify the hosted Supabase project. No production database was queried or changed for this review.

## 1. Non-negotiable security controls

- Never place the Supabase `service_role` key in frontend code, HTML, browser storage, mobile bundles, public repositories, client logs or test artifacts. It bypasses RLS.
- Keep privileged credentials only in a trusted server-side secret store. Prefer user-scoped clients and least privilege.
- Enable and verify RLS on every private-data table. Review grants, policies, views, RPC/functions, triggers and Storage object policies; a table policy alone is not a complete review.
- Frontend checks are UX only. Database/API authorization must independently enforce every permission.
- Test using synthetic identities and records in a disposable hosted project. Never use production manuscripts, personal data or payment data for security tests.
- Keep manuscript upload disabled until quarantine, validation, malware scanning, isolated processing, authorized download, retention, audit and recovery are implemented and tested.

## 2. Current repository schema — source inspection

The inspected `supabase-schema.sql` defines exactly these three application tables:

| Table | Current columns/data | RLS in SQL file | Current policy behaviour |
|---|---|---|---|
| `admin_users` | Auth user UUID, role, created timestamp | Enabled | Authenticated user can SELECT only their own grant row. No self-service INSERT policy. |
| `authors` | Name, bio, public visibility flag, timestamps | Enabled | Anonymous/authenticated users can SELECT public profiles; Admin/Editor can read all and insert/update/delete. |
| `books` | Title, author reference, genre, draft/published status, timestamps | Enabled | Anonymous/authenticated users can SELECT published books; Admin/Editor can read all and insert/update/delete. |

**Important source finding:** `is_orvania_admin()` currently returns true for both `admin` and `editor`. The Authors/Books DELETE RLS policies use that predicate. Therefore an Editor may be able to DELETE through the database/API even though the Admin UI hides Delete controls for Editors. UI hiding is not enforcement. Draft PR #38 proposes an Admin-only DELETE correction; it has not been applied to production.

**Important scope limitation:** this baseline does not include author self-service identity mapping, orders, payments, royalties or manuscript tables. Do not infer that future private data is protected simply because the current three tables have RLS enabled.

## 3. Current role matrix — derived from checked-in SQL, not hosted verification

| Resource / operation | Anonymous | Signed-in non-staff | Editor | Admin |
|---|---|---|---|---|
| `admin_users` SELECT | Denied by policy | Own row only | Own row only | Own row only |
| `admin_users` INSERT/UPDATE/DELETE | No policy | No policy | No policy | No policy |
| Public authors SELECT | Public profiles only | Public profiles only | All authors via staff predicate | All authors via staff predicate |
| Authors INSERT/UPDATE | Denied | Denied | Allowed by current SQL policy | Allowed by current SQL policy |
| Authors DELETE | Denied | Denied | **Allowed by current SQL policy — P0 concern** | Allowed by current SQL policy |
| Published books SELECT | Published only | Published only | All books via staff predicate | All books via staff predicate |
| Books INSERT/UPDATE | Denied | Denied | Allowed by current SQL policy | Allowed by current SQL policy |
| Books DELETE | Denied | Denied | **Allowed by current SQL policy — P0 concern** | Allowed by current SQL policy |

The above matrix is a static reading of the repository SQL and grants. It is not proof of the actual hosted project's deployed schema, grants, RLS state or API behaviour.

## 4. Required target matrix for future private data

Apply this matrix when these domains are introduced. Exact policies must be designed against the final schema and business workflow before implementation.

| Data domain | Anonymous | Author | Editor / support staff | Admin | Trusted backend / webhook |
|---|---|---|---|---|---|
| Private author profile / contact details | Deny | Own record only | Minimum fields needed for assigned work; audited | Authorized business need; audited | Only required service operations |
| Manuscript metadata and files | Deny | Own manuscript only | Assigned manuscript only, explicit purpose and audit | Authorized operational access, audited | Quarantine/scan/promote/download pipeline only |
| Orders | Deny | Own orders read; create through validated workflow | Assigned support access only; no arbitrary reassignment | Authorized order management, audited | Create/update trusted system events |
| Payments / transaction references | Deny | Own payment status/read-only history | Masked status only when needed; no secrets | Restricted, audited access | Provider verification and state transitions |
| Royalties / payout details | Deny | Own statements only | Minimum support access; masked bank details | Restricted finance/admin access, audited | Reconciliation and verified payout events |
| Audit/security events | Deny | No access unless explicitly exposed as safe activity history | No general access | Restricted read | Append-only event writing |

**Default:** deny access until a specific role, row-ownership rule, field exposure and operation is approved. Never allow an Editor role to inherit all Admin permissions by convenience.

## 5. Required negative tests before release

Use at least two synthetic Author accounts (Author A and Author B), one Editor, one Admin and one anonymous client.

- Anonymous cannot read draft books, hidden author profiles, private author fields, orders, payment rows, royalties or manuscript metadata/files.
- Author A can read only A-owned private records. Changing a UUID, URL, filter, storage object path or request body to B's record must fail.
- Author A cannot update ownership, role, payment status, royalty amount, staff assignment, scan status or publication approval by altering a client request.
- Author B cannot read, update or delete A's private records.
- Editor cannot access unassigned private records or perform Admin-only destructive, payment, role-management or payout operations.
- Admin operations are least-privilege, logged and protected by explicit policies.
- Client-supplied payment success, webhook state, scan result or storage path is never trusted.
- Anonymous and authenticated clients cannot call privileged RPCs or access Storage objects outside the approved workflow.
- Confirm no RLS bypass through views, SECURITY DEFINER functions, RPCs, foreign-key joins, service endpoints or overly broad grants.
- Confirm `service_role` is absent from source, compiled bundles, repository history and browser network responses. Use a secret scanner and manual review; do not print secret values.

## 6. Evidence required to mark RLS verified

For every table/view/function/bucket, record:
1. Environment and project identifier (disposable project only for tests).
2. Exact migration/commit and schema snapshot.
3. RLS enabled state, grants, policy names and policy expressions.
4. Role/identity used for each test.
5. Expected versus actual result for allowed and denied operations.
6. Cross-owner/IDOR test results and Storage object-path tests.
7. CI run URL and logs, with all credentials and private data redacted.
8. Reviewer and date.

A mocked frontend test, local SQL test or screenshot of the RLS toggle is not sufficient to certify hosted RLS.

## 7. Release gates

- [ ] Confirm disposable hosted Supabase project exists and is isolated from production.
- [ ] Export/read-only inspect actual hosted schema, grants, RLS flags and policies.
- [ ] Resolve Admin-versus-Editor DELETE privilege before staff access expands.
- [ ] Add private-table policies and negative tests before introducing orders, payments, royalties or manuscripts.
- [ ] Complete secure manuscript upload lifecycle before enabling any upload UI or bucket.
- [ ] Run secret scanning on source, build output and repository history.
- [ ] Obtain explicit owner approval before production migrations, deployment, merge or live-data changes.

**Current result:** NOT VERIFIED for hosted Supabase. Production remains untouched.
