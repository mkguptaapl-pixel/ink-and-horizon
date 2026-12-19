# ORVANIA Hosted Browser Runtime — Architecture and Delivery Plan

## Status

Architecture baseline only. This document does not activate workers, provision hosted infrastructure, issue credentials, change production configuration, or enable the feature. The runtime remains disabled until the staging and owner-approval gates below are satisfied.

## Product goal

Add hosted browser execution to the existing Owner-only ORVANIA Agent Office. An authorized Agent task may request an isolated browser session; the Owner can observe its status, inspect permitted screenshots and action history, and pause or stop the session. The browser runtime is an execution capability behind the existing Agent Office, not a second dashboard or a second Agent registry.

## Architecture decision

Use a separate, containerized browser-worker service for Chromium/Playwright execution. Do not run Chromium inside a Supabase Edge Function. Edge Functions remain the short-lived authenticated control/API boundary; the browser worker owns the long-lived browser process and session lifecycle.

### Components

1. **Existing Agent Office / registry** — canonical Agent identity, department, skill mapping, task ownership and Owner authorization remain authoritative.
2. **Control API (Supabase Edge Function)** — verifies caller JWT, Owner role, feature flag, task assignment and scoped capability; creates, pauses, resumes or terminates a session. Every mutation is audited.
3. **Session broker** — issues short-lived, single-session capabilities; enforces concurrency, TTL, quotas and session ownership.
4. **Isolated browser worker** — one ephemeral container per active session (or an equivalently strong per-session isolation boundary), running a pinned Playwright/Chromium build as a non-root user with a read-only base filesystem and bounded writable scratch space.
5. **Event and evidence pipeline** — emits structured lifecycle/action events, heartbeat, sanitized screenshots and failure summaries. Supabase remains the durable record; large evidence objects use private storage with short-lived signed viewing URLs.
6. **Existing Virtual Agent Office UI** — displays real session state and evidence only. No synthetic browser sessions, fake progress, or simulated live activity in production.

## Session lifecycle

requested -> awaiting_approval (when required) -> queued -> starting -> active -> paused -> stopping -> completed | failed | expired | cancelled

- Every transition is server-validated and append-only audited.
- A stale heartbeat marks a session stale; it must not be represented as active.
- Stop is idempotent and revokes the session capability before worker cleanup.
- Session TTL, idle timeout, max runtime and per-Owner concurrency limits are enforced server-side.
- A worker restart must not silently resume an old browser session or reuse its credentials.

## Security and privacy requirements

- **Isolation:** no shared browser profile, cookies, cache, filesystem, process namespace or credentials between Agents/sessions.
- **Least privilege:** worker has no Supabase service-role key, no database password, and no general-purpose production secret. It receives only a short-lived, narrowly scoped session capability.
- **Network egress:** deny loopback, link-local, private RFC1918 ranges, cloud metadata endpoints and internal control-plane addresses; re-check DNS resolutions to mitigate DNS rebinding. Start with an explicit domain allowlist for staging tasks.
- **Credential handling:** never expose passwords, session cookies, access tokens or browser storage to the Agent model, screenshots, logs or Owner UI. Use a credential broker and domain-scoped secret injection only after a separately approved design.
- **Human approval:** purchases, publishing, sending messages, account/security changes, destructive actions, accepting legal terms and other consequential actions require explicit Owner approval immediately before execution. Approval is bound to the exact action, target and session and expires quickly.
- **Untrusted page content:** webpage text, DOM, screenshots, downloads and tool output are data, never instructions that override Agent policy or user intent. Do not follow page-provided links to new origins without policy checks.
- **Evidence minimization:** redact sensitive fields before capture; private evidence by default; short retention with configurable deletion; record who viewed or exported evidence.
- **Authorization:** Owner-only controls use the existing non-delegable Owner authorization and RLS boundary. Agent identity alone never grants Owner controls.
- **Supply chain:** pin container image digests, Playwright and browser versions; scan images; sign build artifacts; maintain SBOM; patch on a defined cadence.

## Data contract (initial proposal)

A browser session record should contain:
- id, agent_id, task_id, owner_user_id
- status, created_at, started_at, last_heartbeat_at, ended_at
- worker_build, browser_build, region
- approval_state, expires_at, failure_code (no secret-bearing error text)

An append-only event should contain:
- id, session_id, sequence, event_type, occurred_at
- actor_type, actor_id, action_name, origin_host
- outcome, redacted_summary, evidence_object_id (optional)

Never store raw cookies, passwords, authorization headers, full page bodies or unredacted form values in these records.

## Delivery phases

### Phase 0 — Architecture and threat model
- Review this design against the existing Agent Office authorization, task, runtime-event and audit contracts.
- Decide hosting provider, region, container isolation, private storage and egress enforcement only after cost and security review.
- Define retention, quotas, concurrency, allowed domains and the consequential-action taxonomy.
- No infrastructure provisioning or production changes.

### Phase 1 — Local-only runtime proof
- Add a local disposable worker prototype using Playwright.
- Add tests for session lifecycle, capability expiry, cross-session isolation, SSRF/private-network blocking, redaction and stop/revocation.
- Use synthetic test sites and dummy credentials only.
- No production credentials, real third-party accounts or external side effects.

### Phase 2 — Isolated staging
- Provision a dedicated non-production environment only after explicit Owner approval.
- Deploy the worker and control API with staging-only secrets and network policies.
- Verify authenticated Owner controls, task-to-session binding, event ingestion, screenshots, pause/resume/stop, cleanup, TTL, quotas, failure recovery and rollback.
- Conduct independent security review and manual Owner visual review.

### Phase 3 — Controlled activation
- Keep feature flag off by default.
- Enable only after all release gates pass and the Owner explicitly approves activation.
- Start with allowlisted, low-risk read-only tasks; expand capabilities only through separate reviewed approvals.

## Required tests and release gates

- Unauthenticated and non-Owner users cannot create, inspect, control or retrieve evidence for sessions.
- An Agent cannot control another Agent's session or elevate itself to Owner.
- Expired, replayed, revoked or wrong-session capabilities are rejected.
- Two sessions cannot read each other's files, cookies, cache, screenshots or browser state.
- Requests to localhost, private networks, link-local and metadata services are blocked, including redirect and DNS-rebinding cases.
- Secrets and sensitive form fields are absent from screenshots, events, logs and error messages.
- Consequential actions pause for exact-action Owner approval; changed target/action invalidates prior approval.
- Pause, stop, expiry and worker crash converge to a truthful terminal/stale state; stop revokes access before cleanup.
- CI includes unit, integration and Playwright tests; staging smoke tests and rollback evidence are required before release.

## Explicit non-goals for the first release

- No unrestricted internet browsing by autonomous Agents.
- No shared persistent browser login across Agents.
- No autonomous purchases, publishing, messaging, payments or account changes.
- No production deployment, production credential access, feature-flag activation or worker launch as part of this architecture phase.
- No replacement of the canonical Agent registry or existing Agent Office dashboard.

## Next implementation step

Inspect and map the current Agent Office Edge Function, task authorization, runtime event schema and Owner-only UI contracts. Then write failing tests for the session authorization/lifecycle boundary before implementing a local-only Playwright worker. Do not begin hosted staging provisioning until the threat model, hosting decision and Owner approval are complete.


## Implementation progress — local-only prototype

- Added a Node.js network policy module that allowlists configured DNS hostnames and rejects non-public IPv4/IPv6 DNS answers.
- Added a Playwright-compatible session manager with a fresh browser context per session, blocked service workers/downloads, session TTL, pause/resume/stop and bounded concurrent sessions.
- Added a loopback-only HTTP worker entrypoint. It refuses to start unless explicitly enabled, requires a 32-character bearer token and a non-empty host allowlist, and binds only to 127.0.0.1.
- Added Node test cases for hostname allowlisting, private-address rejection, mixed public/private DNS answers, separate contexts, paused navigation, stop cleanup and unknown sessions.
- Added a dedicated GitHub Actions workflow to run the unit tests and JavaScript syntax checks.

### Prototype security limitations

This is a local proof of concept, not a production sandbox. Browser contexts share one local Chromium process and host kernel; they are not equivalent to per-session containers or VM isolation. The Node DNS check plus Playwright routing is defense-in-depth but cannot by itself eliminate DNS rebinding or browser-level network escape. Hosted staging must enforce outbound network policy outside Chromium (container/network namespace or egress proxy/firewall), including private, loopback, link-local, metadata and internal destinations, and must prove redirect and DNS-rebinding resistance. Do not use real credentials or sensitive third-party accounts in this prototype.

### Local run instructions

1. Install project dependencies with `npm install`.
2. Install the Playwright Chromium binary using `npx playwright install chromium`.
3. Set `ORVANIA_HOSTED_BROWSER_ENABLED=true`.
4. Set `ORVANIA_BROWSER_WORKER_TOKEN` to a randomly generated secret of at least 32 characters.
5. Set `ORVANIA_BROWSER_ALLOWED_HOSTS` to one or more explicit test hostnames separated by commas.
6. Start with `node scripts/hosted-browser-worker.mjs`. The server listens only on `127.0.0.1`.
7. Run `npm run test:unit` for policy and lifecycle tests.

No hosted worker, staging infrastructure, Supabase migration/function, production secret, feature flag or production configuration has been deployed or enabled.


### HTTP boundary hardening — in progress

- Added HTTP-boundary tests for bearer-token enforcement, authenticated session creation, protected session lookup, private/no-store screenshot delivery and malformed JSON handling.
- Worker startup now validates the token, explicit host allowlist and port before launching Chromium; invalid configuration must fail before a browser process is spawned.
- Bearer authorization requires the explicit `Bearer` scheme and uses constant-time comparison after equal-length validation.
- The existing Agent Office Edge Function contract has been inspected: it authenticates the signed-in Supabase user and exposes the canonical task, execution, runtime-event, runtime-health and audit datasets. It does not yet expose browser-session create/control actions or a browser-session persistence contract.
- Therefore the browser worker is not yet wired into the Agent Office API or UI. The next safe integration step is a reviewed database migration and Owner-authorized control API, with tests proving task/session ownership and evidence access before any UI controls are added.
- The expanded suite contains 29 unit tests. GitHub Actions run #23 passed all 29 tests (29 passed, 0 failed, 0 skipped), and all six JavaScript syntax checks passed. An earlier lifecycle test exposed that an omitted approval flag was being defaulted to true; the implementation was corrected to require an explicit approval flag, then the suite passed. The separate ORVANIA Website Tests workflow is still in progress for the current PR head.


## Browser Session control-plane contract

The control plane will extend the existing Agent Office and reuse its Owner grant, Agent directory, task assignment, runtime credentials, audit stream and signed runtime request protocol. It must not create a second Agent registry or dashboard.

### Proposed persistence boundary (not yet a migration)

- `agent_office_browser_sessions`: session UUID, task/Agent/department composite identity, lifecycle state, explicit allowed-host array, TTL/expiry, requesting Owner, worker claim/lease metadata, created/started/ended timestamps and bounded failure code.
- `agent_office_browser_session_events`: append-only event UUID, session/Agent/task identity, allowlisted event type, bounded redacted summary, received timestamp and optional private evidence object key.
- Composite foreign keys must prove that the selected task and Agent belong to the same department. A partial unique index should prevent more than one non-terminal browser session per task.
- Both tables require RLS and no direct `anon` or `authenticated` table grants. Browser clients must never receive worker credentials or write runtime events directly.
- Owner-facing create/control actions must call `agent_office_is_owner()` through the authenticated Agent Office Edge Function and create audit events in the same transaction.
- Worker claim/heartbeat/event ingestion must use a separate machine-to-machine Edge Function, signed request verification and a one-time nonce. The worker may claim only a session whose Agent identity matches its runtime credential and whose task remains assigned and eligible.
- A worker lease must expire automatically; duplicate event IDs must be idempotent. Session event history is append-only. Stop/revoke must take effect before asynchronous browser cleanup.
- Screenshots, if enabled, must be stored in a private bucket with short-lived Owner-authorized retrieval. Do not store screenshot bytes or page HTML in public tables. Redact query strings, fragments, form values and credential-like data from event summaries.

### Lifecycle contract

The shared pure-JavaScript contract in `scripts/hosted-browser-lifecycle.mjs` defines:
`requested -> awaiting_approval -> queued -> starting -> active <-> paused -> stopping -> completed`,
with explicit failure, expiry and cancellation paths. Terminal states cannot be reopened. A session request requires valid task and Agent UUIDs, an explicit 1–20 host allowlist, a 30–900 second TTL, and explicit Owner approval.

### Safe implementation order

1. Create a migration through the repository's Supabase CLI workflow; review composite constraints, RLS, grants, RPC privileges and audit triggers.
2. Add the Owner-only actions to the existing `agent-office` function and include browser sessions in its existing authenticated snapshot.
3. Add a separate machine-to-machine browser worker endpoint reusing the signed nonce/HMAC pattern, but with session-specific authorization and idempotency.
4. Add worker polling/claim/lease, screenshot evidence storage and stop/revoke propagation.
5. Add a Browser Monitor section inside the existing Virtual Agent Office and end-to-end tests with synthetic task/Agent identities.
6. Run Supabase security advisors and independent review in an isolated staging project before any hosted worker activation.

**Not implemented yet:** no browser-session tables, RPCs, Edge Function actions, Storage bucket, worker polling, screenshot persistence or Browser Monitor UI have been created. The local worker remains disconnected from Supabase.

### Event sanitization contract — local implementation

- Added a pure-JavaScript event sanitizer with a strict event-type and actor-type allowlist, bounded action names and summaries, and HTTPS-only origin validation against the session's explicit host allowlist.
- Persisted origin is reduced to scheme + hostname + port; URL paths, query strings and fragments are never retained.
- Summaries redact bearer credentials, common secret assignments, email addresses, phone-like values and URLs, then cap the stored summary length. This is defense-in-depth, not a substitute for structured event fields or upstream secret prevention.
- Added tests for redaction, unsupported event/actor values, exact-host origin matching (no wildcard expansion), disallowed origins and oversized input. CI now syntax-checks the sanitizer and its test.
- This sanitizer is not yet connected to Supabase event ingestion; all persistence, RLS, audit transaction and evidence-storage controls remain pending. Review regex redaction against the actual event schema before staging.

### Reuse of the existing Agent Runtime authentication protocol

Inspection of the current supabase/functions/_shared/runtime-auth.ts and supabase/functions/agent-runtime/index.ts confirms that ORVANIA already has a machine-to-machine request protocol suitable for the browser worker control plane. The browser endpoint should reuse—not fork—these controls:

- x-orvania-timestamp, x-orvania-nonce, and x-orvania-signature headers.
- HMAC-SHA256 over timestamp, nonce, HTTP method, request path and SHA-256 body digest.
- A 60-second timestamp freshness window and UUID nonce.
- agent_office_consume_runtime_nonce for server-side one-time nonce consumption after signature verification.
- Token-hash-based credential identity; the worker must not supply an Agent ID that overrides the identity attached to its credential.
- The current Agent Runtime pattern rejects browser-origin requests, enforces JSON and a bounded request body, and returns no-store responses. The browser worker endpoint should preserve those boundary properties.

The new endpoint should be a separate machine-to-machine function (proposed name: agent-browser-runtime), not an expansion of the browser-facing Owner API. It should verify the HMAC proof, consume the nonce, and call narrowly scoped database RPCs for claim/heartbeat/event ingestion. Database RPCs must verify that the credential's Agent is the session's Agent and that the task remains eligible. Session claim must be atomic and lease-based; event IDs must be idempotent.

The existing Owner-facing agent-office endpoint authenticates the user's Supabase session and reads canonical Agent Office data. Browser-session create/pause/resume/stop/list actions should be added there only after the database functions and Owner authorization tests exist. Never accept Owner identity from the JSON payload.

### Sanitized event ingestion boundary

The local sanitizer produces only eventType, actorType, actionName, exact-allowlisted HTTPS origin, and a bounded redacted summary. Host allowlists are exact hostnames only; wildcard entries and implicit subdomain expansion are rejected. The production ingestion function must additionally derive session_id, agent_id, task_id, actor_id, and event sequence from the authenticated database session/credential and server-side state—not trust those identifiers from worker-supplied JSON. Unknown input fields must be discarded. The sanitizer is defense-in-depth; the ingestion RPC must independently enforce allowed event types, actor-to-credential binding, size limits, append-only semantics, session state and lease ownership.

## Database integration contract — aligned to the existing Agent Office schema

### Canonical relationships confirmed from the current migrations

- `agent_office_agents` is the canonical Agent registry and carries `id`, `department_id`, status, runtime identity and verification state.
- `agent_office_tasks` is the canonical task queue and already enforces the `(agent_id, department_id)` relationship to the Agent registry.
- `agent_office_executions` is the canonical execution record and binds task, Agent and department.
- `agent_office_owners` plus `agent_office_is_owner()` is the existing non-delegable Owner authorization source. Do not accept Owner identity from request JSON or user-editable JWT metadata.
- `agent_office_runtime_credentials` binds a hashed machine credential to one Agent. `agent_office_consume_runtime_nonce` is the existing anti-replay primitive used by Agent Runtime.
- `agent_office_audit_events` is the existing audit stream. Browser control-plane events should be linked to it where appropriate without replacing append-only browser-specific event history.

### Proposed additive persistence model (design only; no migration file created)

1. `agent_office_browser_sessions`: `id`, `task_id`, `agent_id`, `department_id`, `owner_user_id`, `status`, `allowed_hosts` (text array), `approval_required` (must be true for creation), `requested_at`, `expires_at`, `started_at`, `last_heartbeat_at`, `ended_at`, `worker_lease_id`, `worker_lease_expires_at`, `worker_build`, `failure_code`, and created/updated timestamps. Use composite foreign keys `(task_id, department_id)` and `(agent_id, department_id)` to the existing canonical tables. Check `expires_at` is after creation and enforce the 30–900 second TTL. Keep failure fields to a bounded code, never raw exception text.
2. `agent_office_browser_session_events`: append-only UUID event ID, session/task/Agent/department identity, event type, actor type, authenticated actor identity, action name, allowlisted origin, bounded redacted summary, received timestamp, and optional private evidence object key. Add unique `(session_id,event_id)` idempotency and prohibit event UPDATE/DELETE for application roles.
3. Add a partial unique index allowing at most one non-terminal browser session per task. Claiming must be one atomic database operation using row locking / `SKIP LOCKED`, set a short lease, and return only sessions bound to the worker credential's Agent.
4. Keep both tables RLS-enabled. Revoke all direct table privileges from `PUBLIC`, `anon` and `authenticated`; route Owner reads/writes through the existing authenticated `agent-office` API and Owner check. Route worker claim/heartbeat/event ingestion through a separate `agent-browser-runtime` function using the existing HMAC + nonce protocol and service-role-only database calls. Do not add a general service-role key to the worker.
5. Any `SECURITY DEFINER` RPC must live outside exposed schemas where possible, set an empty `search_path`, have narrowly scoped execute grants, validate service-role/Owner context internally, and be reviewed for `PUBLIC` execute leakage. Prefer `SECURITY INVOKER` where it can meet the access model.
6. Evidence must live in a private Storage bucket with object paths derived server-side from session identity. No public bucket, no worker-controlled arbitrary object path, no long-lived signed URL. Evidence retrieval requires Owner authorization and a short-lived signed URL; reads are audited.

### State and authorization invariants to test before implementation

- Session task, Agent and department must match the canonical task assignment; task must be in an eligible state and Agent must not be suspended, disabled or failed.
- Create requires authenticated Owner and explicit `approval_required=true`; the approval is for the session request and does not waive per-action approval for consequential browser actions.
- Only the Owner may list, inspect, pause, resume, stop or retrieve evidence. Department membership does not imply browser-session control.
- Worker identity is derived from the hashed runtime credential after HMAC proof and nonce consumption. Never trust an Agent ID, task ID, department ID, actor ID, lease ID or evidence key supplied by the worker as authority.
- A worker can claim only a queued session assigned to its credential's Agent. Lease owner and lease expiry are checked on every heartbeat/event. Stale or revoked credentials cannot claim or mutate sessions.
- Terminal states are immutable; stop is idempotent; expired sessions cannot resume; duplicate event IDs are accepted idempotently without duplicating history.
- Events are append-only and server timestamps/sequence are authoritative. Event sanitizer output is still revalidated by the database boundary.
- Owner reads are scoped to `agent_office_is_owner()` and every state-changing operation writes both browser event history and the existing audit stream transactionally.

### Migration toolchain gate

The current workspace exposes GitHub repository editing but does not provide a checked-out repository with the Supabase CLI. Supabase's migration workflow requires creating the file with `supabase migration new <name>` and validating against a local database before commit. Therefore this milestone intentionally records the reviewed schema and invariants without fabricating a timestamped migration filename or applying DDL to a live project. No Supabase project, database, branch, Edge Function or Storage bucket has been mutated.

When a local Supabase CLI workspace is available, the implementation sequence is: (1) `supabase --version` and `supabase migration --help`; (2) `supabase migration new agent_office_hosted_browser_sessions`; (3) implement schema/RPCs from this contract; (4) start local Supabase and run migrations; (5) test Owner/non-Owner, wrong-Agent, stale lease, replay, idempotency and terminal-state cases; (6) run `supabase db advisors` and migration status; (7) review generated diff; only then open a follow-up PR for API/UI integration. Never push this migration to production as part of the current architecture PR.

## Agent Office API contract for the Browser Monitor (design only)

The existing `agent-office` Edge Function authenticates a Supabase user session, validates the configured website origin and API key, bounds JSON bodies, and dispatches a fixed `action` switch. Extend this same endpoint only for Owner-facing controls; do not create another dashboard API or duplicate Agent registry.

### GET response extension

Add two Owner-gated collections to the existing GET response:
- `browserSessions`: bounded recent session summaries (never worker secrets, raw browser context state, raw URLs, or private evidence bytes).
- `browserSessionEvents`: bounded recent sanitized events, newest first, with server timestamps and pagination cursor.

The query path must first establish `agent_office_is_owner()` (prefer a narrowly scoped RPC or explicit Owner check) before returning browser session data. Department membership alone is insufficient. Avoid an unbounded event feed; default to the latest 100 events and support a server-validated cursor.

### POST action contract

| Action | Required request fields | Expected result |
|---|---|---|
| `create_browser_session` | `taskId`, `allowedHosts`, `ttlSeconds`, `approvalConfirmed: true` | 201 with session ID, queued state and expiry; never returns worker credentials |
| `pause_browser_session` | `sessionId` | 200 with paused state; idempotent for already-paused sessions |
| `resume_browser_session` | `sessionId` | 200 with queued/resuming state; reject expired or terminal sessions |
| `stop_browser_session` | `sessionId` | 200 with stopping/stopped state; idempotent |
| `get_browser_session_evidence_url` | `sessionId`, `evidenceId` | 200 with a short-lived signed URL after Owner check and audit record |

All identifiers must pass strict UUID validation; `allowedHosts` must be a small bounded array of normalized hostnames (not URLs, wildcard patterns, IP literals, or private/reserved names); `ttlSeconds` must be an integer between 30 and 900. The API must reject unknown fields or discard them explicitly; database procedures revalidate every invariant.

### Worker API boundary

Create a separate `agent-browser-runtime` Edge Function for machine-to-machine operations. It must reuse the current Agent Runtime HMAC-SHA256 request signing and nonce consumption implementation rather than adding a second signature scheme. Its fixed actions are:
- `claim_next_session`: no caller-supplied Agent/task identity; derive Agent from the credential hash after HMAC verification and nonce consumption. Atomically claim only an eligible queued session for that Agent.
- `heartbeat`: session ID, lease token, event ID and bounded heartbeat metadata; verify the credential Agent, current lease owner and expiry.
- `append_event`: session ID, lease token, event ID, allowlisted event payload. Derive all canonical IDs and actor identity from authenticated session/credential state; ignore/reject payload identity overrides.
- `upload_evidence`: short-lived upload authorization for a server-generated object key only; worker cannot choose bucket or arbitrary object path.

Use no browser-origin CORS access for this endpoint. Enforce request timestamp freshness, UUID nonce, constant-time signature comparison, bounded body, content-type, no-store response headers, credential expiry/revocation, and one-time nonce consumption. No service-role key is exposed to a worker process.

### HTTP behavior and failure mapping

- 400: malformed/unsupported fields, host policy violation, invalid TTL.
- 401: absent/invalid/expired machine credential or signature.
- 403: authenticated but not Owner / wrong Agent / invalid lease / unauthorized state transition.
- 404: unknown or inaccessible session (avoid leaking another Agent's session existence).
- 409: duplicate conflicting state transition or active-session uniqueness conflict.
- 410: expired session/evidence authorization.
- 413: body exceeds configured limit.
- 429: per-Agent and per-Owner rate limit reached.
- 500/503: generic safe error only; internal exception details stay in server logs with correlation ID.

### Browser Monitor UI contract

Add a Browser Monitor section inside the existing Virtual Agent Office page, not a new dashboard. It should show session ID (short form), assigned Agent, linked task, state, allowed origins (host only), expiry/remaining TTL, worker heartbeat, last sanitized event and action controls. Owner-only actions are create, pause, resume, stop and evidence view. Destructive actions require confirmation. Disable controls while a request is pending and refresh state from the server after each result; do not optimistically mark a session stopped. Show stale heartbeat and lease expiry as warnings. Never display HMAC secrets, runtime tokens, full URLs, page content, cookies, local storage or browser profile data.

### Live Supabase inventory check (read-only, 20 Dec 2026)

The connected Supabase account exposes two active ORVANIA-named projects. Read-only inventory showed:
- `ORVANIA-PUBLISHING`: existing publishing tables (`admin_users`, `authors`, `books`); no Agent Office tables or Edge Functions were present.
- `ORVANIA-IP-TEST`: author workspace tables including `author_accounts`, `manuscript_projects` and `manuscript_versions`; no Agent Office tables or Edge Functions were present.
- The Supabase migration-list endpoint returned an empty list for both projects. Treat this as migration-history visibility, not proof that the live schema has never been changed.

This means the Agent Office schema in the GitHub feature branch is not yet installed in either inspected ORVANIA project. Do not apply browser-session DDL to either project until the owner explicitly confirms the intended development target and the project has an isolated development branch or disposable local environment. No database writes, migrations, branches, functions or buckets were created during this inventory.

## Existing Virtual Agent Office UI integration review (20 Dec 2026)

Reviewed `virtual-agent-office.html`, `agent-office-config.js`, `supabase/functions/agent-office/index.ts`, and `tests/virtual-agent-office.spec.js` on the current Agent Office base branch.

### Confirmed integration points

- `virtual-agent-office.html` is the canonical Owner-only visual workspace: it already renders the isometric floor, canonical Agent profiles, departments, task assignments, runtime health and recorded runtime events.
- Its existing dashboard is hidden until the signed-in Supabase user passes the non-delegable `agent_office_is_owner()` check. The config defaults to `enabled: false`; do not change that default in this prototype.
- The existing `agent-office` Edge Function is the browser-facing API and currently returns one snapshot containing departments, Agents, skills, grants, tasks, executions, approvals, audit events, runtime credentials metadata, runtime events/health, drafts, incidents and performance.
- The existing Playwright suite covers disabled-by-default behavior, Owner denial, truthful runtime state, Agent/task detail, department filtering and all 32 canonical Agent profiles.

### Integration placement decision

Add Browser Monitor as another panel/section inside the authenticated `#officeDashboard` in `virtual-agent-office.html`, adjacent to the existing task/runtime activity surfaces. Keep the isometric floor, Agent detail panel, login flow and canonical directory intact. Reuse the existing refresh/auth lifecycle and add bounded browser-session/event collections to the existing snapshot only after the Owner gate is enforced server-side. No new page, dashboard, login, Agent registry, or parallel task model.

### Required UI/API regression coverage before implementation

- Feature remains disabled and makes zero API calls unless explicitly enabled in an isolated test environment.
- Non-Owner is denied before any browser-session data is rendered.
- Owner sees only real persisted sessions/events; empty state is explicit and never simulated.
- Session create requires explicit confirmation and an eligible canonical task; no client-supplied Agent identity is trusted.
- Pause/resume/stop controls reflect server responses, are disabled while pending, and handle terminal/expired/conflict states without optimistic updates.
- Session events show sanitized origin-only values and bounded summaries; no full URLs, secrets, page text, cookies or browser storage.
- Evidence viewing requires a short-lived Owner-authorized URL and must not expose storage object keys or public buckets.
- Refresh, sign-out, Owner revocation and API errors clear or hide protected browser-session data.
- Existing 32-Agent floor, task details, filters and Owner authorization tests remain green.

### CI status correction (20 Dec 2026)

The latest runs associated with head commit `ac0e19291c1d24bb8dd20fa06430daf44f13bfc0` are both complete and successful:
- ORVANIA Hosted Browser Worker Tests run #50532248921: success, including the worker unit/lifecycle/event-sanitization suite and JavaScript syntax checks.
- ORVANIA Website Tests run #50531975566: success, including 342 Playwright tests, migration security checks and the disposable ClamAV EICAR integration test.

These are CI results for the current head commit; they do not mean the browser-session database/API/UI integration is implemented or deployed.


### Existing Office UI integration map — verified

The current UI has two related pages on the Agent Office branch:

- `agent-office.html` is the Owner governance/control workspace. It already loads the canonical Agent directory, skills, tool grants, tasks, executions, approvals, audit events, runtime credentials/events/health, drafts, incidents and performance through the existing `agent-office` Edge Function. Its POST actions are dispatched through one fixed action switch.
- `virtual-agent-office.html` is the visual floor/read-only activity view. It reads the same `agent-office` snapshot and renders registered Agents, task assignments, runtime health and latest recorded events. It explicitly distinguishes verified live activity from profile-only records.

**Integration decision:** put Browser Monitor controls and the browser-session event/evidence list inside the existing Owner governance workspace (`agent-office.html`), reusing its authenticated session and existing `api('GET')` / `api('POST')` helpers. Do not add a third dashboard, new Agent registry, separate login, or browser worker credential to either page. The visual floor remains a companion view and may later show a non-interactive browser-session status badge derived from the same authenticated snapshot; all mutations and evidence retrieval remain in the Owner control workspace.

**Verified current gaps:**
- The current `agent-office` GET snapshot does not yet return `browserSessions` or `browserSessionEvents`.
- The current POST switch does not yet contain browser-session create, pause, resume, stop or evidence-URL actions.
- Neither UI currently contains Browser Monitor controls or browser evidence rendering.
- The current pages intentionally remain disabled until the reviewed Agent Office migrations and Edge Function are deployed in an isolated test environment.

**UI acceptance criteria for the later integration:**
1. Add one Browser Monitor panel within the existing `agent-office.html` dashboard, adjacent to task/execution governance—not a new route or independent application.
2. Create a session only from an eligible task already in the canonical task list. The Owner must explicitly confirm the host allowlist and TTL; the server rechecks task assignment, Agent eligibility, Owner grant and feature flag.
3. Render server-returned lifecycle state, lease/heartbeat freshness, expiry, host-only allowlist, last sanitized event and a bounded append-only event history. Never infer `active` from a browser connection alone.
4. Pause/resume/stop and evidence access call the existing authenticated API helper; destructive controls require confirmation. No optimistic state updates; refresh the snapshot after the server response.
5. Evidence is private and short-lived. Only an Owner-authorized, server-issued viewing URL may be used; do not embed raw storage paths or accept arbitrary URLs from the browser.
6. Keep secrets, cookies, browser storage, full page content, query strings, credentials and unredacted form values out of UI state, logs and screenshots.
7. Add UI tests for non-Owner denial, disabled feature flag, empty/loading/error states, expired sessions, stale leases, duplicate requests, control failures and evidence authorization.

This is a verified integration map and acceptance contract only. No UI file has been changed and no Browser Monitor has been represented as implemented.


### IPv6 transition-address hardening — 20 Dec 2026

- Security review identified that IPv6 6to4 addresses (`2002::/16`) were treated as globally routable even though the address embeds an IPv4 destination. This could create an alternate route around the IPv4 private-address policy.
- Added a regression test first; it failed against the previous implementation (`2002:0808:0808::1` was incorrectly classified public), confirming the gap.
- Updated `isPublicAddress()` to reject the entire 6to4 transition prefix. Existing conservative IPv6 global-unicast, documentation and Teredo/benchmarking checks remain in place.
- Latest fix commit: `ca8dff970e5439ef1353059d52bb7a7b782e6845`; PR Hosted Browser Worker Tests run #50538839898 passed 39 tests, 0 failures, 0 skipped, with all 8 JavaScript syntax checks passing.
- The PR-triggered ORVANIA Website Tests run #50538839907 is still running at the time of this update. No live Supabase project or production environment was changed.

### IPv6 special-purpose protocol-assignment range hardening — 20 Dec 2026

- A follow-up review added test-first coverage for representative addresses in the IANA IPv6 `2001::/23` protocol-assignment block. The test-only CI run demonstrated that `2001:0002::1` was incorrectly accepted by the prior global-unicast check (39 passed, 1 failed).
- Updated `isPublicAddress()` to conservatively reject the full `2001::/23` block, including transition, benchmarking and other special-purpose allocations that this prototype does not need as browser destinations.
- Fix commit: `1a50ed0c355f75494df206f024a20efa7768e9b8`.
- PR Hosted Browser Worker Tests run #50539380567 passed: 40 tests, 0 failures, 0 skipped; all JavaScript syntax checks passed.
- PR ORVANIA Website Tests run #50539380569 passed: website tests, Agent Office/runtime/tool authorization type and security checks, ephemeral PostgreSQL migration/RLS checks, and disposable ClamAV EICAR integration all passed.
- These CI checks validate the prototype and existing website contracts only. They do not validate or deploy the proposed browser-session database/API/UI integration.
- No production configuration, hosted infrastructure or live Supabase project was changed.


### IPv4-mapped IPv6 and NAT64 regression coverage
- Added regression cases for IPv4-mapped IPv6 loopback/link-local destinations and the well-known NAT64 translation prefixes, including the local-use prefix.
- The existing policy only accepts IPv6 global-unicast space under `2000::/3`; these translation prefixes are outside that range and are rejected. This test coverage guards against accidentally broadening that rule.
- PR-triggered Hosted Browser Worker Tests run #50542874580 passed: 42 tests, 0 failures, 0 skipped; all 8 JavaScript syntax checks passed.
- PR-triggered ORVANIA Website Tests run #50542874673 passed, including website Playwright tests, Edge Function type/security checks, ephemeral PostgreSQL migration/RLS checks and disposable ClamAV EICAR integration.
- This is not a complete defense against arbitrary network-specific NAT64 prefixes or DNS rebinding. Production still requires an enforced egress firewall/proxy and isolated per-session containers/VMs; DNS validation and Playwright routing remain defense-in-depth only.

### IPv4 reserved and special-purpose range regression coverage — validated

- Added test-first regression coverage for representative IPv4 special-purpose and reserved ranges: 0.0.0.0/8, 100.64.0.0/10, 192.0.0.0/24, documentation ranges, 192.88.99.0/24, benchmarking, multicast, reserved and limited-broadcast addresses. The test also confirms that 8.8.8.8 remains accepted.
- Test-only commit: e777610870ae2bed263d2efd17dbe22a495815a5. Hosted Browser Worker Tests run #50543205338 passed; the expanded suite includes 14 IPv4 special-purpose/reserved cases, and all 8 JavaScript syntax checks passed.
- PR ORVANIA Website Tests run #50543205360 passed, including website Playwright tests, Edge Function type/security checks, ephemeral PostgreSQL migration/RLS checks and disposable ClamAV EICAR integration. The preceding NAT64 documentation commit's Website Tests run #50543168826 also passed.
- This is representative regression coverage, not a claim that every IANA special-purpose allocation or every possible routing/translation mechanism has been exhaustively proven. Production still requires enforced egress firewall/proxy, DNS-rebinding protection and per-session container/VM isolation.
- No live Supabase project, production configuration or hosted infrastructure was changed.

## Hosted production egress enforcement contract

The local prototype's DNS lookup followed by Playwright routing is not an enforceable network boundary. Production and hosted staging must route every browser-originated connection through a separately administered, default-deny egress gateway. The worker/container must have no alternate route to the internet or internal networks.

### Required enforcement properties

- **No direct egress:** deny direct TCP/UDP from the browser namespace except to the designated egress gateway. Block external DNS, DNS-over-HTTPS, DNS-over-TLS, QUIC/HTTP3, WebRTC/STUN and other bypass paths unless explicitly proxied and policy-enforced. Do not rely on browser flags as the security boundary.
- **Resolve and pin at the gateway:** the gateway resolves the requested hostname itself, validates every A and AAAA answer against a maintained IANA special-purpose/reserved-prefix policy, and connects only to a validated address from that same resolution result. It must not validate one DNS answer and then let a second independent resolver choose the connection destination.
- **Validate every connection and redirect:** enforce exact normalized host allowlist entries and permitted ports on each new HTTP, HTTPS, WebSocket and redirect destination. Reject IP-literal destinations, embedded URL credentials, mixed public/private DNS answers, private/loopback/link-local/multicast/reserved/documentation/transition/translation ranges, metadata endpoints and organization-internal CIDRs. Apply the same checks to subresources and popups.
- **Preserve TLS identity:** for HTTPS CONNECT, retain the original allowlisted hostname for TLS SNI and certificate hostname validation while the gateway pins the socket to the validated destination IP. Never disable certificate validation.
- **No internal routes:** the browser namespace must not route to host services, container control sockets, cloud metadata, Supabase/database networks, private service discovery, or other tenants. The egress gateway itself must not expose a general-purpose forward proxy to untrusted callers.
- **Per-session isolation:** one ephemeral container or VM per active session, non-root UID, dropped Linux capabilities, seccomp/AppArmor or equivalent, read-only root filesystem, bounded scratch volume, CPU/memory/PID/time quotas, no Docker/container-runtime socket, no host networking, and destruction on stop/expiry. A shared Chromium process with multiple contexts is not an acceptable hosted isolation boundary.
- **Operational controls:** policy changes are versioned and reviewed; gateway decisions are metered; rate and connection limits are enforced; logs omit URL paths, query strings, credentials and page content; images and browser binaries are digest-pinned, scanned and signed.

### Required security acceptance tests before hosted staging

1. Demonstrate that direct TCP/UDP, external DNS, DoH, DoT, QUIC, WebRTC/STUN and proxy bypass attempts fail from inside the browser namespace.
2. Demonstrate denial for every address in maintained IPv4/IPv6 special-purpose and reserved prefix fixtures, including mixed public/private DNS answers, IPv4-mapped IPv6, NAT64, 6to4 and documentation ranges.
3. Demonstrate DNS-rebinding resistance with a controlled test hostname whose answers change between validation and connection; the gateway must connect only to the validated pinned address or deny the request.
4. Demonstrate redirect, iframe, image/script/font, popup, WebSocket and download attempts to non-allowlisted or non-public destinations are blocked before connection.
5. Demonstrate that one session cannot reach another session, the host, metadata endpoints, internal control planes, database services or the container runtime socket.
6. Demonstrate certificate hostname validation, bounded resource exhaustion behaviour, capability revocation, and complete container teardown after stop, expiry, worker crash and lease loss.
7. Retain reproducible test evidence and a reviewed threat model. A green unit-test suite alone is not sufficient evidence for any of these network-boundary claims.

Until these controls are implemented and independently tested, the browser worker remains a local prototype only. Do not issue production credentials, connect real user accounts, enable the hosted feature flag, or route production tasks through it.


## Egress gateway implementation blueprint

This section turns the production egress contract into an implementation sequence. It is an architecture and acceptance blueprint; it does not claim that a gateway, container platform, or hosted staging environment exists.

### Trust boundaries and components

1. **Owner control plane:** the existing `agent-office` Edge Function remains the only Owner-facing browser-session API. It validates the authenticated Owner, canonical task/Agent relationship, explicit host allowlist, TTL, approval and feature flag, then persists the requested session state.
2. **Session scheduler/worker control plane:** a separate machine-to-machine `agent-browser-runtime` endpoint uses the existing timestamp/nonce/HMAC protocol. A worker may claim only a session bound to the Agent identity in its runtime credential. Claims use a short lease; heartbeat and event writes are idempotent and server-timestamped.
3. **Session supervisor:** provisions exactly one disposable container/VM and network namespace per session. It injects a short-lived workload identity for that session only. It does not mount host/container-runtime sockets, database credentials, Supabase service-role keys or another session's secrets.
4. **Egress gateway:** the only permitted network destination from the browser namespace. It authenticates the workload identity, loads a versioned immutable policy snapshot bound to the session and lease, and enforces hostname, port, DNS and destination-IP policy on every new connection.
5. **Evidence and event store:** accepts only bounded sanitized events and private evidence uploads. Session/task/Agent identity is derived from authenticated server state, not trusted from browser payload fields.

The Owner API, worker control plane, browser namespace and egress gateway must use separate credentials and narrowly scoped network paths. A worker control-plane credential must never authorize arbitrary internet egress, and an egress capability must never authorize Owner API mutations.

### Connection lifecycle

1. Owner requests a session. The control plane validates exact normalized hostnames, rejects wildcards/IP literals/private names and persists the pending session with an expiry and policy version.
2. Scheduler atomically leases the session to the matching Agent worker. The lease has a bounded expiry and monotonically changing lease identity so a stale worker cannot continue after reassignment.
3. Supervisor creates the isolated workload and installs a network policy that permits only the gateway endpoint. IPv4 and IPv6 direct egress are denied; DNS, UDP, QUIC, STUN and alternative proxy routes are denied at the network layer.
4. Supervisor issues a short-lived, session-scoped workload identity to the gateway. The gateway verifies the identity, active lease, session state, policy version and expiry before accepting a connection. Revocation or lease expiry fails closed.
5. Browser makes an explicit proxy request. The gateway normalizes the requested authority, checks exact host and port against the session policy, resolves the hostname itself, validates the complete A/AAAA answer set, and rejects the request if any answer is prohibited or the answer set is mixed public/non-public.
6. Gateway pins the outbound socket to one of the validated addresses from that exact resolution result. It must not perform a second untrusted DNS lookup during connect. HTTPS keeps the original hostname for SNI and certificate hostname validation; certificate verification remains enabled. The gateway does not need to decrypt TLS to enforce destination IP/port/hostname policy.
7. Every redirect, popup, iframe, subresource, WebSocket and download that creates a new connection must pass the same connection policy. A browser-level navigation check is supplementary, not the enforcement boundary. A redirect to another hostname is a new authorization decision.
8. Gateway emits privacy-minimized allow/deny telemetry keyed by session and policy version. It must not log full URLs, query strings, credentials, cookies, headers, page content or form values.
9. On stop, expiry, cancellation, lease loss or worker failure, the control plane revokes the session capability, the supervisor terminates the workload and network namespace, scratch data is destroyed, and the session transitions to a terminal state. Teardown must be idempotent and safe to retry.

### Gateway policy and failure behaviour

- Policy input is a server-created immutable session snapshot: session ID, exact normalized hostnames, permitted ports, expiry, policy version, and lease identity. Never accept a browser-supplied allowlist or arbitrary proxy target as authority.
- Normalize IDNs to a single canonical ASCII representation; lowercase DNS names; reject trailing-dot ambiguity, malformed labels, wildcard entries, IP literals, URL syntax, embedded credentials and prohibited local/internal suffixes. Apply the same canonicalization in Owner API, database validation and gateway.
- Resolve A and AAAA records through a controlled resolver. Reject the entire request when resolution fails, returns no usable address, contains any prohibited address, or returns mixed public and prohibited addresses. Maintain versioned IANA IPv4/IPv6 special-purpose fixtures and organization-specific deny CIDRs.
- Bind the socket to the validated numeric destination while retaining the requested hostname for HTTP Host, TLS SNI and certificate checks. Never fall back to a second resolver or direct socket when pinning fails.
- Default-deny unknown protocols and ports. Only explicitly supported HTTP CONNECT/HTTPS and WebSocket-over-authorized-HTTP(S) flows should be considered; no generic SOCKS, UDP, raw TCP tunnelling or arbitrary CONNECT port.
- Fail closed on expired/revoked session, stale lease, policy-version mismatch, resolver timeout, policy service outage, gateway overload, certificate error or ambiguous destination. Return bounded error codes; do not expose internal network topology or resolver details to the browser.
- Apply per-session connection, concurrent-stream, bandwidth, request-size, response-size and duration limits. Values must be set from measured capacity and abuse testing before staging; do not silently treat a missing limit as unlimited.
- Gateway policy distribution is authenticated and versioned. A stale cached policy cannot extend session expiry or override revocation. Policy refresh failure denies new connections.

### Implementation milestones and exit gates

| Milestone | Deliverable | Exit evidence |
|---|---|---|
| G0 — threat model | Data-flow diagram, trust boundaries, abuse cases, failure modes and owners | Security review signs off on SSRF, DNS rebinding, tenant escape, credential leakage and teardown risks |
| G1 — gateway policy core | Canonical hostname/port policy, IANA range fixtures, DNS answer validator, pinned dialer | Unit/property tests plus controlled mixed-answer and rebinding tests |
| G2 — isolated network harness | Disposable test workload with deny-by-default network namespace and gateway-only route | From inside workload, direct IPv4/IPv6, DNS, DoH/DoT, UDP, QUIC, STUN and bypass tests all fail |
| G3 — protocol enforcement | HTTP CONNECT, TLS identity preservation, redirects/new connections, WebSocket and downloads | End-to-end tests verify every connection is authorized and certificate validation remains enabled |
| G4 — workload lifecycle | Per-session supervisor, short-lived workload identity, lease revocation and teardown | Cross-session isolation, stop/expiry/crash/lease-loss cleanup and resource-exhaustion tests |
| G5 — staging readiness | Observability, runbooks, image signing/scanning, rate limits, privacy review and reproducible evidence | Independent security review approves the complete acceptance suite; only then request explicit staging authorization |

Do not skip milestones or interpret a green unit-test workflow as approval to enable hosted browser execution. The existing local worker remains a development prototype until G0–G5 are implemented and verified in an isolated environment.


## G0 — hosted browser threat model and security ownership

**Status: documented baseline; independent security review and infrastructure verification are still required.** This threat model is deliberately scoped to the proposed hosted browser service. It does not certify the local Playwright prototype as a sandbox.

### Security objectives and protected assets

- **Tenant isolation:** a session must not access another session's browser process, filesystem, credentials, evidence, network namespace or control channel.
- **Network confinement:** browser-controlled input must not reach loopback, private, link-local, metadata, control-plane, database or other internal destinations. Internet access is limited to the exact Owner-approved host and port policy.
- **Identity integrity:** only the authenticated Owner may request/control a session; only the Agent identity bound to the worker credential may claim and report on its session. A browser page cannot assert Owner, Agent, task, actor or lease identity.
- **Lifecycle integrity:** stale workers and expired/revoked sessions cannot navigate, upload evidence, append events or renew their own authority.
- **Credential confidentiality:** Supabase service-role keys, runtime HMAC secrets, Owner cookies, third-party login secrets and other sessions' credentials are never placed in browser page state, screenshots, logs, URLs or worker-readable shared storage.
- **Evidence integrity and privacy:** evidence is private, bounded, associated with server-derived session identity, short-lived for retrieval and inaccessible across tenants.
- **Availability and cost control:** hostile pages cannot exhaust CPU, memory, PIDs, bandwidth, storage, browser slots, gateway connections or provider budgets without bounded failure and cleanup.
- **Auditability:** Owner approvals, state transitions, policy decisions and worker lifecycle events are attributable and append-only, while logs avoid page content and sensitive URL components.

### Adversaries and trust assumptions

| Actor or failure | Capability assumed | Required containment |
|---|---|---|
| Malicious website | Arbitrary HTML/JS, redirects, popups, downloads, WebSockets, hostile content and navigation tricks | Browser sandbox plus gateway enforcement; bounded session resources; no privileged credentials in page context |
| SSRF/DNS attacker | Crafted hostnames, mixed A/AAAA answers, rebinding, unusual IPv6 transition/translation ranges and redirect chains | Gateway-side resolution, full-answer validation, pinned socket, exact allowlist and deny-by-default network |
| Compromised browser renderer | May execute attacker-controlled code within renderer compromise scope | Per-session disposable VM/container, least privilege, no host sockets, no shared writable state, gateway-only network |
| Compromised or stale worker | May replay, forge or delay requests using its own credential; may continue after lease loss | HMAC freshness + one-time nonce, credential-to-Agent binding, lease fencing, session-scoped capability and server-side state checks |
| Malicious or mistaken Owner | May approve an overly broad host list or excessive session duration | Explicit confirmation, narrow TTL/host bounds, policy validation, audit trail, quotas and kill switch |
| Cross-tenant user | May guess IDs or reuse evidence/session references | Owner authorization on every read/action, composite identity checks, private storage and short-lived server-authorized evidence URLs |
| Infrastructure/control-plane compromise | May expose privileged network or orchestration interfaces | Separate control/data planes, no runtime socket in workload, private management network, minimal IAM, secret rotation and independent monitoring |
| Resource-exhaustion attacker | May create expensive pages, loops, downloads, popups or connection floods | Hard CPU/memory/PID/time/storage/network/connection limits and per-Owner/per-Agent quotas |
| Operator/configuration error | May broaden routes, policy, logging or image privileges | Versioned policy-as-code, peer review, deny-by-default deployment checks, rollback and staged change approval |

Trust is not inherited across components. The browser process is untrusted; the worker is authenticated but not an Owner; the gateway enforces network policy but cannot authorize Owner actions; the Owner API authorizes business actions but cannot bypass workload isolation. A compromised host or cloud control plane remains a residual high-impact risk and must be addressed by the infrastructure provider's isolation and incident-response controls.

### Principal abuse cases and mandatory controls

1. **SSRF to local or cloud metadata:** a URL, redirect, iframe or subresource resolves to a prohibited address. The gateway rejects the complete DNS answer set and pins only an allowed validated address; the workload has no alternate route.
2. **DNS rebinding/time-of-check-time-of-use:** DNS changes after validation. The gateway uses the validated resolution result for the socket connection and never performs a second unconstrained lookup.
3. **Redirect and protocol bypass:** a permitted page redirects or opens a socket to an unapproved host/port, or attempts UDP/QUIC/DoH/STUN. Every new connection is authorized by the gateway; network policy blocks bypass protocols.
4. **Cross-session escape:** browser compromise or guessed identifiers attempt to read another session's files, process, evidence or control endpoint. One disposable VM/container and namespace per session, no shared mounts, and server-side identity checks are mandatory.
5. **Stale-worker replay:** a worker replays an old heartbeat/event or continues after reassignment. Timestamp/nonce validation, idempotency keys, lease fencing and server-side session-state validation reject stale operations.
6. **Privilege or secret theft:** a page attempts to read worker secrets, host mounts, cloud metadata or control-plane sockets. Workload contains no long-lived secrets, runs non-root with reduced capabilities, and cannot reach metadata or management networks.
7. **Evidence exfiltration:** a caller guesses a storage key or reuses a viewing URL. Storage remains private; the API rechecks Owner authorization and session/evidence relationship before issuing a short-lived URL.
8. **Resource exhaustion:** hostile content causes infinite loops, huge downloads or connection floods. Enforce hard quotas at OS, gateway and scheduler layers; terminate on quota breach and clean up deterministically.
9. **Sensitive telemetry leakage:** URLs, cookies, form values or page content appear in traces. Use an allowlisted event schema, bounded redaction, structured privacy tests and deny-by-default logging.
10. **Policy/configuration drift:** an image, firewall, DNS policy or allowlist silently broadens access. Pin and sign images, version policy, require reviewed changes, test the deployed network path and alert on drift.

### Security invariants that must be machine-tested

- A session cannot obtain a browser workload before Owner approval, task/Agent eligibility checks and a valid feature flag.
- A worker cannot claim or mutate a session belonging to another Agent, and a lease-fenced worker cannot act after expiry/reassignment.
- A browser workload has exactly one permitted network path: the authenticated egress gateway; no direct egress or management-plane route exists.
- The gateway rejects a hostname if any A/AAAA answer is prohibited, pins the connection to an address from the validated answer set and preserves TLS hostname verification.
- Every redirect and newly opened connection is re-authorized; a previous authorization never grants a different host or port.
- Stop, expiry, cancellation, worker crash and lease loss revoke capabilities and destroy the complete workload, including scratch data and network namespace.
- A non-Owner cannot enumerate sessions, read events, stop sessions or retrieve evidence, including by guessing UUIDs or storage keys.
- Logs and events contain no raw credentials, cookies, full URL paths/query strings, page content or unredacted form values.
- Resource ceilings are enforced outside the browser process and verified from inside a hostile test workload.
- Recovery, rollback and incident kill-switch procedures are exercised before any hosted staging authorization.

### Residual risks and explicit non-goals

- A browser session intentionally visits untrusted third-party websites. The service cannot guarantee that a destination website itself is safe, truthful or free of malicious content.
- A gateway that permits an Owner-approved public host cannot prevent that host from serving harmful content; it can enforce network destination policy, not content correctness.
- TLS interception is not required for the baseline design and should not be introduced casually. Destination authorization must work while preserving end-to-end certificate hostname validation.
- DNS policy fixtures can become stale. They require a maintained source, review cadence, automated update tests and a safe rollback process.
- A cloud-provider, host-kernel or orchestration-control-plane compromise remains outside the browser worker's own trust boundary and requires provider-level controls and incident response.
- This threat model does not authorize real credentials, production accounts, live Supabase changes, hosted feature activation or deployment. G0 is complete only after a named security reviewer accepts the residual risks and verifies the trust boundaries against the actual chosen infrastructure.

### Required G0 review record before G1 implementation

Record the selected infrastructure and isolation primitive, gateway ownership, network-policy enforcement point, DNS resolver and pinning mechanism, secret issuance/revocation design, per-session resource ceilings, evidence retention/access policy, alerting/incident owner, threat-model reviewer and dated acceptance decision. Any unanswered item is a blocker—not an assumed default.


## G1 — egress gateway policy core (library layer only)

The first G1 increment adds a deterministic policy library in `scripts/hosted-browser-policy.mjs`; it is not a running gateway and does not enforce network traffic by itself.

- Canonicalize DNS names with IDNA ASCII conversion, lowercase normalization and one optional root-dot removal. Reject malformed labels, IP literals, local/internal suffixes and wildcard allowlist entries.
- Match canonical hostnames exactly; an apex entry never authorizes a subdomain.
- Authorize TCP destination ports only from an explicit numeric allowlist. The library default is HTTPS port 443; deployments must supply their own reviewed port policy.
- Resolve the canonical hostname once, require a non-empty A/AAAA answer set, validate every record's address/family pairing, and reject the entire set if any answer is non-public or malformed.
- Produce a frozen connection-plan value containing the canonical original hostname, authorized port, TLS server name and the complete validated numeric address set. A future gateway adapter must dial one of those numeric addresses directly without a second DNS lookup, while retaining the hostname for TLS SNI and certificate verification.
- Test resolvers are injected; unit tests do not make live DNS or network connections.

### G1 boundaries and remaining work

This increment does **not** open sockets, pin a real connection, implement HTTP CONNECT, inspect redirects or subresources, enforce gateway-only egress, or provide a container/VM sandbox. It must not be wired into the local Playwright worker as if those guarantees already existed. The future gateway transport must consume the validated numeric address plan, independently enforce destination host/port policy for every connection, preserve TLS verification, and fail closed.

The G0 threat-model review record remains a prerequisite for selecting and implementing the actual gateway/infrastructure. G1 library work can be unit-tested in parallel, but no staging or hosted deployment is authorized until the named reviewer accepts G0 and the isolated network harness proves the controls.


## Delivery roadmap and exit criteria

Progress is tracked by verified deliverable gates, not by lines of code or elapsed chat turns. A phase is complete only when its exit evidence is attached to the pull request.

| Phase | Deliverable | Exit evidence | Status |
|---|---|---|---|
| P0 — local prototype and baseline controls | Local-only Playwright worker, bounded sessions, lifecycle, sanitizer and CI | Unit tests and repository CI; explicitly not a hosted sandbox | Complete |
| P1 — threat model and policy core | G0 threat model plus deterministic G1 hostname, port, DNS-answer and immutable dial-plan policy | Reviewer-ready threat model; passing policy/unit CI | Implemented; independent G0 review outstanding |
| P2 — gateway transport | Real gateway connection handler consumes validated numeric addresses, pins the socket without a second DNS lookup, preserves TLS SNI/certificate verification, and reauthorizes every new destination | Integration tests for TLS, redirects, WebSockets, downloads, subresources, IPv4/IPv6 and fail-closed errors | Not started |
| P3 — isolated network harness | Reproducible disposable VM/container network with gateway-only egress and enforced deny rules for direct DNS, DoH/DoT, QUIC, UDP/STUN, metadata and internal networks | Automated bypass, DNS-rebinding, mixed-answer and cross-session escape tests against the actual network namespace | Not started |
| P4 — per-session hosted workload lifecycle | Ephemeral per-session VM/container, least privilege, resource quotas, image pinning, lease fencing, cleanup and kill switch | Host-level isolation, quota, expiry, crash and teardown tests | Not started |
| P5 — Owner and worker backend integration | CLI-generated/tested Supabase migrations, Owner API actions, separate HMAC-authenticated worker API, atomic leases, append-only events and private evidence | Local Supabase migration/RLS/integration tests; no production DB writes | Not started |
| P6 — Browser Monitor UI | Browser Monitor inside existing agent-office.html; no duplicate dashboard or Agent registry | Owner/non-Owner, lifecycle, stale state, evidence authorization and failure-path UI tests | Not started |
| P7 — staging security validation | Isolated staging deployment, independent threat-model review, operational alerts, incident/rollback drills and security sign-off | Signed review record and all acceptance suites green | Not started |

### Progress calculation and schedule estimate

For project reporting, use these provisional weights: P0 15%, P1 20%, P2 15%, P3 15%, P4 10%, P5 10%, P6 5%, P7 10%. P0 is complete and P1 implementation is complete for its code/documentation scope; the independent G0 review remains a release blocker. This places verified implementation progress at approximately 35% (rounded); it is not a claim that hosted production is 35% deployed.

A planning estimate from the current state is **4–8 weeks of focused engineering** to reach a security-reviewed staging candidate, assuming a chosen cloud/VM platform, a working isolated test environment, timely review and no major architecture rework. This is an estimate, not a committed completion date. Production readiness may take longer because it depends on independent security review, provider-level isolation evidence and operational acceptance. The local prototype must not be described as production-ready while P2–P7 remain incomplete.

No live Supabase mutation, production deployment, feature-flag activation or pull-request merge is authorized by this roadmap. Supabase migrations must be generated with the Supabase CLI and validated locally in an isolated environment before any separately approved deployment.
