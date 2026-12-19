# ORVANIA Public Enquiry — Secure Intake Implementation

## Scope
This change adds a server-side public enquiry intake path. The Admin-only inbox UI and database access migration are implemented separately; see [ORVANIA Admin Author Enquiry Inbox](ORVANIA-ADMIN-ENQUIRY-INBOX.md). Neither the public homepage form nor notification email is connected, and the inbox migration/page are not deployed or applied to any hosted project.

## Request flow
1. Browser sends JSON to the `public-enquiry` Supabase Edge Function.
2. Function enforces an exact `ALLOWED_ORIGINS` allowlist, POST/OPTIONS only, JSON content type and an 8 KiB body limit.
3. Input is allowlisted and validated; privacy consent is mandatory.
4. Rate-limit identity extracts a candidate from the single `cf-connecting-ip` header and rejects missing, comma-separated or malformed values. It never falls back to caller-controlled `x-forwarded-for`. This header is not treated as a universal Supabase trust guarantee.
5. A keyed HMAC digest of that client IP is sent to the atomic database rate-limit RPC before the honeypot decision. Raw IP addresses are not stored. RPC failure or missing trusted client context fails closed.
6. The limit is five requests per client digest per 15-minute window. Honeypot submissions consume the same quota; once limited they receive 429. Allowed honeypot submissions receive the generic 202 response and are never inserted.
7. Only non-honeypot submissions that pass the quota are inserted as minimal enquiry records using the server-only service-role key.
8. Anonymous and authenticated browser roles have no table or RPC privileges. The service-role key must never be shipped to the browser.

**Hosted verification is mandatory and fail-closed by default:** `CLIENT_IP_HEADER_TRUST_CONFIRMED` must remain unset (or anything other than the exact string `true`) until an echo-only probe on the exact deployed function URL/route proves that a forged client-supplied `CF-Connecting-IP` is overwritten and the function receives the actual client address. Supabase's public documentation describes the Edge Function gateway but does not publish a universal spoof-proof header contract; a recent Supabase community discussion also notes that no official guarantee is documented. Test the default `<project-ref>.supabase.co` route separately from any custom domain or external Cloudflare proxy. Supabase's Dec 4, 2026 troubleshooting guidance warns that external Cloudflare orange-to-orange proxying masks the original client IP and describes enabling IP Address Forwarding with the `sb-forwarded-for` header using a secret key. Do not assume that header is available to this function until the exact integration is documented and tested. Do not log raw IPs during the probe. If trust cannot be demonstrated, leave the flag unset and intake returns 503.

Reference: [Supabase custom-domain / Cloudflare IP-forwarding guidance](https://supabase.com/kb/troubleshooting/custom-domain-verification-fails-or-client-ips-are-masked-when-proxying-through-cloudflare-60688a); [Supabase discussion on `cf-connecting-ip` guarantees](https://github.com/orgs/supabase/discussions/54958).

## Required Edge Function secrets
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (Edge Function secret only; never expose to browser or CI logs)
- `RATE_LIMIT_HMAC_SECRET` (random high-entropy secret; rotate through a reviewed deployment)
- `ALLOWED_ORIGINS` (comma-separated exact origins; production should include only approved canonical ORVANIA origins)
- `CLIENT_IP_HEADER_TRUST_CONFIRMED` (non-secret release gate; leave unset until the exact-route disposable spoofing probe passes; only then may it be set to the exact value `true`)

## Database and privacy
- `public.public_enquiries` stores author name, email, book title, selected publishing type, optional message, consent timestamp and workflow status.
- `public.public_enquiry_rate_limits` stores only HMAC digests and rolling counters, not raw IP addresses.
- No manuscript/file upload is accepted. The form must continue to warn users not to send unpublished manuscripts.
- A retention/deletion schedule and privacy-notice wording must be approved before production activation.
- Admin listing is implemented as a separate Admin-only page and migration; it is not deployed or applied.
- Provider-neutral email notification architecture is documented in [ORVANIA Email Notification Architecture](ORVANIA-EMAIL-NOTIFICATION-ARCHITECTURE.md). No provider is selected and no notification is sent.
- The inbox page currently loads the newest 500 rows and provides search/status filters over those loaded rows.

## Deployment gates
- Apply the migration only to a dedicated disposable Supabase project first.
- Configure Edge Function secrets in that project; never use production credentials for test runs.
- Verify CORS for canonical domain and any explicitly approved www redirect origin.
- Verify the exact hosted Edge Function route overwrites a forged `cf-connecting-ip` value with the real client IP; separately verify a caller-supplied `x-forwarded-for` cannot change the rate-limit identity. Keep `CLIENT_IP_HEADER_TRUST_CONFIRMED` unset until this passes. If an external Cloudflare proxy fronts a Supabase custom domain, first configure the documented Supabase IP Address Forwarding mechanism (`sb-forwarded-for` with its secret-key procedure); do not reuse the direct-route assumption.
- Test 400 validation failures, 403 unapproved origin, 405 wrong method, 413 oversized payload, 415 wrong content type, 429 rate limiting, 202 accepted, and 503 provider failure/client-context unavailable.
- Verify direct anon/authenticated INSERT/DELETE and rate-limit RPC calls are denied; verify only Admin SELECT and status-only UPDATE are allowed through RLS.
- Verify the service-role key is absent from all static assets and browser network responses.
- Only after these gates pass should the frontend be switched from the current clearly disclosed email-client handoff.

## Local tests
Run the pure validation suite with Deno:
```sh
deno test supabase/functions/public-enquiry/validation_test.ts
```

This is an implementation draft. No migration has been applied and no Edge Function has been deployed.
