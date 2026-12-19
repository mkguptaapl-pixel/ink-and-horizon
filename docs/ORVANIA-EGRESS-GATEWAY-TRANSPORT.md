# ORVANIA Egress Gateway Transport — P2 Design

Status: design contract only. This document does not implement or claim network enforcement.

## 1. Security boundary

The browser workload is untrusted. It has no direct Internet route, no external DNS route, no UDP route, no host/container-runtime socket, and no route to control-plane, database, metadata or other tenant networks. Its only permitted network path is an authenticated, session-scoped egress gateway. The gateway is not an open proxy and accepts no arbitrary CONNECT, SOCKS, raw TCP or UDP requests.

The gateway is a separate trust boundary from the Owner API and worker control plane. Owner approval authorizes a bounded session policy; the gateway independently enforces each destination connection. The browser cannot choose or override session identity, allowlist, lease, resolver or policy version.

## 2. Transport contract

A gateway request is accepted only when all conditions hold:

1. The workload presents a short-lived, session-scoped capability bound to session ID, workload identity, lease generation, policy version and expiry.
2. The session is active and its lease has not expired or been revoked.
3. The requested scheme, canonical hostname and numeric port are permitted by the session policy. Baseline policy is HTTPS/TCP 443 only.
4. The hostname is not an IP literal, malformed IDN, local/internal name, wildcard or embedded-credential URL.
5. The gateway resolves the canonical hostname using its own trusted resolver. The browser-provided DNS result is never trusted.
6. Every A and AAAA answer is validated. Empty, malformed, mixed public/prohibited or otherwise ambiguous answer sets fail closed.
7. The gateway selects one validated numeric address and dials that numeric address directly. The dialer must not perform a second hostname lookup.
8. TLS uses the original canonical hostname for SNI and certificate hostname verification. Certificate verification must never be disabled.
9. The gateway records a privacy-minimized decision and enforces byte, duration, connection and concurrency budgets.

The validated dial plan is an input to the transport, not proof that a socket was pinned. The transport must make the numeric-address dial explicit and test it at the socket boundary.

## 3. Destination authorization

Authorization is per new connection, not per page or initial navigation. Re-evaluate policy for redirects, popups, frames, images, scripts, stylesheets, fetch/XHR, WebSockets and downloads. A prior authorization for host A never authorizes host B.

Baseline supported transport:
- HTTPS over TCP only.
- Explicit destination port allowlist; default 443.
- HTTP/1.1 and HTTP/2 only where the gateway implementation can enforce the same destination policy.
- WebSocket upgrade only over an already-authorized HTTPS origin and connection.
- No UDP, QUIC/HTTP3, STUN, arbitrary CONNECT tunnelling, SOCKS, raw sockets, external DNS, DoH or DoT bypass.

If a protocol cannot be mediated and tested, deny it. Do not silently fall back to direct networking.

## 4. DNS and socket pinning

- Resolve A and AAAA records at the gateway using a controlled resolver.
- Reject the complete set if any record is invalid, mismatched family, prohibited, special-purpose, private, loopback, link-local, multicast, documentation, transition/translation or metadata/internal destination.
- Maintain a reviewed IANA special-purpose registry policy and update cadence; static unit fixtures alone are insufficient for production.
- Pin the socket to one numeric address from the validated answer set. Never call a generic hostname dialer after validation.
- Preserve the canonical hostname separately for TLS SNI and certificate validation.
- Record the selected address and policy decision in restricted operational telemetry; do not expose it as page content.
- Revalidate on each new connection. Do not reuse a stale DNS authorization after TTL, lease or policy changes.

## 5. Capability and lease fencing

The gateway capability must be short-lived and audience-bound. It contains no reusable Owner credential or Supabase service-role key. Server-side state is authoritative for session, Agent, task, lease generation, allowed hosts/ports, policy version, quota and expiry.

Reject missing, expired, revoked, wrong-audience, wrong-session, stale-lease and wrong-policy capabilities. A heartbeat does not independently extend a session beyond the Owner-approved TTL. Stop, expiry, cancellation, crash or lease loss revokes the capability and closes active connections.

## 6. Fail-closed behavior

Deny connection when:
- resolver unavailable or returns an empty/partial/ambiguous result;
- any DNS answer fails address policy;
- destination hostname/port is not explicitly allowed;
- capability, lease or policy version is invalid;
- numeric-address socket pinning cannot be guaranteed;
- TLS certificate or hostname validation fails;
- gateway quota is exhausted;
- gateway policy or audit dependency is unavailable.

No fallback to browser-side DNS, direct egress, a public proxy, disabled TLS verification or a broader allowlist is permitted.

## 7. P2 implementation modules

Suggested separation:
- `gateway-capability.mjs`: capability verification and lease/policy binding (no secret logging).
- `gateway-destination-policy.mjs`: canonical hostname, scheme, port and per-connection authorization; reuse the existing policy library without duplicating address logic.
- `gateway-resolver.mjs`: trusted resolver adapter returning complete A/AAAA answer sets.
- `gateway-pinned-dialer.mjs`: explicit numeric-IP socket connection with original-host TLS identity.
- `gateway-http-transport.mjs`: HTTP/1.1 and/or HTTP/2 request mediation; redirects must re-enter destination authorization.
- `gateway-websocket.mjs`: constrained WebSocket upgrade path.
- `gateway-audit.mjs`: bounded privacy-minimized decisions and counters.
- `gateway-server.mjs`: lifecycle, limits, health and fail-closed startup.

Keep policy functions pure and unit-testable. Keep socket behavior behind injectable resolver/dialer/TLS adapters. No real network tests should target arbitrary Internet hosts in CI; use local controlled fixtures and test certificates.

## 8. P2 test matrix and exit criteria

| Area | Required test |
|---|---|
| Host/port | Exact allowlist, IDN normalization, credentials, IP literals, unauthorized schemes and ports |
| DNS | A-only, AAAA-only, dual-stack, empty, malformed, mixed public/private, resolver failure |
| Rebinding | Resolver changes between requests; each new connection re-resolves and revalidates; no second lookup between validation and dial |
| Pinning | Fake/instrumented dialer proves socket target is the selected numeric IP, not hostname |
| TLS | SNI and certificate verification use original hostname; wrong-host, expired and untrusted certificates fail |
| Redirects | Same-host and cross-host redirects; every hop independently authorized |
| Subresources | iframe, image, script, stylesheet, fetch/XHR and popup to denied host blocked |
| WebSockets | Allowed origin works; cross-host, wrong-port and unauthenticated upgrade blocked |
| Protocol bypass | UDP, QUIC, STUN, DoH/DoT, raw TCP and arbitrary CONNECT cannot bypass gateway |
| Resource controls | Header/body/response size, timeouts, concurrent sockets and bytes are bounded |
| Revocation | Stop, expiry, lease loss and policy change close active connections and reject new ones |
| Privacy | No cookies, authorization headers, query strings, page content or secrets in logs |

P2 is complete only when transport integration tests prove actual numeric-IP socket pinning and TLS identity, and every supported new-connection path re-enters authorization. Passing pure policy unit tests alone is not P2 completion.

## 9. Parallel work and integration gates

Parallel workstreams may implement (A) transport/pinning, (B) isolated network harness and infrastructure policy, and (C) backend/UI contract tests. They must share versioned interfaces for session capability, lease generation, policy version, host/port policy and audit decision. Do not integrate a workstream that weakens another's security boundary.

Integration sequence:
1. Freeze request/capability and dial-plan interfaces.
2. Run policy unit tests and transport adapter tests.
3. Run gateway tests in a disposable network namespace.
4. Verify direct egress and DNS bypass are blocked outside the browser process.
5. Run lease revocation and full teardown tests.
6. Obtain independent security review before staging.

## 10. Explicit blockers and non-goals

This design does not select a cloud provider, deploy a gateway, create a VM/container, mutate Supabase, or authorize production access. P2 implementation requires a Linux test runner or disposable VM with network namespace/firewall capabilities and a chosen transport stack. P3 requires evidence from the actual enforced network path; mocks cannot prove firewall behavior.
