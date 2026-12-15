# ORVANIA Manuscript Cross-Row Integrity Review

**Status: draft migration and review note only. Not applied or SQL-tested.**

## Problem addressed

The quarantine-first metadata draft has separate foreign keys for project and version IDs. Separate foreign keys do not prove that a version belongs to the project named in the same row. Likewise, an upload session's owner user, project, and author mapping could be inconsistent unless the database enforces their relationship together.

A mismatched row could confuse future control-plane or worker code even when every individual referenced ID exists.

## Proposed database invariants

The draft migration `20261216000200_manuscript_cross_row_integrity_draft.sql` adds composite foreign-key targets and constraints so that:

1. An upload session's `owner_user_id` and `author_id` must be one actual `author_accounts` mapping.
2. The same `author_id` must own the referenced manuscript project.
3. The referenced version must belong to that exact project.
4. Audit events, artifacts, and processing jobs cannot pair a project with another project's version.
5. An audit event that references an upload session must match that session's exact project and version.
6. Existing upload-session author IDs are derived from the project row, never supplied by the browser. Any row that cannot be reconciled aborts the migration.

## Important limitations

- This is a proposed additive migration; no database has been changed.
- It assumes the preceding draft migrations and their table/column names are reviewed and applied in the stated order in a disposable Supabase project.
- It has not been parsed or executed by PostgreSQL/Supabase.
- It does not enforce active account status at request time; the control plane must still check `account_status = 'active'`.
- It does not provide JWT verification, RLS policies, upload URLs, Storage permissions, append-only audit enforcement, state-transition RPCs, worker grants, or malware scanning.
- Composite foreign keys enforce relational consistency, not authorization by themselves.
- The unique constraints may require a lock and table scan; operational impact must be assessed before any production consideration.

## Required tests before acceptance

- A session with author A + user B must fail.
- A session with project A + author B must fail.
- A session with project A + version B must fail.
- An event with project A + version B must fail.
- An event with a session for a different project/version must fail.
- An artifact or job with a mismatched project/version must fail.
- Valid author/project/version combinations must insert successfully.
- Migration must fail atomically when pre-existing draft rows cannot be backfilled or validated.

## Release gate

Keep this PR Draft. Run only against a disposable, isolated database after reviewing all prerequisite migrations. Do not merge, apply to production, enable uploads, or deploy without explicit owner approval.
