# ORVANIA Manuscript Storage Foundation — Non-Production Test Plan

Status: draft validation procedure. No production database or Storage resources are changed by this document.

## Scope

Validate the additive migration `20261215_manuscript_storage_foundation.sql` only in a disposable Supabase project that contains the existing ORVANIA base schema and the approved `author_accounts` foundation migration.

This slice creates project/version metadata and a private bucket. It does **not** implement browser upload, malware scanning, document parsing, AI review, signed-download endpoints, deletion, or production readiness.

## Preconditions

- Use a disposable Supabase project; never run this test against production.
- Apply the author-account foundation migration first.
- Create two disposable Auth users mapped to two different author profiles; activate both mappings.
- Create one admin and one editor test identity.
- Confirm the Storage bucket `orvania-manuscripts` is private, has a 50 MiB upload limit, and has only the five allowlisted MIME types. If the bucket already existed, inspect it manually because the migration deliberately does not overwrite existing bucket settings.
- Use authenticated Supabase clients for each role. Do not use the SQL Editor/service role to simulate author access; elevated SQL access bypasses the RLS boundary being tested.

## Database isolation matrix

| Actor | Read own project/version | Read other author's rows | Create own project | Change own descriptive fields | Change status / edit version |
|---|---:|---:|---:|---:|---:|
| Anonymous | Deny | Deny | Deny | Deny | Deny |
| Author A | Allow | Deny | Allow | Allow | Deny |
| Author B | Allow | Deny | Allow | Allow | Deny |
| Editor | Deny | Deny | Deny | Deny | Deny |
| Admin | Deny by default in this slice | Deny by default | Deny | Deny | Deny |

The deliberately narrow admin/editor denial for manuscript content is intentional. Staff access requires a separately designed, purpose-limited, audited service workflow; a generic admin role must not automatically expose manuscripts.

## Required negative tests

1. Author A cannot insert a project using Author B's `author_id`.
2. Author A cannot insert a version against Author B's project.
3. Author A cannot insert a version with another user's `uploaded_by`.
4. Author A cannot insert a version with a storage path that does not match their auth UUID, project UUID, version UUID, and `original.<allowed extension>`.
5. Author A cannot update a version or delete a project/version through the client.
6. Author A cannot update project `status` because the column is not granted for client updates.
7. Suspended or invited mappings cannot read, create, or upload.
8. Anonymous and editor users cannot query manuscript tables or access the private bucket.
9. Guessing another author's project/version UUID or object path must not reveal metadata or object content.
10. A storage object without a matching version metadata row cannot be read through the bucket policy.

## Storage isolation matrix

- Author A uploads only to `{A-auth-uuid}/{A-project-uuid}/{new-version-uuid}/original.docx`.
- Author A can read only objects linked to A's own project and version metadata.
- Author B cannot list, read, download, overwrite, or delete A's object.
- Author A cannot upload into B's project path even if the UUID is known.
- No anonymous/public object URL can retrieve a manuscript.
- Expired signed URLs and cross-author signed URL attempts must fail once a separately reviewed signed-download flow exists.

## Operational tests still required before real manuscripts

- File signature validation, not MIME/extension alone.
- Malware scanning and quarantine; no parsing before a clean result.
- DOCX/ODT/PDF parser sandboxing, ZIP expansion limits, time/memory/page limits.
- SHA-256 calculated by a trusted upload/processing service; never trust a browser-supplied checksum.
- Retry and orphan-object cleanup for upload-success/metadata-failure cases.
- Backup, restore, retention, export, and deletion tests.
- Audit logging without manuscript text, passwords, tokens, or signed URLs.
- Per-author quotas and bounded processing jobs.

## Release gate

Do not add real manuscript upload controls or invite authors until the two-author database and Storage isolation tests pass in non-production, and malware scanning, backup, retention, and incident response are implemented. No migration, bucket creation, or production policy change is authorized by this draft.
