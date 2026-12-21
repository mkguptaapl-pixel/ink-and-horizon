# ORVANIA Author Project & Contract Workflow Studio

## Current prototype

The `author-project-contract-workflow.html` page is a browser-only planning workspace linked from the author dashboard.

Current capabilities:
- Author/book project intake: project title, author, optional contact reference, language, genre, approximate word count, target date and goals.
- Itemised scope/quotation assumptions: deliverable, quantity, unit, user-entered rate, currency, tax note and scope/exclusions note.
- Totals grouped by currency; no implicit foreign-exchange conversion.
- Project stage tracking from enquiry and review through quotation/agreement review, schedule approval, production, author review and completion.
- Separate quotation review and agreement-readiness checklists.
- Milestone plan with target dates and local status.
- Synthetic example project and user-triggered JSON dossier export.

All data remains in browser memory and is lost when the page closes. The JSON export is a project planning record only. It is not sent to ORVANIA or stored in a database.

## Legal and commercial boundary

The prototype does not create or issue a binding quotation, contract, invoice, service order, payment request, royalty agreement or legal opinion. It does not capture signatures, verify parties, confirm copyright, collect payment or authorise production.

A checked agreement checklist is not proof that a contract is enforceable or signed. A workflow stage such as "Approved to schedule" is only a local label; it is not a real company approval. Any real engagement requires the authorised contracting entity, approved pricing, signed terms and recorded approval under the publisher's operating procedures.

Rates in the estimator are user-entered assumptions. Taxes, withholding, expenses, discounts, revision rounds, third-party licences, supplier charges and other costs are not included unless specifically added as scope lines. Cross-currency totals are intentionally kept separate.

## Proposed operational workflow

1. **Enquiry intake:** receive author contact through an approved secure route, record consent and create a case reference.
2. **Identity and ownership checks:** verify the author or authorised representative, co-author arrangements and rights to submit the work.
3. **Triage:** classify genre, word count, language, format, service needs and target schedule.
4. **Manuscript eligibility:** use the authorised private upload route, malware quarantine and editorial intake checks before any review.
5. **Scope design:** define exact deliverables, formats, exclusions, revision count, responsibilities, dependencies and acceptance criteria.
6. **Supplier/resource estimate:** obtain verified quotes and capacity availability for editing, design, printing, translation and media.
7. **Quotation approval:** calculate itemised price, currency, taxes, milestones, expenses and expiry; require finance/operations approval.
8. **Agreement drafting and review:** assemble approved clauses, rights grants, confidentiality, IP ownership, payment, refund, cancellation, timeline, warranty, liability and dispute provisions.
9. **Signature and commencement:** use an approved e-signature or wet-sign process; verify all signatories and effective dates; only then create a delivery project.
10. **Project execution:** track milestone evidence, review cycles, customer approvals, change requests, supplier jobs and blockers.
11. **Completion and closure:** record final deliverables, acceptance, outstanding payments, rights records, retention schedule and support route.

## Suggested production entities

- `author_enquiry`: enquiry source, customer identity, consent, title, category, status and owner.
- `project_intake`: validated brief, manuscript version, language, genre, word count and target timeline.
- `project_scope`: deliverable, quantity, unit, exclusions, revision policy and acceptance criteria.
- `scope_estimate_line`: currency, rate basis, tax, discount, external costs and assumptions.
- `quotation`: immutable version, line totals, tax, validity, author response, approver and issued timestamp.
- `contract_template`: legal template version, jurisdiction, approved clauses and owner.
- `contract`: exact quotation/scope version, parties, term, territory, rights schedule, payment milestones and status.
- `contract_signature`: signer identity, signing method, evidence, timestamp, document checksum and verification status.
- `project`: contract-linked delivery record, owner, stage, schedule, budget and health status.
- `project_milestone`: owner, due date, dependency, evidence, status and approval.
- `change_request`: requested change, scope/price/timeline impact, author consent and approver.
- `supplier_assignment`: supplier, quote/contract, deliverable, cost, currency, due date and status.
- `project_approval`: actor, role, decision, scope version, evidence and timestamp.
- `project_audit_event`: immutable event, actor, entity version, outcome and reason.

## Required state separation

Keep enquiry, quotation, agreement, project execution and finance states distinct. For example:

- Enquiry: `new → triaged → needs_information → qualified / declined`
- Quotation: `draft → internal_review → approved_to_issue → issued → accepted / rejected / expired / superseded`
- Agreement: `draft → legal_review → approved_to_send → sent → partially_signed → executed / declined / expired / terminated`
- Project: `not_started → scheduled → active → author_review → revision → accepted → completed / on_hold / cancelled`
- Finance: `not_invoiced → invoice_draft → invoice_issued → partially_paid → paid / overdue / refunded`

Do not infer payment from an accepted quote, project start from a sent agreement, or legal approval from a checked checklist. State transitions must be server-authorised and audited.

## Privacy, security and governance

- Enforce author/tenant isolation, staff-role separation and cross-author negative tests.
- Store manuscript files, identity evidence, contracts and signatures in separate private storage paths with least-privilege access.
- Never include manuscript text, government ID, bank details, passwords, one-time codes or payment credentials in ordinary project comments or exports.
- Verify party authority and rights ownership; do not infer legal capacity from an email address or author profile.
- Use immutable contract/quote versions, checksums and signed-document evidence.
- Keep legal review, commercial approval, author acceptance, finance clearance and production release as separate approvals.
- Require dual approval for price overrides, discounts, exclusivity, rights transfers and supplier commitments.
- Log metadata and decision events, not confidential manuscript content.
- Define retention, deletion, legal hold and audit rules with qualified legal/privacy staff.
- Use idempotent actions for signature callbacks, invoice creation and project transitions.

## Release gates

1. Approve contracting entity, jurisdiction and legal templates.
2. Approve commercial pricing/tax rules, quotation expiry and refund/cancellation policies.
3. Implement secure author identity, intake consent and private manuscript quarantine.
4. Implement immutable quote/contract versions and verified signature evidence.
5. Implement finance approvals, invoice lifecycle and payment reconciliation.
6. Implement rights schedule, third-party permissions and royalty clauses.
7. Implement milestone/acceptance evidence and change-request approval.
8. Add role-based access, RLS, audit, retention, backup and incident response.
9. Validate end-to-end flows for quote expiry, signature failure, partial signature, change order, cancellation, refund and disputes.
10. Complete legal, finance, privacy, security and operational sign-off before production launch.

## Current release boundary

This prototype does not issue quotations, sign contracts, invoice, take payment, commit suppliers, start customer work or approve publication. No live CRM, e-signature, payment service, production database, customer data, legal template or deployment has been changed.
