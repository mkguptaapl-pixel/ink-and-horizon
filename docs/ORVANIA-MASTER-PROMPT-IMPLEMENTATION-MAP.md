# ORVANIA PUBLISHING — Master Prompt Implementation Map

**Source:** User-provided `ORVANIA PUBLISHING — COMPLETE MASTER PROMPT` (35 sections)  
**Review date:** 18 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Status:** Requirements traceability and delivery sequencing. This is not a statement that all listed products, agents or services are live.

## 1. Purpose and authority

This document translates the Complete Master Prompt into an implementable delivery sequence and maps its requirements to existing repository documents, issues, pull requests and acceptance evidence.

The Master Prompt is the long-term product direction. The existing roadmap, specialist specifications, issue register and security designs remain the engineering sources of detail. Where these documents overlap, consolidate rather than create duplicate tables, policies, dashboards or agent definitions.

The following status labels must be used consistently:

- **Implemented + tested:** code exists and the stated test evidence passed for the exact commit.
- **Implemented in draft PR:** code exists on a review branch; it is not in `main` and is not production-live.
- **Specified:** design/documentation exists; no working runtime is implied.
- **Prototype:** limited proof of concept; not production-ready.
- **Blocked:** depends on human decision, external account/provider, legal review, hosted validation or another milestone.
- **Not started:** no verified implementation.

A green CI run proves only the tested scope and commit. It does not prove hosted deployment, production security, business readiness or operational delivery.

## 2. Existing repository work to reuse

Do not recreate these workstreams:

| Existing asset / workstream | What it already covers | How the Master Prompt uses it |
|---|---|---|
| `docs/ORVANIA-MASTER-DEVELOPMENT-ROADMAP.md` | Product direction, phased platform build, release gates | Parent engineering sequence; update when milestones change |
| `docs/ORVANIA-OPPORTUNITY-REGISTER-AND-PLAN.md` | Author and reader opportunities, phased commercial validation | Product opportunity backlog; validate willingness to pay before building complex marketplaces |
| `docs/ORVANIA-AGENT-TEAM.md` | Coordinator, UX, Frontend, Backend/Security, AI, Publishing Ops, QA/DevSecOps roles | Base operating model for specialist role definitions and hand-offs |
| Draft PR #39 specifications | UX, backend/security, AI platform, publishing operations, QA strategy and integration plan | Detailed acceptance criteria for the corresponding departments |
| Draft PR #40 documents | Master issue register, page/functionality inventory, delivery roadmap and Supabase access matrix | Coordinator's baseline audit and implementation tracker once reviewed/integrated |
| Existing issues #2–#9 | Coordinator, UX, frontend, backend/security, AI, publishing ops, QA and integration workstreams | Existing ownership/backlog; extend these rather than opening duplicate tasks |
| Phase 2 draft stack (#10–#33 and dependent security PRs) | Author identity, manuscript storage, quarantine-first processing, worker/control-plane security and isolated tests | Reuse only after dependency, migration-order and independent security review |
| PR #55 | Public website/service-page redesign, secure author enquiry endpoint, Admin enquiry inbox, migration and CI checks | Current public lead-capture foundation; still Draft |
| PR #56 | Further catalogue/UI polish, accessibility improvements, 404, robots and sitemap work | Review as a dependent website-quality change; do not merge independently of its base |

### Integration rule

PR #55 is Draft and has exact-head CI evidence for its public/admin Playwright suite and disposable PostgreSQL migration checks. PR #56 is also Draft and is a website-polish workstream. PR #39 and #40 are documentation/specification stacks, not deployed systems. Phase 2 branches are not assumed to be merged, mutually compatible or production-ready.

Before merging any stack, compare its full diff against the current base, resolve shared-file conflicts, confirm migration order, and obtain independent QA/security review.

## 3. Verified baseline and capability boundaries

### Main-branch source baseline inspected on 18 December 2026

- The repository's public site is based on static HTML/CSS/JavaScript pages, including `index.html` and `publishing-services.html`.
- `admin.html` is a basic protected catalogue-management portal.
- The checked-in baseline `supabase-schema.sql` defines `admin_users`, `authors` and `books`; it is not a complete author/reader, financial or AI-agent data platform.
- Current main does not contain a complete operational author portal, reader account/library, checkout/payment ledger, royalty engine, AI Command Center, autonomous agent runtime, behaviour-intelligence service or predictive forecasting service.
- Existing AI, security, publishing and analytics documents are specifications or proposals unless an exact implementation and test are cited.
- The live custom domain could not be independently rendered in the browser inspection used for this review. Hosted appearance, DNS/HTTPS, live forms and deployed version remain unverified.

### PR #60 author workspace, private manuscripts and project milestone tracking

- PR #60 includes the draft author workspace with owner-scoped private manuscript upload, listing, download and deletion.
- The draft migration creates a private 25 MiB bucket with an exact document MIME allowlist and author-owned Storage RLS policies.
- The author dashboard now displays seven standard publishing milestones for each linked book, with a progress summary. Admin/Editor users update statuses from the Admin Portal; database RLS controls staff-only updates and stamps the authenticated actor and timestamp.
- Migration CI now applies the milestone schema after author identity and private Storage migrations and tests owner-only read, suspended-account denial, staff update permissions, audit stamping and automatic seeding for new author-linked books.
- The current PR head must pass its own CI before the new milestone feature is considered verified. Earlier green test runs do not cover subsequent commits.
- This remains a Draft PR. Author auth configuration remains disabled; no hosted migration, live manuscript intake, malware scanning/quarantine, document processing or staff file access is enabled.

### PR #60 author workspace and private manuscript storage update

- PR #60 now includes a draft author workspace with owner-scoped private manuscript upload, listing, download and deletion.
- The draft migration creates a private 25 MiB bucket with an exact document MIME allowlist and author-owned Storage RLS policies.
- Ephemeral PostgreSQL CI covers private bucket settings, active-author path ownership, cross-author read/write denial, suspended-account denial, and preservation of unrelated public-bucket access.
- Playwright mocks cover upload, file listing, download/delete controls, unsupported MIME rejection and the 25 MiB client-side size guard.
- Latest fully green evidence before the current stricter MIME/public-bucket regression additions: 60/60 Playwright tests and all ephemeral PostgreSQL security checks passed on commit `fdf0dba572d394fc1ec60a671a8adb8f27b2f16f`. The exact current PR head must pass its own CI before claiming the latest state is verified.
- This is still a Draft PR. The author config remains disabled; no hosted Storage migration, live manuscript intake, malware scanning/quarantine, document processing, or staff file access is enabled. Existing hosted Storage policies must be reviewed before any disposable hosted validation.

### PR #60 author account administration update

- Admin Portal includes an Author Accounts tab for viewing account-to-author mappings and changing account status among invited, active and suspended.
- The fifth migration adds account-status audit actor/timestamp fields and a database trigger. Existing account-manager RLS policies restrict changes to Admin accounts; Editors and Authors cannot activate or suspend accounts.
- Ephemeral PostgreSQL CI verifies role boundaries and database audit stamping. The feature remains in Draft PR #60 pending exact-head CI and hosted disposable validation.

### PR #60 manuscript quarantine and review workflow update

- New migration `20261218000600_author_manuscript_quarantine_workflow.sql` registers uploaded private objects as scan-pending and review-blocked.
- Authenticated authors can insert their own metadata only when a matching private Storage object exists under their own user-ID path. Authors can read only their own metadata; Admin/Editor staff can read workflow metadata only.
- Only the trusted `service_role` can write scan outcomes. Authors can request review only after `scan_status=clean`; Admin/Editor review-state changes are audit-stamped and also require a clean scan.
- No Storage read/download permission is granted to staff. This phase does not integrate an actual malware scanner, inspect file contents, or provide staff manuscript downloads. CI's synthetic scanner result is a test fixture only.
- Author dashboard shows scan/review states and audits deletion of an unscanned, unqueued file.
- Exact-head CI for this new phase is pending; hosted disposable Supabase validation remains required.

### PR #55 capability boundary

- Public author enquiry UI and a server-side Supabase Edge Function are present on the Draft branch.
- An Admin Portal tab for reading recent enquiries and changing status is present on that branch.
- The migration is validated against an ephemeral PostgreSQL 16 CI database; RLS/grant assertions and the rate-limit RPC test pass there.
- The Edge Function type-checks with Deno.
- 28/28 Playwright tests passed on the PR #55 exact tested commit across desktop and mobile profiles.
- These checks do **not** establish that the migration has been applied to the disposable hosted Supabase project, that the Edge Function has been deployed there, or that real browser-to-Supabase requests work.
- The privacy notice is a draft. Legal identity, privacy contact, data-retention period and processor/location disclosures require business/legal confirmation.
- Automated email notification and CAPTCHA/Turnstile are not implemented.
- No manuscript upload is enabled by this enquiry workflow.

## 4. Master Prompt requirements crosswalk

| Master Prompt sections | Requirement group | Existing documentation / code | Current boundary and next acceptance |
|---|---|---|---|
| 1–3 | Mission, company identity, preservation | README, Business Plan, master roadmap, agent team charter | Adopt as long-term company charter; protect existing records, auth, RLS and working pages |
| 4–6 | AI hierarchy, executives, departmental structure | Agent Team; AI Platform and specialist specifications in PR #39 | Role definitions exist in part; map all departments and deputies before activating runtime agents |
| 7 | Website Design & Development Department | UX Spec, PR #55, PR #56, QA Strategy | Website changes in Draft branches; verify full combined stack, accessibility, performance and hosted rendering |
| 8 | Cybersecurity & Security Intelligence | Backend Security, Supabase Access Matrix, QA Strategy, Phase 2 security issues | Security design exists; live threat monitoring and incident response service are not operational |
| 9 | Predictive Intelligence & Business Research | Opportunity Register, Market/Business research backlog | No verified predictive runtime or model-accuracy baseline; start with explainable reports after authorized data exists |
| 10–11 | Author and Reader Behaviour Intelligence | UX Spec, Opportunity Register, privacy/security designs | No behaviour-event platform; define consent, minimization, aggregation, retention and opt-out before collection |
| 12 | Market Survey & Competitor Intelligence | Website audit and Opportunity Register | Research activities can be run manually from public sources; no automated survey/competitor intelligence service is live |
| 13–14 | Royalty Management and Payment Security | Publishing Operations and Backend Security specs | Calculation and control design only; no live ledger, payment provider, payouts or fraud-monitoring runtime |
| 15–18 | Independent QA, Testing, Production and Marketing | QA Strategy, Publishing Operations, PR #55/#56 test suites | QA/test roles and CI exist in part; production acceptance and marketing execution need separate operating procedures |
| 19 | ORVANIA Digital Library | Opportunity Register and product roadmap | Catalogue is not a licensed digital library; no reader entitlement or protected digital delivery is verified |
| 20 | Personal Author Agents and chatbots | AI Platform and Agent Team specs | Architecture is proposed; no deployed private memory, chatbot gateway or personal author agent is claimed |
| 21–22 | AI Command Center and Predictive OS | AI Platform, Agent Team, integration plan | No orchestrator/task queue/registry is live; implement shared bounded services before more individual agents |
| 23 | Ethical behaviour governance | Backend Security, UX and Privacy design | Must be a prerequisite for analytics, not a post-launch add-on |
| 24 | Website, author, reader and admin portals | UX Spec, page inventory, website/admin code | Public site and basic admin only on main; portals are separate milestones |
| 25 | Supabase/database architecture | Supabase schema, Access Matrix and security design | Three-table main schema is only the baseline; inspect migration chain and hosted project before expanding |
| 26–28 | Human approvals, CAPA, independent delivery/release | QA Strategy, issue register, release gates | Human approval requirements are defined in part; workflow, audit evidence and CAPA lifecycle remain to be implemented |
| 29 | External integrations | Integration Plan | No marketplace, ISBN, payment, print or media integration should be called live until access and an end-to-end test are verified |
| 30–35 | Roadmap, test requirements, SOPs, deliverables and execution | Master Roadmap, Opportunity Register, QA Strategy, PR #40 audit documents | Consolidate into a single coordinator-owned tracker and attach exact test/security/release evidence |

## 5. Recommended implementation sequence

The full Master Prompt is the destination, not a single release. Build a few reusable and secure foundations first. Keep high-cost and operationally complex areas behind measurable acceptance gates.

### Stage 0 — Audit, consolidate and protect the baseline
**Focus:** coordinator, UX, backend/security, QA and integration.

- Reconcile Draft PR stacks #1, #39, #40, #55, #56 and Phase 2 PRs.
- Review the current `main` website, deployment configuration, Supabase schema, grants, RLS, Storage policies, auth behaviour and test coverage.
- Consolidate overlapping issue registers, page inventories and roadmaps.
- Record every finding as observed, inferred or unverified.
- Maintain an explicit production protection and rollback policy.

**Exit gate:** one approved issue register, dependency map, migration order and release checklist; no unresolved critical data-isolation or privilege issue.

### Stage 1 — Professional public website and enquiry-to-response workflow
**Focus:** UX, Frontend, Backend/Security, Publishing Operations and QA.

- Integrate and review the PR #55/#56 website stack.
- Validate catalogue truth, language, mobile/accessibility behaviour, metadata, navigation and all CTAs.
- Test the author-enquiry flow in the approved disposable hosted project.
- Finish legal identity/privacy-contact/retention disclosures before real enquiry collection.
- Define who receives an enquiry, expected response time and manual follow-up process.

**Exit gate:** hosted enquiry submission works end-to-end; Admin/Editor permissions are verified; privacy notice is approved; no public manuscript upload or paid service claim is made prematurely.

### Stage 2 — Secure author identity and manuscript workspace
**Focus:** author portal, backend security, manuscript processing, QA and independent security review.

- Review Phase 2 design/prototype PRs in dependency order.
- Establish canonical author identity mapping and one role-routing model.
- Implement private Storage, quarantine, file-type/signature checks, malware scanning, isolated parsing, bounded worker jobs and authorized downloads.
- Preserve immutable originals, version history and explicit author approvals.
- Test Author A/B isolation on database rows, Storage paths and processing artifacts.

**Exit gate:** cross-author access tests pass; no public manuscript URLs; upload and processing are disabled when any security step is unavailable; hosted disposable evidence is retained.

### Stage 3 — Publishing services, quotation, orders and delivery tracking
**Focus:** service catalogue, transparent commercial scope, operations and support.

- Version service/package descriptions and inclusions/exclusions.
- Add quote, approval, order and milestone states.
- Record author inputs, project deliverables, revision limits and acceptance criteria.
- Add print specifications and a cost estimator with sourced assumptions.
- Add human-owned support and complaint handling.

**Exit gate:** every service has an approved deliverable, cost basis, exclusions, owner, SLA/target, cancellation/refund terms and auditable status changes.

### Stage 4 — AI publishing services and shared agent infrastructure
**Focus:** CAIO/CTO, AI Platform, Backend/Security, QA and Publishing Ops.

- Start with one bounded manuscript-readiness diagnostic and structured report.
- Build a provider-neutral server-side adapter, task registry, job queue, permissions, usage meter, quotas, cost ceiling, timeout/retry, evaluation and audit trail.
- Keep results advisory; require author/editor approval before manuscript changes or public publication.
- Treat executive/department/agent titles as governed role definitions. Activate only the agents needed for an approved task.

**Exit gate:** no secret reaches the browser; job costs and model/prompt versions are recorded; output quality is evaluated; original manuscripts are never overwritten; author-level data isolation passes.

### Stage 5 — Royalty, finance and payment security
**Focus:** CFO, Royalty Operations, CISO, Payment Security, QA and Internal Audit.

- Define a versioned contract/rights model and book/edition/territory/format relationships.
- Import verified sales statements with source evidence.
- Separate gross sales, fees, print, shipping, taxes, returns, deductions, currency and net payable.
- Independently recalculate and reconcile royalty amounts.
- Add payment-provider test-mode integration, signed webhook verification, idempotency, refund controls and human payout approval only after provider due diligence.

**Exit gate:** repeatable calculation fixtures and independent reconciliation pass; no client-side payment success trust; payout details and author data are protected; payment actions require separate authorized approval.

### Stage 6 — Reader experience and rights-aware Digital Library
**Focus:** Chief Librarian, Reader Experience, Backend/Security, Legal/Rights, QA.

- Improve public catalogue and Book Transparency Cards.
- Add reader accounts only when authentication, privacy controls and support are ready.
- Add purchased/authorized entitlements and protected file/audio access.
- Add discovery and recommendations only with clear rights and proportionate data collection.

**Exit gate:** every digital item has verified rights/entitlement; unauthorized download is denied; reader accounts and reading activity are isolated and have retention/privacy controls.

### Stage 7 — Market, author/reader and predictive intelligence
**Focus:** Chief Data Officer, Predictive Intelligence, Market Research and Customer Experience.

- Start with manual, sourced market reports and aggregate operational dashboards.
- Add event definitions, consent/lawful basis, minimization, data quality, aggregation and retention before collecting behavioural events.
- Use explainable baselines before complex ML.
- Include source, data freshness, period, assumptions, confidence, limitations and actual-versus-predicted tracking for each forecast.
- Provide opt-out and human review; never infer sensitive attributes or pressure customers based on predictions.

**Exit gate:** sufficient lawful, high-quality data exists; model performance and bias are measured; forecasts have uncertainty; no sensitive action is triggered automatically.

### Stage 8 — Audio, video, translation, distribution and international expansion
**Focus:** Publishing/Production, Rights, QA, Marketing, Vendor Management and Compliance.

- Pilot one format/provider/market at a time.
- Verify copyright, voice and translation rights, platform eligibility, costs, territories and support responsibilities.
- Use human linguistic, audio, accessibility and production QA.
- Automate external listing only where a supported, authorized integration and rollback path exist.

**Exit gate:** rights, unit economics, platform access, delivery QA, service terms and support capacity are evidenced before a service is advertised as available.

## 6. Cross-department governance

| Control | Required separation |
|---|---|
| Development | Builds the product; cannot approve its own release |
| QA | Verifies specification and quality independently |
| Testing | Executes functional, integration, security and regression tests independently of production |
| Production | Creates publishing deliverables; cannot approve its own final output |
| Security/CISO | Reviews privileged access, threat model, incident response and security releases |
| Finance | Owns ledger and reconciliation; does not rely on frontend status |
| Royalty calculation | Prepares amounts; independent verification/reconciliation required |
| Payment authorization | Separate human-approved step; no agent may calculate and pay its own result |
| Internal Audit | Reviews evidence and controls independently |
| Human owner | Approves legal, rights, financial, destructive, paid and irreversible actions |

### Agent implementation rule

Do not create hundreds of permanently running agents. Keep a small shared execution platform with agent profiles, primary/backup mappings, least-privilege tools, bounded queues, budgets, audit logs and human approval checkpoints. A role listed in a prompt or diagram is not a running agent.

## 7. Immediate priority register

| Priority | Work item | Existing reference | Next action |
|---|---|---|---|
| P0 | Preserve production data/auth/RLS and sequence all draft branches | Master issue register PR #40; issues #35, #38, #51 | Independent review of canonical RLS/migration stack; no live changes |
| P0 | Verify author enquiry security in a hosted disposable project | PR #55; issues #41–#48 | Deploy only after owner verifies disposable target and private function secrets; run live origin, rate-limit, anon-denial and admin/editor tests |
| P1 | Complete website design/UX stack | PRs #55 and #56; issue #56 | Resolve stacked diffs and ensure the exact final head passes |
| P1 | Consolidate product requirements and issue tracking | PRs #39 and #40; issue #2 | Review specialist specs, master issue register, functionality inventory, access matrix and delivery roadmap together |
| P1 | Complete author identity/manuscript security sequence | PR #60 plus Issues/PRs #10–#33 | Private upload code and ephemeral tests exist in Draft PR #60; require exact-head CI, hosted disposable Storage/RLS validation and policy audit before enabling |
| P2 | Define first sellable services and package rules | Issue #7; Publishing Operations spec | Approve service scope, fulfilment capacity, costs, price and refund/legal terms |
| P2 | Define minimum AI service and cost envelope | Issue #6; AI Platform spec | Implement a diagnostic-only task with quota/cost and approval controls |
| P3 | Royalty/payment security foundation | Publishing Operations and Backend Security specs | Data/contract model and tests before gateway or payouts |
| P3 | Reader library/entitlement design | Opportunity Register | Rights/fulfilment and reader privacy design first |
| P4 | Predictive/behaviour intelligence | This Master Prompt; future data/analytics workstream | Define privacy-conscious event model and baseline metrics only after real usage data exists |

## 8. Release and reporting requirements

Every delivery report must include:

1. Task/issue and PR.
2. Exact source commit.
3. Files changed.
4. Acceptance criteria passed, failed, blocked or not tested.
5. Exact test workflow/run and results.
6. Security/privacy impact and permission matrix.
7. Migration order and target environment, if applicable.
8. External/provider/legal dependencies.
9. Rollback or disablement method.
10. Human approval required and received/not received.

The coordinator must maintain one canonical tracker. Existing PR #40's roadmap, issue register, functionality inventory and Supabase access matrix should be reviewed as the source for that tracker; do not create competing issue registers with different IDs or statuses.

## 9. Current decision

Adopt the uploaded Complete Master Prompt as ORVANIA's long-term product and governance blueprint. Deliver it incrementally through the existing issue/PR structure. The immediate release focus remains website quality, safe author enquiry intake and the Draft author workspace/private manuscript storage foundation, followed by hosted disposable validation and independent security review.

No automatic agent deployment, payment, royalty payout, production manuscript intake, paid subscription, destructive database change, production migration or production release is authorized by this document. PR #60's draft upload UI remains disabled pending hosted disposable validation and release approval.
