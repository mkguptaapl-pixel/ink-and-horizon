# ORVANIA Email Notification Architecture

## Status and decision boundary

This document defines a provider-neutral design for operational email notifications. It does not select an email vendor, send email, create an account, add credentials, or deploy a worker. Provider selection, sender-domain verification, budget, privacy terms and credentials require explicit owner approval.

The first notification use case is an internal alert that a new public publishing enquiry has been received. A visitor-facing acknowledgement is a separate template and must not be enabled until the sender identity, privacy wording and delivery behaviour are approved.

## Required delivery contract

- Enquiry persistence must succeed independently of email provider availability.
- Enquiry row creation and outbox event creation must occur in one PostgreSQL transaction. Never use two unrelated REST writes and assume they are atomic.
- Use a stable idempotency key, e.g. `public-enquiry:<enquiry-id>:received:v1`, protected by a unique constraint.
- Outbox payload should contain the enquiry ID and a template/event version, not a copied author email, message or manuscript content. The worker fetches only the fields needed for the approved recipient/template.
- No provider API key, SMTP credential or service-role key may appear in browser code, repository files, test fixtures or logs.
- The notification worker is server-side only and receives a narrow capability to claim and complete outbox jobs.

## Suggested outbox record

| Field | Purpose |
|---|---|
| id | Server-generated UUID |
| event_type | Allowlisted event name such as `enquiry.received` |
| aggregate_id | Related enquiry UUID |
| idempotency_key | Unique event/template identity |
| payload_version | Versioned minimal payload contract |
| status | `pending`, `processing`, `sent`, or `dead` |
| attempts | Number of delivery attempts |
| available_at | Earliest retry time |
| locked_until | Lease expiry for a claimed job |
| lock_token | Fencing token for the current worker claim |
| provider_message_id | Optional provider receipt, not message content |
| last_error_code | Sanitized bounded code; never raw provider response |
| created_at / updated_at / sent_at | Operational timestamps |

Do not store rendered email bodies or duplicate author PII in the outbox. Apply retention to sent/dead events and related enquiry records under an owner-approved privacy schedule.

## Worker lifecycle

1. Claim a small batch atomically using `FOR UPDATE SKIP LOCKED` or a narrowly scoped RPC; set `processing`, a short lease, and a fresh fencing token.
2. Re-read the enquiry by ID using server-side least privilege. Stop if the enquiry was deleted, withdrawn, or is no longer eligible.
3. Render a versioned template from allowlisted fields. Escape all author-supplied text; do not include manuscript files or attachments.
4. Send through an adapter contract such as `send({to, from, subject, text, html, idempotencyKey})`. The selected provider's actual idempotency guarantees must be verified; a local key alone cannot guarantee exactly-once delivery across a network timeout.
5. Mark sent only when the provider confirms acceptance and the worker still owns the lease token.
6. On transient failure, retry with bounded exponential backoff and jitter. On permanent failure or exhausted attempts, mark `dead` and alert an operator through a separately approved operational channel.
7. If a lease expires, another worker may reclaim the event. The fencing token prevents an expired worker from overwriting the newer worker's state.

Delivery is at-least-once. Duplicate notifications remain possible if a provider accepts a message but the worker times out before recording success. Use provider-side idempotency when supported and design the internal alert to tolerate duplicates.

## Security and privacy controls

- Provider credentials belong only in the hosting platform's secret store.
- Use a dedicated sender identity and verify SPF, DKIM and DMARC before sending.
- Internal notification recipients must be an explicit server-side allowlist, never taken from request fields.
- Do not send author messages to broad mailing lists. Limit internal recipients to approved staff.
- Logs may contain event ID, attempt number, duration, provider status class and sanitized error code only. Never log email addresses, message bodies, access tokens, raw IPs or provider response bodies.
- Apply rate limits to the public intake path independently of email delivery.
- Admin status changes and any manual retry/replay should be audited.
- A dead-letter/replay action must be Admin-only and require a reason; replay should preserve the original idempotency identity unless an operator intentionally creates a new versioned event.

## Failure and operational behaviour

| Condition | Required behaviour |
|---|---|
| Provider timeout | Keep outbox pending/retryable; do not fail the already accepted enquiry |
| Provider 429 / transient 5xx | Backoff with jitter; respect provider retry guidance |
| Invalid recipient / permanent 4xx | Mark dead after classification; do not loop indefinitely |
| Worker crash | Lease expires; another worker can reclaim |
| Duplicate enqueue | Unique idempotency key prevents a second logical event |
| Provider accepted, response lost | At-least-once; provider idempotency if available; duplicates must be tolerable |
| Missing provider secret | Worker does not send; alert operator without exposing secrets |
| Enquiry removed/withdrawn | Suppress delivery if policy says no longer eligible; retain minimal audit metadata |

## Implementation sequence

1. Owner approves internal recipients, notification purpose, retention, sender identity and provider/budget.
2. Add an outbox migration with least-privilege grants, RLS denial for browser roles, unique idempotency constraint, and transactional enqueue function.
3. Add disposable PostgreSQL tests for atomic enqueue, duplicate idempotency, role denial, lease expiry, fencing, retries and dead-letter transitions.
4. Implement a provider interface plus fake adapter tests before any vendor integration.
5. Select and approve a provider; add secrets only to a dedicated disposable environment.
6. Verify SPF/DKIM/DMARC, bounce handling, rate limits, delivery receipts, privacy terms and failure alerts.
7. Run end-to-end tests in a disposable environment. Only then consider a controlled staging release.

## Explicitly out of scope

No email provider has been selected. No real messages are sent. No credentials or external services are configured. No production migration, public form connection, or deployment is authorized by this design.
