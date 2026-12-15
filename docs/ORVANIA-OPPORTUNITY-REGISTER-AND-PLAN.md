# ORVANIA PUBLISHING — Opportunity Register & Execution Plan

**Version:** 1.0  
**Date:** 2026-12-16  
**Repository:** https://github.com/mkguptaapl-pixel/ink-and-horizon  
**Parent roadmap:** `docs/ORVANIA-MASTER-DEVELOPMENT-ROADMAP.md`

## 1. Purpose

This document converts the ORVANIA opportunity list into an actionable product and business plan. It is a backlog and validation plan, not a claim that all listed services are unique or that market demand is already proven.

**Strategic position:** An author-first publishing operations platform combined with a reader discovery and access ecosystem.

**Core promise:** Authors get transparent tools and services across the life of a book; readers get better discovery, trusted information and useful ways to access and enjoy books.

## 2. Opportunity register

### A. Author opportunities

| ID | Opportunity | Product/service scope | Revenue model | Priority |
|---|---|---|---|---|
| A01 | AI Manuscript Doctor | Structure, grammar signals, consistency, pacing and chapter-level diagnostics; author-approved changes only | Per report / credits | P1 |
| A02 | Publishing Readiness Score | Readiness checklist for editorial, metadata, format, cover and production | Free basic / paid detailed | P1 |
| A03 | Professional Editing | Developmental, copy and line editing by qualified editors | Project fee | P2 |
| A04 | Proofreading | Human proofreading and correction pass | Per word / project | P2 |
| A05 | Book Formatting | Print interior and reflowable/fixed-layout eBook preparation | Per format | P1 |
| A06 | AI Cover Studio | Brief, concept generation, revisions and designer handoff | Freemium / service fee | P2 |
| A07 | Book Cost Simulator | Printing, shipping, platform fees, tax assumptions and break-even calculator | Free / premium report | P1 |
| A08 | Royalty Intelligence | Sales imports, deductions, book-wise statements and reconciliation | Subscription | P2 |
| A09 | Author Business Office | Expenses, invoices, budgets and book-wise profit/loss | Subscription | P2 |
| A10 | Book Rescue & Relaunch | Audit existing title and prepare relaunch plan | Audit fee / project | P1 |
| A11 | Author Marketing Studio | Campaign calendar, promotional copy, assets and performance tracking | Subscription / services | P2 |
| A12 | Author Website Builder | Author profile, catalogue, mailing-list capture and analytics | Subscription | P3 |
| A13 | Global Translation | Translation project management and human linguistic review | Per word / project | P3 |
| A14 | Audiobook Studio | Narration, editing, mastering and distribution preparation | Production fee / revenue share | P3 |
| A15 | Video-book Studio | Book trailers, character promos and video-book production | Production fee | P3 |
| A16 | Author Rights Centre | Rights inventory, contracts, licence periods and renewal reminders | Subscription | P2 |
| A17 | Global Rights Exchange | Verified rights listings and licensing enquiries for translation/audio/adaptation | Success commission | P4 |
| A18 | Publisher & Agent Matchmaking | Submission directory, fit guidance and submission tracking | Verified listing / subscription | P4 |
| A19 | Author Mentorship | Paid sessions with vetted editors, authors and publishing professionals | Booking commission | P3 |
| A20 | Preorders & Launch Crowdfunding | Campaign page, preorder intent, payment, refunds and fulfilment | Transaction fee | P4 |
| A21 | Book Metadata Repair | Title, description, keywords, categories and edition metadata audit | Per audit | P2 |
| A22 | Accessibility Audit | EPUB/accessibility checks, reading order, image descriptions and metadata | Per edition | P3 |
| A23 | Author Collaboration Exchange | Matching writers with illustrators, translators and co-creators | Listing / commission | P4 |
| A24 | Book Quality Audit | Print proof, eBook rendering and edition quality review | Per edition | P2 |
| A25 | Author Portfolio | Verified biography, catalogue, media kit and achievements | Free / premium | P2 |

### B. Reader opportunities

| ID | Opportunity | Product/service scope | Revenue model | Priority |
|---|---|---|---|---|
| R01 | AI Book Finder | Recommendations by genre, language, budget and reading mood | Free / premium | P2 |
| R02 | AI Reading Companion | Spoiler-controlled explanations, vocabulary and reading notes | Freemium | P3 |
| R03 | Lifetime Digital Library | Reader's purchased digital titles and access records where licensing permits | Book sales / premium | P2 |
| R04 | Global Book Club | Moderated title-based discussion groups and events | Membership / events | P3 |
| R05 | Ask the Author | Author Q&A and moderated live sessions | Premium events | P3 |
| R06 | Book Transparency Card | Accurate language, format, length, genre, content notes and accessibility details | Free / publisher service | P1 |
| R07 | Verified Reviews | Moderated reviews with purchase verification where evidence exists | Free | P2 |
| R08 | Book Exchange | Used-book listing, exchange and donation workflows | Transaction fee | P4 |
| R09 | Book Discovery Box | Curated monthly physical book bundles | Subscription / margin | P4 |
| R10 | Read Along | Synchronised licensed text and audiobook playback | Subscription / audio sales | P4 |
| R11 | Reading Habit Coach | Goals, progress and reading challenges | Free / premium | P3 |
| R12 | Read & Earn Rewards | Sponsored reading challenges and transparent reward rules | Sponsorship | P4 |
| R13 | Book Collectors Club | Signed, numbered and special editions with authenticity records | Product margin | P3 |
| R14 | Interactive Fiction | Author-controlled branching stories and alternate endings | Premium content | P4 |
| R15 | Family Reading Account | Parent-managed profiles and age-appropriate settings | Subscription | P3 |
| R16 | Regional Language Library | Search and discovery across supported Indian languages | Book sales / partnerships | P2 |
| R17 | Accessible Reading | Compatible formats, text-to-speech support and reader preferences | Free / premium | P3 |
| R18 | Adopt a Library | Sponsored book donations and verified institutional fulfilment | Corporate sponsorship | P3 |
| R19 | Reader Recommendations | Reader-curated lists and disclosed affiliate referrals | Affiliate commission | P3 |
| R20 | Personal Book Archive | Catalogue physical and digital books, notes and reading status | Free / premium | P3 |

**Priority meanings:** P1 = foundation / early commercial validation; P2 = next product releases; P3 = expansion after core operations; P4 = marketplace or operationally complex opportunity. Priority is a strategic hypothesis, not a measured market score.

## 3. Recommended launch portfolio

Do not build all 45 opportunities at once. Start with a small set that reuses the existing website, author portal, Supabase foundation and manuscript work already underway.

### Wave 0 — Stabilise existing development
- Complete and verify Phase 1 public-site baseline.
- Review current PRs individually; do not merge unreviewed prototypes in bulk.
- Confirm authentication, Supabase schema/RLS, private storage and CI.
- Publish service descriptions only when fulfilment capability and terms are real.

**Exit gate:** Existing public site and auth remain functional; required CI passes; security baseline documented.

### Wave 1 — First sellable author services
Build:
1. A02 Publishing Readiness Score.
2. A01 AI Manuscript Doctor (diagnostic report only at first).
3. A05 Book Formatting.
4. A07 Book Cost Simulator.
5. A10 Book Rescue & Relaunch.
6. R06 Book Transparency Card.
7. A25 Author Portfolio.

**Why first:** These address understandable customer problems, can be sold as bounded services and do not require a large two-sided marketplace.

**Exit gate:** Working author enquiry/order flow; clear deliverables and prices; manuscript privacy; human review option; cost calculator assumptions disclosed; customer support and refund terms published.

### Wave 2 — Author operations and repeat use
Build:
- A08 Royalty Intelligence.
- A09 Author Business Office.
- A16 Author Rights Centre.
- A21 Book Metadata Repair.
- A24 Book Quality Audit.
- R03 Lifetime Digital Library (only for titles ORVANIA is legally authorised to deliver).
- R07 Verified Reviews.

**Exit gate:** Reconciled sample statements; immutable audit events for sensitive financial changes; rights and access controls; review moderation.

### Wave 3 — Reader growth and professional network
Build:
- R01 AI Book Finder.
- R16 Regional Language Library.
- R04 Global Book Club.
- R05 Ask the Author.
- R11 Reading Habit Coach.
- A19 Author Mentorship.
- R18 Adopt a Library.

**Exit gate:** Reader privacy controls, moderation operations, verified partners, measurable repeat usage and clear unit economics.

### Wave 4 — High-complexity monetisation
Build only after demand and legal/operational readiness:
- A13 Global Translation.
- A14 Audiobook Studio.
- A15 Video-book Studio.
- A17 Global Rights Exchange.
- A18 Publisher & Agent Matchmaking.
- A20 Preorders & Launch Crowdfunding.
- R08 Book Exchange.
- R09 Book Discovery Box.
- R10 Read Along.
- R12 Read & Earn Rewards.
- R13 Book Collectors Club.
- R14 Interactive Fiction.
- R15 Family Reading Account.
- R22 Author Collaboration Exchange.

**Exit gate:** Contracts, licensing, payment/refund/tax workflows, fulfilment capability, moderation and support are ready.

## 4. Implementation plan by workstream

| Workstream | First deliverables | Depends on |
|---|---|---|
| Product & UX | Sitemap, service pages, author/readers journeys, acceptance criteria | Current site audit |
| Frontend | Responsive service catalogue, enquiry flow, author dashboard screens | UX and API contracts |
| Backend & security | Author-scoped records, RLS, private storage, audit events | Schema review |
| AI platform | Manuscript diagnostic job, quotas, cost meter, approval workflow | Secure worker and storage |
| Publishing operations | Packages, costing assumptions, order statuses, service fulfilment SOP | Supplier/process validation |
| Reader experience | Catalogue metadata, transparency card, reader accounts | Rights and catalogue data |
| QA/DevSecOps | Regression, RLS, storage, accessibility, security and release tests | Each feature contract |
| Integration | End-to-end journeys, staging verification and release checklist | All workstreams |

## 5. Core data domains to plan (not an instruction to migrate immediately)

- Users, roles, author profiles and reader profiles.
- Books, editions, contributors, metadata and rights.
- Manuscript submissions, file versions, quarantine records and processing jobs.
- AI reports, findings, accepted/rejected suggestions and usage ledger.
- Service catalogue, package versions, enquiries, quotes and orders.
- Production specifications, print estimates, proofs and fulfilment records.
- Payments, refunds, expenses, sales imports and royalty statements.
- Reader purchases, licence/access entitlements, reviews and reading activity.
- Events, communities, mentorship bookings and partner listings.
- Audit events, consent records, retention/deletion requests and support tickets.

Every domain needs explicit ownership, retention rules, permissions and auditability. Do not add all tables in one migration. Create domain-by-domain reviewed migrations with rollback plans and isolated tests.

## 6. Opportunity validation before development

For each opportunity, complete this validation:
1. Interview at least 10 target users for the specific problem.
2. Review at least 5 direct or adjacent competitor offerings and current prices.
3. Create a landing page or clickable prototype describing the exact deliverable.
4. Ask for a real commitment: paid pilot, preorder, booking deposit where lawful, or signed institutional expression of interest.
5. Deliver manually to 3–5 pilot customers before automating.
6. Measure delivery time, direct cost, support burden, customer satisfaction and repeat demand.
7. Build software only when the manual process is repeatable and unit economics are plausible.

### Suggested discovery sample
- 30 Indian independent authors across first-time, experienced and previously published groups.
- 20 readers across print, eBook and audiobook habits.
- 10 authors with published books but weak sales.
- 5 schools, colleges or libraries for institutional demand.

These are proposed research sample sizes, not completed interviews or market findings.

## 7. Business model and pricing principles

Potential revenue streams:
- One-time author service fees.
- Monthly/annual author SaaS subscriptions.
- Metered AI credits for expensive processing.
- Production and fulfilment margin.
- Reader book sales and premium features.
- Marketplace listing and successful transaction fees.
- Institutional and corporate sponsorship.

Pricing rules:
- Display inclusions, exclusions, delivery times, revision limits and refund terms.
- Separate estimated costs from confirmed supplier quotes.
- Do not guarantee sales, royalties, bestseller status or rights deals.
- Do not charge authors for unverified distribution or media placement.
- Show gross sales, fees, taxes, production costs and net payable separately.
- Keep author data export available and do not hold manuscripts hostage to a subscription.

## 8. Success metrics

### Author funnel
- Enquiry-to-paid-service conversion.
- Time from manuscript submission to first report.
- Service delivery time and rework rate.
- Repeat purchase rate.
- Author satisfaction and complaint resolution time.

### Reader funnel
- Catalogue search-to-book-detail conversion.
- Book-detail-to-purchase conversion where checkout exists.
- Reader repeat visits and repeat purchases.
- Review quality/moderation rate.
- Digital access/support incident rate.

### Business health
- Revenue by service and customer group.
- Contribution margin after labour, AI, payment, print and shipping costs.
- Refund and chargeback rate.
- AI cost per completed report.
- Support hours per order.
- Partner fulfilment and on-time delivery rate.

Set numerical targets only after collecting a baseline from pilots.

## 9. Risk and control register

| Risk | Required control |
|---|---|
| Manuscript leakage | Private storage, quarantine, encryption, least-privilege access and cross-author tests |
| AI hallucination or damaging edits | Findings labelled as suggestions; original preserved; author approval |
| Uncontrolled AI costs | Quotas, metering, budgets, bounded queues and admin alerts |
| Copyright/rights disputes | Rights declarations, contracts, evidence and takedown process |
| Fake reviews | Moderation, abuse reporting and verified-purchase labels only when verified |
| Royalty disputes | Source reconciliation, transparent deductions and immutable audit history |
| Print quality/late fulfilment | Proof approval, supplier SLAs, tracking and complaint/refund process |
| Marketplace fraud | Partner verification, escrow/payment-provider review where appropriate, dispute handling |
| Accessibility misrepresentation | Documented test scope; never certify untested formats |
| Privacy and child safety | Data minimisation, consent, parental controls and moderation before family/community features |

## 10. Immediate next actions for the existing repository

1. Treat `docs/ORVANIA-MASTER-DEVELOPMENT-ROADMAP.md` as the master engineering sequence.
2. Review the current Phase 1 PR and resolve its actual CI failures before expanding public scope.
3. Ask UX workstream (#3) to create service catalogue and author/reader journey requirements for Wave 1.
4. Ask backend/security (#5) to define the minimum author-scoped data model and RLS tests needed for manuscript reports, service enquiries and orders.
5. Ask AI platform (#6) to scope the first manuscript diagnostic as a bounded, metered job with no automatic manuscript overwrite.
6. Ask publishing operations (#7) to define deliverables, time estimates, cost assumptions and draft pricing for the first five paid services.
7. Ask QA (#8) to define acceptance tests for upload privacy, report generation, cost calculations, enquiry/order flow and mobile UX.
8. Integration (#9) sequences the PRs and verifies the end-to-end flow.
9. Start reader-facing marketplace/community development only after the author service workflow is stable.

## 11. Definition of done for every opportunity

An opportunity is not complete because a menu item or mockup exists. It is complete only when:
- A validated customer problem and target user are documented.
- Scope, deliverable and price/revenue model are clear.
- UI, backend, permissions and operational workflow work end-to-end.
- Privacy, rights, payment and support implications are addressed.
- Automated tests and manual acceptance checks pass.
- User-facing terms and limitations are published.
- Usage, costs and outcomes can be measured.
- Owner approves production release.

**Decision:** Start with Wave 0 and Wave 1. Keep the remaining opportunities in the validated backlog; do not implement all services in parallel.
