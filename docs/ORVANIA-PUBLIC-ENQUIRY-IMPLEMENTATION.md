# ORVANIA Public Enquiry — Secure Intake Implementation

## Scope
This change adds a server-side public enquiry intake path. The Admin-only inbox UI and database access migration are implemented separately; see [ORVANIA Admin Author Enquiry Inbox](ORVANIA-ADMIN-ENQUIRY-INBOX.md). Neither the public homepage form nor notification email is connected, and the inbox migration/page are not deployed or applied to any hosted project.

## Request flow
1. Browser sends JSON to the `public-enquiry` Supabase Edge Function.
2. Function enforces an exact `ALLOWED_ORIGINS` allowlist, POST/OPTIONS only, JSON content type and an 8 KiB body limit.
3. Input is allowlisted and validated; privacy consent is mandatory. A honeypot field silently accepts but does not persist bot submissions.
4. A keyed HMAC digest of the gateway-provided client IP is sent to an atomic database rate-limit RPC. Raw IP addresses are not stored.
5. Limit is five accepted requests per client digest per 15-minute window.
6. The Edge Function inserts a minimal enquiry record using the server-only service-role key.
7. Anonymous and authenticated browser roles have no table or RPC privileges. The service-role key must never be shipped to the browser.

## Required Edge Function secrets
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (Edge Function secret only; never expose to browser or CI logs)
- `RATE_LIMIT_HMAC_SECRET` (random high-entropy secret; rotate through a reviewed deployment)
- `ALLOWED_ORIGINS` (comma-separated exact origins; production should include only approved canonical ORVANIA origins)

## Database and privacy
- `public.public_enquiries` stores author name, email, book title, selected publishing type, optional message, consent timestamp and workflow status.
- `public.public_enquiry_rate_limits` stores only HMAC digests and rolling counters, not raw IP addresses.
- No manuscript/file upload is accepted. The form must continue to warn users not to send unpublished manuscripts.
- A retention/deletion schedule and privacy-notice wording must be approved before production activation.
- Admin listing is implemented as a separate Admin-only page and migration; it is not deployed or applied. Email/SMS notification delivery is not implemented.
- The inbox page currently loads the newest 500 rows and provides search/status filters over those loaded rows.

## Deployment gates
- Apply the migration only to a dedicated disposable Supabase project first.
- Configure Edge Function secrets in that project; never use production credentials for test runs.
- Verify CORS for canonical domain and any explicitly approved www redirect origin.
- Test 400 validation failures, 403 unapproved origin, 405 wrong method, 413 oversized payload, 415 wrong content type, 429 rate limiting, 202 accepted, and 503 provider failure.
- Verify direct anon/authenticated INSERT/DELETE and rate-limit RPC calls are denied; verify only Admin SELECT and status-only UPDATE are allowed through RLS.
- Verify the service-role key is absent from all static assets and browser network responses.
- Only after these gates pass should the frontend be switched from the current clearly disclosed email-client handoff.

## Local tests
Run the pure validation suite with Deno:
```sh
deno test supabase/functions/public-enquiry/validation_test.ts
```

This is an implementation draft. No migration has been applied and no Edge Function has been deployed.
