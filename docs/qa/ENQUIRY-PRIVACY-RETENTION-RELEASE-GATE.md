# Public Enquiry Privacy and Retention Release Gate

Status: draft operational checklist only. This is not a published privacy notice, legal advice, or approval to collect personal data.

## Current website behaviour (verified in the reviewed branch)

The homepage `index.html` enquiry form currently builds a `mailto:` link and opens the visitor's configured email application. It does not submit the form to the Supabase public-enquiry Edge Function and does not write the form values to the ORVANIA database. The page's current helper text says the enquiry is prepared on the visitor's device. The reviewed form markup has no privacy-notice link or explicit consent checkbox; therefore it is not ready to be wired to the proposed API, whose validation requires an affirmative `privacyConsent` value.

The proposed Supabase intake and Admin inbox are separate, unreleased functionality. Do not describe them as live until the owner approves and the hosted release gates pass.

## Current form UI gaps before any future connection

- Add a visible link to the owner-approved privacy notice beside the submit action.
- Add an unchecked, explicit consent control with owner-approved wording; do not pre-check it.
- Ensure the form's required-field and error states are accessible on desktop and mobile.
- Wire the consent value to the backend's required `privacyConsent: true` field only after the notice and wording are approved.
- Keep the existing email-draft behaviour clearly labelled until a separately approved server-side integration is released.

These are implementation requirements, not permission to collect or transmit enquiry data.

## Data-flow distinction

| Flow | Data handling | Release status |
|---|---|---|
| Current homepage form | Visitor's browser prepares an email draft addressed to ORVANIA. Sending and subsequent email-provider storage are controlled by the visitor and their email provider. | Existing client-side behaviour; no server-side ORVANIA intake demonstrated by this form. |
| Proposed Edge Function | Would receive author name, email, book title, publishing type, message and consent, then write an enquiry record. | Not approved for production; hosted IP provenance and disposable Auth/RLS checks remain open. |
| Proposed Admin inbox | Would allow authorised Admins to view enquiry records and update workflow status. | Not approved for production; hosted Auth/JWT/RLS and operational controls remain open. |

## Owner decisions required before any server-side collection

Record an explicit decision for every item. Do not infer an answer or silently choose a default.

- [ ] Data controller / legal entity name and registered or correspondence address.
- [ ] Privacy contact email and a process for handling privacy requests.
- [ ] Exact purposes for collecting each field (name, email, book title, publishing type, message).
- [ ] Whether consent is the intended basis for this enquiry flow; exact consent wording and how consent evidence is retained.
- [ ] Whether any fields are optional, and whether the form should accept enquiries from minors.
- [ ] Retention period for unreviewed enquiries.
- [ ] Retention period for enquiries marked in review, responded or closed.
- [ ] Deletion schedule, deletion owner, backup/log deletion limits and evidence of deletion.
- [ ] Approved Admin identities, least-privilege access, account offboarding and periodic access review.
- [ ] Hosting, database, email and other processor/vendor list, including applicable data location and cross-border processing review.
- [ ] Security incident contact and response/escalation process.
- [ ] Whether the organisation will support access, correction, withdrawal, erasure or grievance requests, and the operational route for each.
- [ ] Legal review of the final notice and collection flow for the jurisdictions in which ORVANIA operates and solicits readers/authors.

## Minimum public notice content to prepare

Before enabling a server-side form, publish a clear notice adjacent to the submit control and link a complete privacy notice. The final text must be approved by the owner and reviewed for legal adequacy. It should explain:

1. Who is collecting the information and how to contact them.
2. Which fields are collected and which are optional or required.
3. The specific purpose of each field and what happens after submission.
4. The chosen legal basis / consent mechanism and how a person can withdraw or make a request.
5. Who can access the information and which service providers process it.
6. Where the information is processed or stored, where relevant.
7. The approved retention periods and deletion approach, including any limits for backups or security logs.
8. How to raise a privacy concern or request.
9. Whether the form is intended for adults only and what to do if a minor submits information.

Do not publish placeholder language as if it were a complete policy. Do not claim encryption, deletion, data residency, legal compliance or confidentiality guarantees unless independently verified.

## Release acceptance evidence

The public server-side enquiry route remains disabled until all of the following are recorded:

- [ ] Owner-approved final privacy notice and adjacent consent wording.
- [ ] Owner-approved retention schedule with concrete periods and named deletion owner.
- [ ] Documented data-flow and vendor/processor review.
- [ ] Named Admin users and verified least-privilege access.
- [ ] Disposable hosted Supabase Auth/JWT/RLS test results.
- [ ] Exact-route client-IP provenance and spoofing test results; inconclusive is not a pass.
- [ ] Operational response, privacy-request and incident-handling process.
- [ ] Owner's explicit written approval to connect the form and deploy the function/migrations.

## Prohibited until approval

- Do not connect the current homepage form to the proposed Edge Function.
- Do not set `CLIENT_IP_HEADER_TRUST_CONFIRMED=true` based only on documentation or local tests.
- Do not collect real author enquiries for testing.
- Do not create Admin accounts, deploy migrations, change DNS, enable paid services or expose an inbox without separate owner approval.
- Do not invent a retention duration or claim this checklist is legal sign-off.

## Review record

- Owner decision / approver:
- Legal reviewer (if engaged):
- Notice version and approval date:
- Retention schedule version and approval date:
- Hosted test evidence links:
- Final release decision:
