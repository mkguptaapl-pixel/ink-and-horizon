# ORVANIA Marketing, Distribution & Author Growth Studio

## Current prototype

The `marketing-distribution-growth-studio.html` page is a browser-only planning prototype linked from the author dashboard. It does not integrate with any external provider.

Current capabilities:
- Book launch brief: title, author, genre, format, target market, launch date, objective, reader promise and audience description.
- Distribution/channel tracker: user-editable channel name, format, territory, research/submission/live status and verification notes.
- Campaign calendar: planned activity, date, channel and status.
- Reviewer/media outreach tracker: outlet/event name, outreach type and status; it intentionally does not collect email addresses or private contact data.
- Promotional asset checklist: cover, metadata/keywords, author bio, landing page, social pack, press kit, newsletter, excerpt and review-copy plan.
- Scenario calculator: user-entered planned spend, estimated net contribution per copy and hypothetical copies; calculates break-even copies, contribution after spend and scenario ROI.
- Rights and release checklist.
- Local JSON growth-plan export with a clear prototype disclaimer and without private contact details.

All working information is temporary page state. It is not uploaded, stored, synced or transmitted. Export is initiated by the user and remains on the local device.

## Provider and distribution boundary

Names such as Amazon KDP, Apple Books, Google Play Books, Kobo and Ingram/print partners may appear as editable research placeholders. Their appearance is not an endorsement, verification of current service, confirmation of eligibility, guarantee of country/format coverage, statement of fees or proof of an approved account. Provider policies, exclusivity, discounts, returns, territories, pricing, payment and content requirements must be checked against each provider's current official terms at the time of a real submission.

No APIs, credentials, publisher accounts, retailer listings, book uploads, metadata submissions, email campaigns, social posts, influencer outreach, paid ads or sales/royalty feeds are connected.

## Campaign model

A practical campaign should have:
1. A defined reader promise and target reader.
2. A rights-cleared, final book/edition and accurate metadata.
3. A channel plan that separates retail distribution from discovery/marketing.
4. A dated launch timeline with owners and evidence.
5. A campaign asset pack with approved copy and visual rights.
6. A measurable budget and carefully defined assumptions.
7. A post-launch review based on actual provider reports, not assumed estimates.

The calculator uses:

- `net contribution before campaign spend = hypothetical copies × estimated net contribution per copy`
- `estimated contribution after campaign spend = net contribution before spend − planned campaign spend`
- `break-even copies = ceiling(planned campaign spend ÷ estimated net contribution per copy)` when net contribution is positive
- `scenario ROI = (estimated contribution after campaign spend ÷ planned campaign spend) × 100` when planned spend is positive

These outputs are only arithmetic over user-entered assumptions. They are not sales projections, marketing performance predictions, accounting results, tax advice or guaranteed ROI. The per-copy contribution input must reflect the user's chosen treatment of platform fees, printing, discounts, refunds, taxes and other costs. Any omitted costs make the scenario incomplete.

## Suggested production architecture

Potential future entities:
- `marketing_campaign`: author/tenant, book edition, objective, market, time window, budget ceiling and approval state.
- `campaign_channel`: channel type, provider, territory, format, eligibility research, submission status and verification timestamp.
- `campaign_task`: owner, due date, channel, dependencies, evidence and status.
- `campaign_asset`: asset type, version, checksum, rights/licence, approved copy, dimensions and final-review status.
- `media_outreach`: outlet, pitch type, consented contact reference, contact history, disclosure and outcome.
- `campaign_spend`: authorised budget, transaction reference, invoice, currency and reconciliation state.
- `campaign_performance_import`: source provider, statement period, raw-file checksum, mapping version and reconciliation state.
- `distribution_submission`: book/edition version, metadata snapshot, provider, territory, submission receipt, validation issues and live status.
- `sales_import`: provider report, edition/ISBN mapping, sales/returns/adjustments, currency, exchange-rate source and import status.
- `rights_clearance`: asset/content/right, territory, term, media, consent/evidence, expiry and reviewer.

## Privacy, rights and marketing safeguards

- Enforce author/tenant isolation for campaigns, media assets, outreach records, budgets and imported sales.
- Require permission for cover art, fonts, author photographs, quoted text, testimonials, review excerpts, endorsements and music/SFX.
- Separate editorial approval, rights approval, campaign approval, spend approval and retailer submission/release.
- Mailing lists require lawful collection, clear consent, secure storage, unsubscribe handling, suppression lists and retention controls.
- Do not scrape personal email addresses or automate unsolicited bulk outreach. Keep human approval for individual pitches.
- Avoid false reviews, incentivised undisclosed reviews, fabricated awards/endorsements, misleading sales claims and unauthorised use of reviewer quotes.
- Keep ad account credentials and payment instruments server-side in approved integrations; never ask authors to paste access tokens into this interface.
- Campaign spend must have an approved cap, role-based authority, ledger entry, invoice/receipt and reconciliation.
- Import actual sales/marketing data only from authorised provider exports or scoped APIs. Preserve original report, checksum, currency, timezone, mapping and reconciliation trail.

## Future workflow

`draft → brief_approved → rights_check → assets_in_progress → channel_research → campaign_review → budget_approved → scheduled → active → performance_review → closed`

Distribution submissions and marketing activity are separate workflows. A marketing campaign must not mark a book as distributed or published. Retailer listing status must be based on provider confirmation, and final release requires an authorised human.

## Activation gates

1. Confirm book/edition ownership, rights, territory and provider eligibility.
2. Approve brand, campaign copy, claims, metadata, cover and marketing assets.
3. Implement authenticated role-based access and cross-author RLS tests.
4. Implement secure file storage, rights/licence evidence, versioning and retention.
5. Define consent-based mailing list and outreach policy.
6. Add provider integrations only after review of scopes, terms, security, privacy and any applicable costs.
7. Add spend approval, caps, finance ledger, invoices and reconciliation before paid campaigns.
8. Add verified sales/performance imports with audit and reconciliation.
9. Add human approval for retailer submission, campaign activation and release.
10. Complete security, legal, QA, monitoring, rollback and incident response reviews.

## Current release boundary

This prototype does not make a book available for sale, verify distribution, publish marketing material, send emails, run advertisements, issue invoices, collect sales data or pay royalties. A complete checklist is not a legal clearance or publication approval. No production database, DNS, account credentials, payment service or live website deployment has been changed.
