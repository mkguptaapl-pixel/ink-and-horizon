# ORVANIA Author Enquiry Workflow — Deployment and Acceptance Guide

**Status:** Code prepared on the ORVANIA redesign pull request. Not deployed.  
**Production Supabase project:** `oorbdbpjfzypqhvjimfy` — protected; do not use for initial migration or test deployment.  
**Approved disposable test project:** `amxedgyomoyylifblzxv` — use this target first.

## What this workflow does

1. An author submits name, email, book title, publishing interest, optional project summary and affirmative privacy consent.
2. The website invokes the `submit-author-enquiry` Supabase Edge Function. The browser uses only the existing publishable key.
3. The function validates input, checks the website Origin, checks a hidden honeypot and applies hourly limits per salted IP/email hashes.
4. The function inserts a new row into `public.author_enquiries` using a server-side Supabase secret key. Raw IP/email values are not added to the rate-limit table.
5. Authenticated ORVANIA admin/editor users can view enquiries and change only the workflow status. They cannot use the public API to read enquiry records.

## Security boundaries

- The Edge Function is public by design because prospective authors are not signed in. Its Supabase function config sets `verify_jwt = false` to support the project's publishable-key format; the handler validates the `apikey` against Supabase's server-provided publishable-key list, then enforces exact Origin allow-listing, input validation, a honeypot and rate limits. This does not make the endpoint an authenticated user API. Supabase documents this key/JWT configuration in its [Edge Function authentication guide](https://supabase.com/docs/guides/functions/auth-headers).
- Never put `SUPABASE_SECRET_KEYS`, `SUPABASE_SERVICE_ROLE_KEY`, a database password or any other private secret in frontend code or GitHub files.
- The database migration revokes table access from `anon`, grants only staff SELECT and status-only UPDATE, and grants privileged database access to the server-side role only.
- No manuscript file upload is implemented. Do not ask authors to email their only manuscript copy.
- No email notification or automatic acknowledgement email is sent yet. The website displays success only after the database insert succeeds.
- Add a CAPTCHA/Turnstile integration before broad marketing or high-volume public use; the current controls are baseline anti-abuse measures, not a guarantee against sophisticated bots.

## Required pre-launch decisions

1. Confirm ORVANIA's legal operating name and privacy contact email/address.
2. Approve a data-retention/deletion period and the provider/data-location disclosures.
3. Have the privacy notice and author terms reviewed for the locations in which ORVANIA operates.
4. Confirm the enquiry destination and admin staff who will review and respond to new records.
5. Approve the exact public origin(s), normally `https://orvaniaglobal.com` and optionally `https://www.orvaniaglobal.com`.

## Test-project deployment sequence (must not be skipped)

1. Install the Supabase CLI on the development machine and authenticate privately.
2. Link only to the approved disposable project:
   `supabase link --project-ref amxedgyomoyylifblzxv`
3. Review the migration `supabase/migrations/20261218000100_author_enquiries.sql` before applying it to that disposable project.
4. Set Edge Function secrets in the disposable project:
   - `ORVANIA_ALLOWED_ORIGINS` — exact comma-separated test origin(s), no trailing slash.
   - `ORVANIA_RATE_LIMIT_SALT` — random private value of at least 32 characters. Never put it in Git.
   - Supabase supplies `SUPABASE_URL` and `SUPABASE_SECRET_KEYS` to hosted Edge Functions. For older projects the legacy `SUPABASE_SERVICE_ROLE_KEY` environment variable may be used.
5. Deploy only `submit-author-enquiry` to the disposable project and run the endpoint/UI acceptance tests.
6. Run `supabase/tests/author-enquiries-security.sql` in the disposable project's SQL Editor. Confirm signed-out users cannot SELECT or UPDATE `author_enquiries`; authorised admin/editor can SELECT and change status; other roles are denied.
7. Verify rate limiting, origin rejection, honeypot handling, invalid email, missing consent and success behaviour.
8. Only after written approval, plan a separate production migration and deployment. Do not change the project link to production as part of test setup.

## CLI command reference

Use commands only after verifying the active project reference in the Supabase Dashboard and CLI:

```powershell
supabase link --project-ref amxedgyomoyylifblzxv
supabase db push
supabase secrets set ORVANIA_ALLOWED_ORIGINS="https://orvaniaglobal.com"
supabase secrets set ORVANIA_RATE_LIMIT_SALT="<random-private-value>"
supabase functions deploy submit-author-enquiry
```

These commands are reference instructions, not an action performed by this pull request.

## Acceptance checklist

- [ ] Migration has been reviewed and applied only to the disposable project.
- [ ] `supabase/tests/author-enquiries-security.sql` completes without an exception in the disposable project.
- [ ] Edge Function deployed only to the disposable project.
- [ ] New enquiry is saved with status `new`.
- [ ] Invalid email, invalid type and missing consent are rejected.
- [ ] Unapproved Origin is rejected.
- [ ] Honeypot is accepted without saving a row.
- [ ] IP and email rate limits return HTTP 429 when exceeded.
- [ ] `anon` cannot read or update enquiry rows.
- [ ] Admin/editor can read enquiries and update status only.
- [ ] No service-role/secret key appears in frontend files, Git, or logs.
- [ ] Privacy contact, legal identity and retention terms are approved before production.
- [ ] Production launch has separate owner approval.
