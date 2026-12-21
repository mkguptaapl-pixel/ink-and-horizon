# ORVANIA Phase 1 — Public Quote Enquiry Intake

## What is implemented

- Public author enquiry page: `/enquiry`.
- Home page, author navigation and publishing package page link to the enquiry form.
- Form accepts only eBook, audiobook or both.
- Required name, email, book title and privacy consent; optional project brief.
- No manuscript or file upload is accepted.
- Browser submits to the Supabase Edge Function `phase1-quote-enquiry`.
- Edge Function validates input, enforces exact origin allowlisting, limits JSON body size, silently rejects a filled honeypot and calls the private atomic rate-limit RPC.
- Enquiry records are inserted using the server-only service-role key. Anonymous/authenticated browser roles cannot access the table directly.
- Rate limiting allows five submissions per HMAC-keyed client digest in a 15-minute window; raw IP addresses are not stored.

## Required configuration

### Web app public environment

Set only the public project URL and publishable key in the web app environment:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are public browser configuration values. Never put a service-role key in `.env.local` for browser exposure or any `NEXT_PUBLIC_*` variable.

### Supabase Edge Function secrets

Set these as Edge Function secrets in the intended Supabase project:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` — server-only service role key.
- `RATE_LIMIT_HMAC_SECRET` — at least 32 random bytes; keep private and rotate through a reviewed process.
- `ALLOWED_ORIGINS` — exact comma-separated origins, for example `https://orvaniaglobal.com,https://www.orvaniaglobal.com`.

The function is configured with `verify_jwt = false` because it is a public enquiry endpoint. It still requires an exact allowed Origin and validates the payload; it never trusts a browser-provided amount or account role.

## Confidential manuscript policy

The public enquiry form intentionally does not accept manuscript or book-file attachments. Do not email or forward a PDF to ORVANIA staff or any external AI/conversion service as part of enquiry. After an author account and private upload workflow are implemented, the author may save a file in private ORVANIA storage. The file must remain access-controlled and may be read only through the ORVANIA website's protected reader/workspace. No public URL or reader-facing PDF download is permitted.

## Deployment gates

1. Apply the Phase 1 commercial migration only to a disposable Supabase project first.
2. Configure the Edge Function secrets only in that disposable project.
3. Deploy `phase1-quote-enquiry` to the disposable project and verify CORS, rate limits, validation errors, honeypot behavior and service-role-only insertion.
4. Verify that the deployed Supabase gateway supplies a trustworthy `x-forwarded-for` value. Do not rely on client-supplied forwarding headers if the gateway does not overwrite them.
5. Verify no service-role secret appears in browser bundles, network responses, source maps or CI logs.
6. Verify direct anonymous and authenticated REST access to quote requests and rate-limit tables is denied.
7. Approve privacy notice, retention/deletion schedule and support process before production activation.

## Not yet implemented

- No notification email is sent.
- No Admin dashboard for viewing enquiries or preparing quotations is included yet.
- No author account is automatically created from an enquiry.
- No manuscript upload or confidential file handling is enabled.
- No quote acceptance, invoice, payment or production action is triggered by this form.
- The Edge Function has not been deployed and the database migration has not been applied to a hosted project.

The form's success message means the Edge Function accepted the request, not that a quotation has been prepared or that a service contract exists.
