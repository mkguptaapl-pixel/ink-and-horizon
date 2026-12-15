# ORVANIA PUBLISHING — Legal and Privacy Review Checklist

**Status:** Draft review checklist. The public legal information pages are not approved legal advice or a final publishing contract.

## Before publishing the legal pages as final

- [ ] Confirm the exact legal name and legal form of the operating entity.
- [ ] Confirm the registered/business address and the jurisdiction that should govern website terms.
- [ ] Confirm the public contact email and the person/team responsible for privacy requests.
- [ ] Have an India-qualified lawyer review the Privacy Policy, Terms of Use and publishing agreement template against applicable law, including the Digital Personal Data Protection framework and any rules in force on the launch date.
- [ ] Confirm the actual hosting, email, database, CDN, font and other service providers and link to their current privacy documentation.
- [ ] Verify whether the hosting provider or integrations set cookies, retain access logs, collect IP/device information or use analytics.
- [ ] Confirm mailbox access controls, retention, backup and deletion practices for enquiry emails.
- [ ] Define a secure manuscript intake channel before inviting authors to submit unpublished or confidential work.
- [ ] Define the process for privacy requests, complaints, correction, deletion and incident escalation.
- [ ] Confirm whether any data is transferred or accessed outside India and document the applicable safeguards.
- [ ] Review the public enquiry form, consent wording and privacy notice together after any backend or CRM integration is added.

## Before signing authors

- [ ] Identify the contracting parties and their authority to sign.
- [ ] Define services, deliverables, revision rounds, acceptance criteria, timelines and dependencies.
- [ ] Specify copyright ownership and every licence/permission requested, including formats, territories, languages, duration and exclusivity.
- [ ] Define manuscript confidentiality, file transfer, access, retention, return and deletion.
- [ ] Define author approvals for editorial changes, cover, metadata, proofs and final files.
- [ ] Itemise service fees, taxes, third-party charges, printing, shipping, advertising, payment milestones, cancellation and refunds.
- [ ] Define ISBN responsibility, publisher/imprint identification, retailer accounts and distribution responsibilities.
- [ ] Define sales reporting, gross receipts, retailer fees, discounts, refunds, taxes, print/fulfilment costs, permitted deductions, royalty rate, payment threshold and payment schedule.
- [ ] Define termination rights, treatment of work in progress, rights reversion and file handover.
- [ ] Define complaint handling, governing law, jurisdiction and dispute resolution.
- [ ] Ensure no guarantee of sales, rankings, reviews, media coverage, platform acceptance or income is implied unless a specific enforceable commitment is intentionally made.

## Operational guardrails

- Public enquiry form currently prepares a mailto message in the visitor's email application; it does not submit form fields to a website endpoint or store them in the site database.
- The public website reads only public catalogue records through the configured Supabase client and public row-level security policies.
- Do not add manuscript uploads, CRM storage, analytics, payment collection or marketing email without updating the privacy notice, security design and tests first.
- Do not publish fixed prices until actual service costs, scope boundaries and third-party charges have been validated.
- Do not merge the phase branch or deploy to production without the owner's explicit approval.
