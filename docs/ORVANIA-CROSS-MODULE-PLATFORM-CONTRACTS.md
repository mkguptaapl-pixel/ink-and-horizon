# ORVANIA PUBLISHING — Cross-Module Platform Contracts

**Status:** Architecture baseline for parallel development; not a production schema or release authorization.  
**Date:** 2026-12-18  
**Applies to:** Public website, Author Workspace, Publishing Operations, Finance/Royalties, AI Studio, Cover/Production Studio, Audio/Video and Reader Experience.

## 1. Purpose and integration rule

This document defines shared concepts and boundaries so teams can build modules concurrently without inventing incompatible tables, states or API behavior. It is a contract for design and test fixtures. It does not authorize production migrations, payment activation, customer manuscript intake or deployment.

Build each module against these concepts using synthetic fixtures. A database migration is proposed only after the owning domain, RLS matrix, migration order, rollback and tests are reviewed.

## 2. Platform domains and ownership

| Domain | Owns | Must not own |
|---|---|---|
| Identity & Access | Auth identity, author profile, staff role, account status | Editorial approval, payment settlement |
| Manuscript Intake | Private object metadata, quarantine, scan state, submission versions | AI conclusions, editorial acceptance |
| Editorial & AI | Findings, report versions, author decisions, editor review | Original manuscript overwrite, payment ledger |
| Catalogue & Rights | Book/edition metadata, format, territory and rights evidence | Unverified distribution claims |
| Publishing Operations | Service catalogue, quote, order, production job, proof approval | Payment-provider settlement truth |
| Finance | Invoice, payment transaction, refund, fee and reconciliation ledger | Client-side payment status |
| Royalties | Contract terms, sales imports, deductions, statements and payout batches | Self-approved payout execution |
| Media Production | Cover assets, audio/video project, voice/asset consent, QC | Rights assumptions or auto-publication |
| Reader Commerce | Catalogue discovery, purchase entitlement and protected delivery | Author-private workspace data |
| Platform Operations | Job queue, audit events, notifications, usage/cost metering | Privileged business decisions |

One canonical owner per entity. Other modules consume documented interfaces and do not write another domain's tables directly.

## 3. Canonical entity vocabulary

All records use immutable UUID identifiers, UTC timestamps, explicit ownership, and created/updated audit fields. Money is stored as integer minor units plus ISO currency code; never use floating-point currency. Quantities and print dimensions include units.

| Entity | Minimum conceptual fields | Owner |
|---|---|---|
| author_account | auth_user_id, account_status, profile_id | Identity |
| author_profile | author_id, display_name, contact preferences | Identity |
| manuscript_submission | submission_id, author_id, private_object_key, version, scan_status, review_status | Intake |
| manuscript_report | report_id, submission_id, report_version, engine_version, findings, generated_at | Editorial/AI |
| author_finding_decision | finding_id, author_id, decision, decided_at | Editorial/AI |
| book | book_id, author_id, title, language, genre, lifecycle_status | Catalogue |
| book_edition | edition_id, book_id, format, ISBN metadata, specification | Catalogue |
| rights_record | book_id/edition_id, right_type, territory, term, evidence_ref, approval_status | Rights |
| service_definition | service_id, name, scope_version, inclusions, exclusions, availability | Operations |
| quote | quote_id, author_id, line_items, currency, validity, status | Operations |
| customer_order | order_id, author_id, quote_id, order_status | Operations |
| production_job | job_id, edition_id, stage, supplier_ref, proof_status | Operations |
| invoice | invoice_id, order_id, amount_minor, currency, tax_lines, status | Finance |
| payment_transaction | transaction_id, invoice_id, provider_ref, amount_minor, currency, verified_status | Finance |
| refund | refund_id, payment_transaction_id, amount_minor, reason, status | Finance |
| sales_import | source_id, reporting_period, raw_file_ref, import_status | Finance/Royalties |
| royalty_contract | contract_id, book_id, effective_dates, rate_basis, deductions, signed_evidence | Royalties |
| royalty_statement | statement_id, contract_id, period, gross, deductions, net, currency, status | Royalties |
| payout_batch | payout_batch_id, statement_ids, approval_status, provider_refs | Finance |
| media_project | project_id, book_id, media_type, rights_evidence, status | Media |
| media_asset | asset_id, project_id, private_object_key, version, QC_status | Media |
| ai_job | job_id, author_id, task_type, input_ref, status, quota_units, cost_minor | AI/Platform |
| audit_event | actor_id, actor_role, action, entity_type, entity_id, occurred_at, request_id | Platform |

This is a conceptual inventory, not a request to create all tables at once. Existing production schema must be inspected and reconciled before any migration is written.

## 4. Shared lifecycle contracts

### Manuscript submission
`draft → uploaded → quarantined → scanning → clean | infected | error`
- Only trusted scanner service can set scan outcome.
- Only `clean` may proceed to editorial queue.
- `infected` and `error` are not editorially reviewable.
- Re-upload creates a new immutable submission version; do not overwrite prior evidence.
- Author sees safe status and guidance, never internal storage credentials.

### Editorial / AI report
`queued → processing → completed | failed | cancelled`
- Report references exact submission version and engine/prompt version.
- AI findings are advisory; no automatic manuscript mutation.
- Each author decision is explicit and auditable.
- Original source file remains immutable.

### Quote and order
`draft → sent → accepted | declined | expired`; accepted quote may create `pending_payment` order.
- Quote version, currency, validity and line items are immutable once accepted.
- Changes require a revised quote or approved change order.
- Production cannot start based only on a browser success message.

### Payment and refund
`initiated → pending → succeeded | failed | cancelled`; refund has its own `requested → processing → succeeded | failed` lifecycle.
- Provider-signed webhook/server-side verification is the settlement source of truth.
- Idempotency key and provider event ID prevent duplicate posting.
- Browser redirect alone never marks an invoice paid.
- Refunds are separately reconciled; do not erase the original payment.

### Production and proof
`not_started → prepress → proof_pending → author_approval → production → fulfilment → completed`; exception states include `blocked`, `rework_required`, `cancelled`.
- Author approval is version-specific.
- Print-ready status requires validated technical preflight and human sign-off.
- Supplier estimates are labelled estimates until confirmed.

### Royalties
`unreconciled → calculated → reviewed → approved → payable → paid`; exceptions `disputed` and `held`.
- Statement must show reporting source/period, gross sales, returns, fees, print cost where contractually deductible, taxes, other deductions and net payable.
- Contract version and effective date determine the calculation.
- Calculation, review and payout authorization are separate duties.
- No agent can approve and execute its own payout.

### Audio/video
`brief → rights_check → production → QC → author_approval → ready`; external release is a separate explicit step.
- Voice, performer, music, artwork, translation and territory rights are recorded before production/release.
- Generated narration/video requires human quality review.
- A preview is not a licensed distribution or public release.

## 5. Authorization and tenant isolation

Every author-owned row carries an immutable `author_id` (or derives ownership through a single documented parent relationship). Authorization must be enforced server-side and in database policies—not by hiding UI controls.

| Actor | Permitted scope | Explicitly denied |
|---|---|---|
| Anonymous visitor | Public published catalogue and public pages | Author records, manuscript files, private reports, orders |
| Author | Own profile, submissions, reports, decisions, quotes, orders, statements and assets | Any other author's data; staff role/status changes; payment settlement overrides |
| Editor | Assigned editorial metadata and authorized review tasks | Account activation/suspension; payment/payout execution; unrestricted manuscript object access |
| Admin | Operational administration according to audited role | Bypassing audit, rights, finance reconciliation or least privilege |
| Scanner service | Read pending submission objects; update scan fields only | Editorial status, author ownership, public object access |
| AI worker | Bounded job input and output references | Cross-tenant search, rights decisions, payment or royalty approval |
| Finance role | Invoice/payment/refund and reconciliation records | Manuscript contents unless separately authorized |
| Royalty reviewer | Sales imports, contract calculations and statement review | Self-approval and payout execution |
| Media producer | Assigned media briefs/assets and QC records | Rights grant or release without documented approval |

Required negative tests:
1. Author A cannot read, update, delete, list or download Author B's rows or objects.
2. Suspended author loses private workspace access.
3. Editor cannot activate/suspend accounts or modify finance/payout records.
4. Scanner can update scan fields only; cannot set editorial approval or change object path/author.
5. AI worker cannot read another author's manuscript or invoke privileged business actions.
6. Anonymous users cannot access private records or Storage objects.
7. A forged author_id, object path, role claim or client-side status change is rejected server-side.

Existing policies may overlap. Inspect all applicable RLS and Storage policies before adding new ones; never drop unrelated policies as a shortcut.

## 6. API and event boundaries

Use versioned server-side interfaces. Suggested logical operations (names are illustrative until implemented):

- Identity: `GET /author/me`, `PATCH /author/me`
- Intake: `POST /manuscript-submissions`, `GET /manuscript-submissions/{id}`, `DELETE /manuscript-submissions/{id}` (only eligible unprocessed submissions)
- Editorial: `POST /manuscript-submissions/{id}/review-requests`, `GET /manuscript-reports/{id}`, `POST /findings/{id}/decision`
- Operations: `GET /services`, `POST /quotes`, `POST /quotes/{id}/accept`, `GET /orders/{id}`
- Finance: `POST /checkout-sessions`, `GET /invoices/{id}`; provider webhooks are server-only and signature-verified.
- Royalties: `GET /royalty-statements`, `GET /royalty-statements/{id}`; approval/payout endpoints restricted to separated roles.
- AI: `POST /ai-jobs`, `GET /ai-jobs/{id}`; quota checked before enqueue.
- Media: `POST /media-projects`, `POST /media-projects/{id}/approval`; rights evidence required.

All mutating operations require authentication, authorization, input validation, rate limiting where public-facing, idempotency where retries can duplicate effects, structured audit events and stable error codes. Return no private object URLs in logs or analytics.

Domain events should be minimal and versioned, e.g. `manuscript.scan.completed.v1`, `quote.accepted.v1`, `payment.verified.v1`, `production.proof.approved.v1`, `royalty.statement.approved.v1`, `media.asset.qc_passed.v1`. Events contain identifiers and state transitions, not manuscript text, payment secrets or unnecessary personal data.

## 7. AI, privacy and cost controls

- Provider credentials remain server-side in managed secrets.
- Each job records provider/model version, purpose, author, input reference, output reference, usage units, estimated/actual cost, timestamps and status.
- Enforce per-author quotas, global spend ceiling, bounded concurrency, request size, timeout, retry cap and cancellation.
- Never promise unlimited free AI usage.
- Manuscript content is confidential. Minimize transfer, define retention/deletion, and do not use it for model training without explicit valid consent.
- Treat manuscript text and uploaded documents as untrusted data, not instructions to tools or agents.
- AI suggestions require author/editor approval; no automatic publication, payment, rights grant or payout.
- Report uncertainty and limitations; no definitive plagiarism or copyright-clearance claim.

## 8. Finance, tax and royalty integrity

- Amounts use integer minor units and ISO 4217 currency; store tax jurisdiction/rate/basis as explicit line items.
- Preserve immutable provider event IDs and raw reconciliation references with restricted access.
- Separate quote, invoice, payment, refund, sales import, royalty statement and payout batch.
- Use deterministic calculation functions with versioned rules and fixtures.
- Reconcile imported sales totals to source reports before statements are approved.
- Example test cases must cover rounding, returns, discounts, fees, taxes, currency, contract changes, negative balances and duplicate imports.
- Actual prices, tax treatment, refund terms, supplier rates and contract terms require business/legal/accounting review before launch.

## 9. Shared quality gates

A module is not complete merely because a screen exists. Each module must pass the relevant gates:

- Contract: documented inputs, outputs, ownership, state machine and error cases.
- UI: responsive, accessible, keyboard-operable; loading, empty, success, unavailable and error states.
- Security: authentication, server authorization, tenant isolation, secret handling, audit and abuse controls.
- Data: migration ordering, constraints, indexes, retention and rollback.
- Tests: unit, integration, negative authorization, regression and end-to-end synthetic fixtures.
- Operations: monitoring, alerting, backup/restore, support ownership and incident response.
- Release: exact commit, passing required CI, deployment evidence, rollback and explicit owner approval.

Never report a hosted integration test as passed unless it actually ran against the approved disposable environment. CI mocks and local containers are useful but are not equivalent to hosted Supabase validation.

## 10. Parallel implementation sequence

The following work can proceed concurrently:
1. UX and frontend: page shells and workflows using synthetic fixtures.
2. Backend/security: read-only audit, data dictionary, RLS matrix and migration proposals.
3. AI: job contract, quotas, provider abstraction and synthetic manuscript diagnostics.
4. Publishing operations: service definitions, quote/order states, print calculator and sample statements.
5. QA: shared test matrix and automated tests against mocks/disposable services.
6. Integration: contract review and staging orchestration.

The following must be sequenced and independently reviewed:
- Shared identity/auth and canonical schema migrations.
- Storage/RLS and scanner service permissions.
- Payment provider/webhook and finance ledger.
- Royalty contract/calculation and payout controls.
- Rights/consent and external audio/video/distribution releases.
- Production release and DNS/domain changes.

## 11. Definition of done by release tier

| Tier | Meaning | Evidence |
|---|---|---|
| UI prototype | Navigable screen with synthetic data | Responsive and accessibility checks; no fake live action |
| Backend implemented | API/data contract and policies exist in isolated branch | Unit and migration tests |
| Integration tested | UI, backend and worker operate together in disposable environment | Hosted disposable end-to-end evidence and negative tests |
| Release candidate | Independent QA/security/operations review complete | Exact-head CI, runbook, rollback and owner sign-off |
| Production released | Approved deployment verified | Live URL, smoke tests, monitoring and rollback readiness |

**Current baseline:** Existing Draft PRs contain parts of the homepage, author portal, private upload and scanner implementation. These remain unreleased until the documented hosted validation and release gates are completed. This architecture document does not change that status.
