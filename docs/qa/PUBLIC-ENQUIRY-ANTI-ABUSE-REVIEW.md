# Public Enquiry — Anti-Abuse Review and Safe Hardening Plan

Review date: 16 December 2026  
Reviewed code: `supabase/functions/public-enquiry/index.ts` and `supabase/functions/public-enquiry/validation.ts` on the PR #43 integration branch.  
Status: QA findings and implementation guidance; no runtime change in this document.

## Executive assessment

The current design already has several useful controls: an 8 KiB streaming body cap, strict JSON/content validation, an allowed-origin check, an HMAC-derived per-client rate-limit key, an atomic database rate-limit RPC, a honeypot, and fail-closed behavior when the IP trust gate or rate-limit backend is unavailable.

However, the ordering of the honeypot currently creates a measurable gap: a valid-looking request with a non-empty `website` honeypot field returns HTTP 202 before the trusted client IP is extracted and before the per-IP rate-limit RPC is called. The request is not stored, but it still invokes the Edge Function and bypasses the existing per-IP counter.

## Findings

| ID | Severity | Finding | Evidence / impact | Recommendation |
|---|---|---|---|---|
| EA-01 | P1 | Honeypot bypasses per-IP rate limiting | In `index.ts`, `validation.value.website` is checked and returns 202 before `trustedClientIp()` and `consume_public_enquiry_rate_limit`. Automated requests can repeatedly invoke the function without consuming the existing per-IP quota. | Move trusted-IP extraction and the atomic per-IP rate-limit check before the honeypot early return. Keep honeypot submissions unpersisted and return the same generic accepted response. Add regression tests proving honeypot requests consume quota but never insert an enquiry. |
| EA-02 | P1 | Per-IP throttling does not bound distributed traffic | A botnet or proxy pool can distribute requests across many client IPs. IP throttling is not a global service budget. | Keep per-IP limiting as one layer. Before adding a global cap, collect legitimate traffic and abuse baselines. Design an atomic global safety budget and an owner-controlled emergency intake switch only when a defensible threshold and operational response are agreed. |
| EA-03 | P1 | Client-IP provenance is a hard dependency | The handler trusts only a single `cf-connecting-ip` candidate and fails closed unless `CLIENT_IP_HEADER_TRUST_CONFIRMED=true`. That header's provenance has not been verified on the exact deployed route. | Keep the trust flag unset until PR #44's disposable exact-route probe passes for every production ingress path. Never use XFF as a fallback. |
| EA-04 | P2 | CORS / Origin allowlist is not caller authentication | The Origin check is useful for browser policy and reducing cross-site abuse, but non-browser clients can forge or omit Origin. It cannot replace rate limiting or bot controls. | Retain exact origin allowlisting, but do not describe it as authentication or an anti-bot boundary. Keep the server-side limits and validation. |
| EA-05 | P2 | No challenge-response bot control is currently integrated | A honeypot catches only some unsophisticated bots. There is no deployed CAPTCHA / proof-of-human step in this function. | Keep challenge-response as an optional future layer for suspicious traffic or after repeated failures. Do not select a vendor, add credentials, or make authors solve challenges on every submission without owner approval and accessibility review. |
| EA-06 | P2 | Abuse telemetry must avoid personal data | Rate-limit and operational failures need enough visibility to detect attacks, but raw IPs, email addresses, messages, authorization headers, and secrets should not be logged. | Use aggregate counters and bounded reason codes only; avoid raw IP/header/body logging. Define retention and alert thresholds before enabling live intake. |

## Recommended implementation order

1. **Fix EA-01 first:** move the existing trusted-IP and per-IP atomic rate-limit block ahead of the honeypot return. This preserves the existing threshold and storage contract; it does not invent a new global quota.
2. Add regression coverage:
   - a honeypot request consumes the same per-IP quota;
   - honeypot request is still never inserted;
   - repeated honeypot requests eventually receive the rate-limit response;
   - database/RPC errors remain fail-closed;
   - ordinary valid requests retain the existing success behavior.
3. Keep EA-03 blocked pending exact-route evidence from the dedicated disposable project described in PR #44. Do not enable the trust flag merely because unit tests pass.
4. Add aggregate-only operational metrics before live launch: accepted, honeypot, invalid, rate-limited, and backend-unavailable counts. No raw IP, PII, full request body, or secret values.
5. Reassess EA-02 only after observing expected legitimate submission volume and abuse patterns. A global cap can itself become a denial-of-service lever if set too low or implemented with a hot shared database row.
6. Consider an optional challenge-response layer only if evidence shows honeypot + per-IP throttling is insufficient. Vendor selection, credentials, privacy review, accessibility, and cost require owner approval.

## Why no arbitrary global cap is proposed now

A global fixed threshold without traffic data risks rejecting genuine author enquiries during a launch campaign, press mention, or successful promotion. A single shared counter can also become a high-contention database bottleneck. First collect privacy-preserving aggregate metrics and establish a legitimate traffic envelope; then define a bounded emergency budget, alerting, and reset behavior with explicit owner sign-off.

## Release gates

- Public form remains unconnected until the backend is verified in a dedicated disposable Supabase project.
- Keep `CLIENT_IP_HEADER_TRUST_CONFIRMED` unset until exact-route IP provenance is proven.
- No CAPTCHA vendor, paid service, project, credential, or external integration is selected or configured by this review.
- No migration, deployment, production data change, or live form activation is authorized by this document.
