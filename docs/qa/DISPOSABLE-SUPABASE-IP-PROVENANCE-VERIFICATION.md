# Disposable Supabase Client-IP Provenance Verification

Status: operator runbook / release gate only. This document does not deploy a function, configure a Supabase project, or authorize enabling the public enquiry endpoint.

## Purpose

Prove which client-IP value reaches the public-enquiry Edge Function on each exact ingress route, and whether a caller can forge the value used for rate limiting. Unit tests and local PostgreSQL tests cannot prove gateway or proxy header provenance.

## Non-negotiable safety rules

- Use a newly provisioned, dedicated disposable Supabase project. Never use production or a project containing real author data.
- Do not create the project, enable paid services, change DNS, configure Cloudflare, or add secrets without explicit owner approval.
- Use a temporary echo-only probe function, not the real enquiry function. It must not write to Postgres, Storage, analytics, or durable logs.
- The probe must return only booleans / a small status code. Never return or log raw IP addresses, request headers, secrets, authorization values, or full request bodies.
- Use synthetic requests only. Do not submit real names, email addresses, book titles, or manuscript data.
- Give the probe a short-lived random access token, store it only as a disposable project secret and in the operator's local secret manager, then revoke it and delete the probe after testing.
- Do not set `CLIENT_IP_HEADER_TRUST_CONFIRMED=true` as part of this exercise. The production flag remains unset until results are reviewed and the exact deployed route is approved.

## Routes that must be tested independently

1. Direct Supabase project URL:
   `https://<disposable-project-ref>.supabase.co/functions/v1/<probe-name>`
2. Supabase custom API domain, if configured:
   `https://<disposable-api-domain>/functions/v1/<probe-name>`
3. The exact public website submission route, if it traverses an external Cloudflare zone, Worker, reverse proxy, or other gateway.

A result for one route must never be generalized to another. Record the hostname, path, proxy mode, date, project reference (non-secret), and deployed probe version for every test.

## Test fixture and expected source of truth

- Run the test client from a controlled network with a known public egress IP. Establish that address independently of request headers (for example, from the network operator's egress configuration or a separately trusted network diagnostic).
- Supply the expected egress IP to the disposable probe as a short-lived secret/environment setting. Do not put it in source control, command history, CI logs, or the probe response.
- The probe should parse the same single candidate header the production code intends to trust, validate it as exactly one IP address, and compare it in memory with the independently established expected egress IP.
- The response schema should contain only fields such as `candidatePresent`, `candidateValid`, `candidateMatchesExpectedEgress`, `spoofedCandidateRejected`, and `xffIgnored`. No raw address or header value may be returned.
- The probe must not silently substitute `X-Forwarded-For` when the candidate header is absent, malformed, or duplicated.

## Required request matrix

For each route, execute all cases from the same controlled client network:

| Case | Request input | Required outcome |
|---|---|---|
| Baseline | No caller-supplied forwarding headers | Candidate equals the independently known egress IP, or the route is explicitly classified unsupported / untrusted. |
| Forged candidate | Caller supplies a documentation/test IP in `CF-Connecting-IP` | The candidate must not become the forged value. If it does, the route fails. |
| Forged XFF | Caller supplies a fake first and later XFF entry | XFF must not influence the candidate or become a fallback. |
| Duplicate candidate | Caller supplies a comma-separated candidate value | Request is rejected or candidate is marked invalid; never choose one entry. |
| Malformed candidate | Caller supplies a malformed candidate | Candidate is invalid; no fallback. |
| IPv6 baseline | Repeat from a controlled IPv6 egress, where available | Correct normalized IPv6 match; otherwise document IPv6 as unsupported and block reliance on it. |
| Repeatability | Repeat baseline and forged-header cases several times | Same trust behavior across requests; no inconsistent gateway path. |

Where an external Cloudflare proxy is present, repeat the full matrix through the exact proxied hostname. A direct `.supabase.co` result does not prove custom-domain behavior.

## Interpretation and release decision

**PASS for a route** only when the independently established egress IP is consistently observed by the probe and caller-supplied forged candidate / XFF values cannot override it. The evidence must identify the exact route and deployed configuration.

**FAIL** if any forged value reaches the candidate, if the candidate is missing or masked, if behavior varies between requests, if the route cannot be reproduced, or if raw IP/header data is logged or persisted.

**INCONCLUSIVE** if the probe cannot independently establish the source egress, if a proxy path is not available for testing, or if the observed header semantics cannot be tied to the deployed route.

Do not convert INCONCLUSIVE into PASS based on documentation alone. Supabase's documented `sb-forwarded-for` feature is described for Auth IP forwarding using a secret API key; it is not, by itself, proof that an incoming Edge Function handler receives a trustworthy client IP. Verify the actual handler behavior on the exact route before relying on it.

If a route fails or is inconclusive, keep the public enquiry Edge Function fail-closed. Leave `CLIENT_IP_HEADER_TRUST_CONFIRMED` unset and do not connect the public form.

## Evidence record template

Record only non-sensitive metadata and boolean outcomes:

- Test date/time (UTC):
- Disposable project reference:
- Probe commit/version:
- Route hostname and path:
- Proxy topology / Cloudflare mode:
- Controlled client network identifier (non-sensitive label):
- IPv4 baseline: PASS / FAIL / INCONCLUSIVE
- IPv4 forged candidate: PASS / FAIL / INCONCLUSIVE
- XFF spoof/fallback: PASS / FAIL / INCONCLUSIVE
- Duplicate/malformed candidate: PASS / FAIL / INCONCLUSIVE
- IPv6 result (if tested):
- Raw IP/header values logged or persisted: NO (required)
- Probe deleted and temporary secret revoked: YES (required)
- Reviewer and decision:

## Cleanup

After evidence is reviewed, delete the temporary probe function, revoke its access token and expected-egress secret, remove any temporary test configuration, and confirm no test records or logs contain raw IP/header values. Keep only the sanitized evidence record. The disposable project itself should be retained or deleted only according to the owner's explicit instruction.

## Official references

- Supabase KB, Cloudflare proxying and masked client IPs (updated 4 Dec 2026): https://supabase.com/kb/troubleshooting/custom-domain-verification-fails-or-client-ips-are-masked-when-proxying-through-cloudflare-60688a
- Supabase Docs, Forward end-user IP addresses (updated 4 Dec 2026): https://supabase.com/docs/guides/auth/rate-limits/ip-forwarding
- Supabase Docs, Edge Functions: https://supabase.com/docs/guides/functions
