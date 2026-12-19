# ORVANIA PUBLISHING

**Where Every Story Begins.**

Official website and publishing platform for ORVANIA PUBLISHING — an author-first home for books, independent voices, and stories in print and digital formats.

Explore the public catalogue, discover authors, compare publishing routes, and start an author enquiry:
[Visit the ORVANIA PUBLISHING website](https://orvaniaglobal.com/).

## Platform overview

- Responsive public homepage, book catalogue, author profiles, and bilingual English/Hindi interface.
- Publishing routes for selective traditional publishing consideration and author-funded self-publishing.
- Three indicative service pathways: Book Ready, Author Complete, and Author Signature. All fees are confirmed through a written, project-specific quotation; no unverified fixed prices are advertised.
- Separate admin portal with role-checked access for catalogue and enquiry operations.
- Author registration, email verification, sign-in, recovery, and a private workspace are implemented in the development branch and remain disabled until the approved Supabase environment and operational release checks are complete.
- A private manuscript upload/list/download/delete workflow and owner-scoped Storage migration are now implemented in draft PR #60; they are not live and remain gated on CI, disposable hosted Storage/RLS validation, and review of existing Storage policies.
- A private manuscript quarantine metadata workflow is implemented: uploads begin scan-pending and editorial-review-blocked; a trusted service role must record a clean scan before authors can queue review or staff can change review status. Automated malware scanning, scanner integration, staff access to manuscript file contents, contracts, invoices, and royalty statements are not implemented. Staff can see workflow metadata only, not download manuscript files. A seven-stage author-visible project tracker with Admin/Editor status updates, plus Admin-only author account activation/suspension controls with database audit fields, are implemented in draft PR #60 and await exact-head CI and hosted disposable validation.

## Current development status

The author journey and package pages are in pull request #60. PR #60 includes author registration/recovery UI, private manuscript storage, and a seven-stage project milestone tracker. The latest changes are awaiting exact-head CI; do not treat prior green runs as proof of the latest changes. The branch also includes sitemap, robots policy, and a branded 404 page.

- [Author journey and packages — PR #60](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/60)
- [Homepage refresh — PR #59](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/59)
- [Website and secure enquiry foundation — PR #55](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/55)

A feature is not considered live until its production configuration, security, operational process, and release checks are complete. Development-branch changes do not automatically mean the public domain has been updated.

## Legal and operational readiness

The Privacy Notice is a draft for operational and legal review, not a final policy. Confirm the operating entity, contact details, data retention, service providers, author agreements, rights, refunds, taxes, and fulfilment before accepting live enquiries or payments. See [the legal and launch checklist](docs/ORVANIA-LEGAL-REVIEW-CHECKLIST.md).

## Development

The public website is built with HTML, CSS, and JavaScript. Supabase is used for selected authentication, catalogue, and planned enquiry functionality. Browser tests use isolated fixtures; database migration/security tests run against ephemeral PostgreSQL in GitHub Actions. Never commit passwords, service-role keys, private tokens, or other secrets.

## Product and delivery plans

- [Cost-controlled hosting and hybrid operations architecture](docs/ORVANIA-COST-CONTROLLED-HOSTING-ARCHITECTURE.md)
- [Master Prompt implementation map](docs/ORVANIA-MASTER-PROMPT-IMPLEMENTATION-MAP.md)
- [Author authentication and private workspace setup](docs/ORVANIA-AUTHOR-AUTHENTICATION-SETUP.md)
- [Master development roadmap](docs/ORVANIA-MASTER-DEVELOPMENT-ROADMAP.md)
- [Opportunity register and execution plan](docs/ORVANIA-OPPORTUNITY-REGISTER-AND-PLAN.md)
- [Legal and policy review checklist](docs/ORVANIA-LEGAL-REVIEW-CHECKLIST.md)

## Branding

The public-facing brand is **ORVANIA PUBLISHING**. The GitHub repository slug is a technical identifier and may be renamed separately after deployment and link dependencies are checked.
