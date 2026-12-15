# ORVANIA Manuscript Management UI Shell

## Purpose

This slice adds the first authenticated Manuscript Management surface to the author portal without enabling file transfer or depending on the not-yet-applied manuscript schema.

## Included

- An authenticated-only Manuscript Management panel.\n- A disabled project setup form with title, language, and genre fields.\n- Empty states for the private project list and per-project version history.
- Clear preparation status and explanation of why uploads are not enabled.
- Product expectations for project organisation, immutable version history, and author-approved AI review.
- Disabled project creation and upload controls; no project database query, file input, upload request, download link, or Storage client call.
- Playwright coverage for visibility after active author verification, hidden state for an unlinked account, disabled project creation, empty project/version states, and the absence of upload capability.

## Explicitly not included

- Active manuscript project CRUD or queries against `manuscript_projects`; the visible form is a non-functional preview only.
- File selection, upload, download, preview, or deletion.
- Storage bucket creation or migration execution.
- Malware scanning, file signature validation, parser execution, or AI manuscript processing.
- Sales, royalties, submission workflow, or admin/editor manuscript access.

## Release gate before enabling upload

1. Review and apply the draft migrations only to a disposable/non-production Supabase project.
2. Verify database RLS and Storage isolation using two real test authors, anonymous user, editor, and admin.
3. Inspect every existing Storage policy; permissive policies combine with OR and may broaden access.
4. Verify bucket privacy, MIME/size limits, object path constraints, and cleanup of failed uploads.
5. Implement trusted server-side checksum and file-signature validation.
6. Add malware quarantine/scanning and bounded, sandboxed document parsing.
7. Add audit events, quotas, backup/restore and retention controls.
8. Complete security and regression tests, then obtain explicit owner approval before any production migration or release.

## Validation status

The UI tests in this branch are mocked Playwright tests. They validate the front-end release gate only; they do not prove real Supabase RLS, Storage isolation, malware scanning, or production readiness.
