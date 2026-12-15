# ORVANIA Manuscript Isolation Integration Test

## Safety

Run this harness ONLY against a disposable, non-production Supabase project. It creates a manuscript project and a small text object and intentionally retains them for audit. It does not delete data. Never point it at the live ORVANIA project.

The harness uses the Supabase public anon key plus two dedicated test-author email/password pairs. It does not require or accept a service-role key.

## Prerequisites

1. Create a disposable Supabase project.
2. Review and apply the draft author-account foundation migration, then the manuscript storage foundation migration, to that disposable project only.
3. Create two dedicated Supabase Auth users (Author A and Author B).
4. Provision two separate active author mappings through the intended admin process. Do not reuse real author accounts or real manuscript data.
5. Verify the `orvania-manuscripts` bucket is private and inspect all existing policies on `storage.objects`. PostgreSQL/Supabase permissive policies combine with OR, so an older broad policy can undermine a narrow policy.
6. Use test-only passwords and keep them out of source control.

## Install

From the repository root:

```bash
npm install
```

## Run on Windows PowerShell

Set the values only in the current local terminal session. Do not commit a .env file or paste credentials into GitHub issues/PRs.

```powershell
$env:ALLOW_DISPOSABLE_SUPABASE_TESTS = "true"
$env:SUPABASE_URL = "https://YOUR-DISPOSABLE-PROJECT.supabase.co"
$env:SUPABASE_ANON_KEY = "YOUR-DISPOSABLE-PROJECT-ANON-KEY"
$env:AUTHOR_A_EMAIL = "author-a-test@example.invalid"
$env:AUTHOR_A_PASSWORD = "TEST-ONLY-PASSWORD"
$env:AUTHOR_B_EMAIL = "author-b-test@example.invalid"
$env:AUTHOR_B_PASSWORD = "TEST-ONLY-PASSWORD"
npm run test:manuscript-isolation
```

Use the actual test-user email addresses and passwords created in the disposable project. The example domain is illustrative; it will not authenticate.

## Checks performed

- Two distinct authenticated users resolve to two distinct active author mappings.
- Author A can create and read a project linked to Author A.
- Author A can update descriptive project fields but cannot change workflow status or project ownership directly.
- Author B cannot read Author A's project or create a project under Author A's mapping.
- Author A can upload a small allowed text object to their own project.
- An uploaded object cannot be downloaded until matching version metadata exists.\n- Author A can append version metadata for that object and download their own object once the metadata is present.
- Authors cannot update or delete existing version metadata.
- Anonymous users and Author B cannot download Author A's object. Author B cannot read Author A's version metadata or upload into Author A's project path.

## Important limitations

- This is a two-author integration harness, not a complete security certification.
- It does not test editor/admin role behavior, rate limits, malware scanning, parser sandboxing, backup/restore, or production policy interactions.
- It must be run after both migrations are reviewed and applied in a disposable environment. A mocked Playwright pass cannot replace these checks.
- The test creates persistent records and an object. Discard the disposable Supabase project after evidence has been reviewed.
- A successful result does not authorize applying migrations to production or enabling manuscript uploads for authors.
