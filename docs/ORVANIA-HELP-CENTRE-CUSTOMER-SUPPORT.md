# ORVANIA Help Centre & Customer Support

## Current prototype

The `help-support-center.html` page is a browser-only support-centre concept linked from the public website navigation.

Current capabilities:
- Searchable FAQ knowledge base.
- Topic filtering for publishing, author account, manuscript, production, bookshop, rights, payments and royalties.
- Expand/collapse FAQ answers.
- Support-request draft form with topic, subject and bounded message.
- Temporary local request list and downloadable JSON draft export.
- No name, email, address, password, payment or manuscript upload fields.
- Clear disclosure that a local draft is not sent to ORVANIA and does not create a support ticket.

The FAQ content is general orientation, not contractual terms, service-level commitments, legal advice or a guarantee of availability. Support drafts are held in browser memory and disappear when the page is closed. Export is a user-initiated local file download.

## Live support centre product scope

A production help centre should separate public knowledge content, authenticated customer requests and internal support operations.

### Knowledge base
- Versioned articles with category, language, audience, publication date, owner, reviewer and review date.
- Search and filters across approved public guidance.
- Accessible article pages, semantic headings, keyboard navigation and feedback signal.
- Draft/review/published/retired article lifecycle.
- Article content must not make unapproved promises about price, turnaround, guaranteed acceptance, royalties, returns, rights or distribution coverage.
- FAQ answers that describe legal, financial, tax, security or contractual matters require the responsible team to approve the wording.

### Customer support requests
- Authenticated author/reader context only where the account is securely verified.
- Guest requests should collect the minimum necessary contact details and include privacy notice/consent where required.
- Case number, category, subject, message, channel, priority, owner, status, SLA policy (only after approved), timestamps and linked work/order IDs.
- Customer-provided content is untrusted. Escape content in UI and email; scan attachments and block unsupported formats.
- No passwords, one-time codes, payment-card data, service credentials or full identity numbers should be requested in a support message.
- Manuscripts and contracts should be accessed only through separate authorised private workflows; support tickets must not become an alternate upload channel.
- Provide status notifications, replies, internal notes, escalation, merge/duplicate, reopen and closure reasons.
- Ticket closure should preserve a versioned conversation/audit history and retention policy.

### Internal support operations
- Role separation for support agent, senior agent, editor, rights manager, finance, security, privacy officer and administrator.
- Private internal notes must never be visible in customer responses.
- Field-level restrictions for addresses, finance data, contract details and manuscript metadata.
- Escalation for account takeover, suspected malware, privacy incidents, chargebacks, rights disputes and safety reports.
- Customer identity and support access checks enforced server-side, not only by hidden UI controls.
- Audit every read of sensitive resources, account change, refund referral, manual entitlement grant and support export.

## Suggested data entities

- `help_article`: title, slug, content version, category, audience, language, state, owner, reviewer and publish schedule.
- `help_article_feedback`: article version, helpful/not helpful response and optional non-sensitive reason.
- `support_case`: customer/tenant, case number, channel, category, subject, status, priority, owner and timestamps.
- `support_message`: case, author, visibility (public/internal), body, version and timestamp.
- `support_attachment`: private object reference, scan result, content type, size, checksum and retention metadata.
- `support_assignment`: agent/team, role, assigned time, escalation reason and status.
- `support_event`: immutable lifecycle/audit event with actor, entity, action, outcome and timestamp.
- `support_sla_policy`: approved business calendar, priority, response target, escalation and exception definitions.
- `support_consent`: privacy notice/purpose version, actor, timestamp and contact permission.

## Security, privacy and service operations

- Enforce author/reader tenant isolation and per-role RLS tests.
- Do not reveal whether another person's email, account, order or manuscript exists.
- Rate-limit public forms, protect against spam/automation and avoid collecting unnecessary personal data.
- Sanitize/escape user input in all rendered content, email templates, exports and support reports.
- Attachments require allowlisted type/size, malware scan, quarantine and private object storage.
- Do not use ticket comments to transport sensitive documents; direct users to approved private workflows.
- Define retention, deletion, legal hold, subject access, redaction and export policies before launch.
- Keep logs free of full ticket bodies, manuscript text, passwords, payment data and private attachment URLs.
- Staff training and escalation runbooks must cover account takeover, privacy incident, rights complaint, payment dispute and malware report.
- If email or messaging providers are connected, use scoped service credentials, sender-domain authentication, suppression/unsubscribe rules and audited delivery events.
- SLA or response-time commitments should appear only after staffing, service hours and escalation coverage are formally approved.

## Suggested support case lifecycle

`new → triage → assigned → awaiting_customer / in_progress → escalated → resolved → closed`

Alternative outcomes: `duplicate`, `spam`, `withdrawn`, `reopened`. A status transition must be role-authorised and audited. Ticket creation, reply delivery and customer notification should be separate idempotent actions so retries cannot duplicate a message.

## Release gates

1. Approve public help content and legal/service wording.
2. Approve privacy notice, data-minimisation and retention schedule.
3. Implement server-side author/reader identity and support permissions.
4. Add ticket storage, case numbering, role segregation and immutable audit history.
5. Add private attachment handling only if necessary, with malware quarantine/scanning.
6. Add notification delivery with consent, sender authentication and retry/dead-letter handling.
7. Add customer status access and internal response workflows.
8. Validate accessibility, abuse controls, spam prevention, rate limits, sanitization and cross-tenant security.
9. Train support personnel and approve escalation coverage before publishing any SLA.
10. Complete privacy/security/legal review and release approval.

## Current release boundary

This prototype does not transmit support requests, send email, create CRM cases, assign an agent, accept attachments or authenticate a customer. No production database, support inbox, CRM, email provider, DNS, secret, payment account or live deployment has been changed.
