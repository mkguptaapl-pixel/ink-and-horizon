# ORVANIA PUBLISHING — Delivery Roadmap and Coordinator Status

**Last reviewed:** 16 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Canonical website:** https://orvaniaglobal.com/  
**Status:** Active development; no production release approval.

This document is the coordinator's working roadmap. It records branch-level evidence, dependencies, owners, release gates and the next delivery sequence. A green check applies only to the exact commit and scope tested. Open Draft PRs are not integrated into `main`.

## Executive status

- **Phase 1 public website:** PR #1 is Draft/open. Its exact-head Playwright CI reported 94 passing tests across desktop/mobile. This is branch/CI evidence, not a live-domain all-controls verification.
- **Author portal and manuscript security:** PRs #10–33 form a staged design/prototype/security stack. PR #25's Playwright retry succeeded (workflow run #49628859361, attempt 2); PRs #27–33 have successful exact-head CI in the latest audit.
- **Admin/Editor DELETE authorization:** the Admin-only policy fix is present in PR #38 and in the canonical migration-chain branch PR #33. Both focused and full-chain PostgreSQL CI passed. Issue #35 remains open pending independent review and owner-approved integration.
- **Specialist specifications:** PR #39 adds UX, backend/security, AI platform, publishing operations, QA and integration specifications. It is documentation only; no live integrations are implied.
- **Independent release QA:** PR #37 adds a QA-agent profile and issue register. No independent review has been recorded on PR #37 or #38.
- **Hosted Supabase and staging:** not verified. A dedicated disposable hosted Supabase project, test accounts and protected secrets are prerequisites. Never use production for validation.

## Delivery principles

1. Preserve existing website, sign-in, catalogue records, Supabase data and working workflows.
2. One owner per file/workstream; parallelise only independent tasks with agreed contracts.
3. Keep every PR focused, Draft until its author considers it ready, and do not merge or deploy without repository-owner approval.
4. Use synthetic fixtures and disposable PostgreSQL/Supabase for security and migration tests.
5. Distinguish implemented, mocked, documented, hosted-verified and production-live capabilities.
6. Do not expose provider/service-role secrets in browser code or repository.
7. Never enable manuscript upload until quarantine, validation, malware scanning, isolated parsing, worker-only promotion, download authorization, retention and recovery are end-to-end verified.
8. Keep pricing, print costs, royalties and provider availability evidence-based; do not invent supplier quotes or promise unverified distribution.

## Milestones and owners

| Milestone | Primary owner | Dependencies | Acceptance gate | Current state |
|---|---|---|---|---|
| M0 — Preserve baseline and CI | QA/DevSecOps + Coordinator | Existing website and workflows | Exact-head desktop/mobile tests; no regressions; test logs retained | PR #1: 94/94 CI tests pass; Draft/open |
| M1 — UX and specialist specifications | UX, Backend/Security, AI, Publishing Ops, QA, Integration | Product scope and privacy principles | Reviewed specs, consistent terminology, MVP/later split, explicit non-live status | PR #39: six specification documents added; Draft/open |
| M2 — Secure identity and author portal foundation | Backend/Security + Frontend | M1 UX/data contracts; invitation-only author identity | One branded sign-in, active mapping, fail-closed role routing, Author A/B isolation | PRs #10–11 and related portal work remain unmerged; hosted checks pending |
| M3 — Canonical schema, RLS and private storage | Backend/Security + QA | M2 identity model | Ordered idempotent migrations; least-privilege grants/RLS; legacy storage denial; synthetic tests | PRs #25–33 CI pass on latest reviewed heads; Draft/open |
| M4 — Hosted disposable integration | Integration + Backend/Security + QA | M3 canonical migration chain; dedicated disposable project and secrets | Real Auth/JWT/Storage/RLS/SDK tests; strict HTTP denial semantics; no production credentials | PRs #31–32 provide gated harness/workflow; environment prerequisite not met |
| M5 — Quarantine-first manuscript pipeline | Backend/Security + AI Platform + QA | M3/M4 identity, storage and worker contracts | Upload session binding, scanner, sandboxed parser, fenced worker leases, audit, recovery, retention | Prototype/specification work exists; production pipeline not ready; upload stays disabled |
| M6 — Author workspace and editorial workflow | Frontend + UX + Backend | M2–M5 real backend contracts | No fake actions; loading/empty/error/denied states; immutable original; author approval | UI shell/prototypes only; live end-to-end not verified |
| M7 — Publishing services, print and royalties | Publishing Ops + Backend + QA | Service catalogue, contracts, cost/supplier validation, payment ledger | Versioned scopes/quotes, transparent print assumptions, reconciled sales and royalties | Specification in PR #39; no live fulfilment/payment integration claimed |
| M8 — AI services and creative studio | AI Platform + Backend + QA | Secure manuscript pipeline, provider contracts, budget and privacy controls | Server-side secrets, quotas/credits, cost ceiling, auditable jobs, human approval | Architecture in PR #39; no provider integration claimed live |
| M9 — Staging and release readiness | Integration + Independent QA + owner | M0–M8; hosted validation; staging environment | Full journey, accessibility, security, performance, restore/rollback evidence; independent QA PASS | BLOCKED by hosted/staging prerequisites and outstanding review |

## Workstream ownership

| Workstream | Accountable role | Current focus |
|---|---|---|
| Roadmap, dependencies and integration coordination | Coordinator | Maintain this roadmap, risk register and decision log; prevent overlapping edits |
| Product journeys and accessibility | UX | Review PR #39 UX specification against PR #1 and author/admin flows |
| Reusable UI and dashboards | Frontend | Preserve PR #1; wait for approved UX/API contracts before new UI implementation |
| Identity, database, RLS and Storage | Backend/Security | Integrate and validate canonical migration chain; hosted disposable verification |
| AI provider adapters and cost controls | AI Platform | Define provider shortlist only after privacy, budget and task requirements are approved |
| Packages, print, fulfilment and royalties | Publishing Ops | Validate supplier inputs and commercial assumptions before publishing prices |
| Test automation and release assurance | QA/DevSecOps | Exact-head CI, RLS/Storage tests, accessibility and staging evidence |
| Cross-system integration | Integration | Enforce typed contracts, dependency order and end-to-end author journey |
| Independent release decision | Independent Release QA | Review changed code and exact-head evidence; issue PASS/FAIL/BLOCK; never self-approve |

These are role assignments and repository instructions, not a claim that autonomous agents are currently running.

## Current PR dependency map

- **PR #1:** public website baseline; base is `main`.
- **PRs #10–12:** author portal architecture, sign-in foundation and manuscript workflow specification.
- **PRs #13–25:** private Storage, UI shell, quarantine-first design, worker/control-plane prototypes and ownership integrity. PR #26 tests the cross-row integrity migration.
- **PR #27–30:** full migration/RLS, legacy Storage lockdown and least-privilege test corrections.
- **PR #31 → #32 → #33:** disposable live harness → manually gated disposable workflow → canonical migration ordering and full-chain regression.
- **PR #37:** independent release QA profile and issue register.
- **PR #38:** focused Admin-only catalogue DELETE security fix.
- **PR #39:** specialist workstream specification pack.

Do not merge the whole stack as a batch. Recheck base/head relationships and rerun relevant tests after each owner-approved integration step.

## Priority backlog and next sprint

### P0 — Security and integration blockers
1. Obtain an authorised independent reviewer for PR #37 and PR #38; request evidence-based review of the actual diffs. No reviewer identity is assumed.
2. Keep issue #35 open until the Admin-only DELETE fix is independently reviewed and owner-approved PR integration is complete.
3. Provision a dedicated disposable hosted Supabase project, test identities and protected environment secrets. Run PR #32 workflow only against that disposable project after verifying its safeguards.
4. Verify author identity mapping, suspended-user denial, Author A/B isolation, Storage access and SDK HTTP denial behaviour on hosted Supabase.
5. Keep manuscript upload disabled until the full quarantine-first worker pipeline and its security controls are implemented and tested.

### P1 — Website and author experience
1. Review PR #39's six specialist documents together for contradictions and missing requirements.
2. Keep PR #1's 94/94 result scoped to its tested branch. Arrange a controlled staging deployment before claiming live-site parity or all-buttons verification.
3. Replace the current `mailto:` enquiry handoff with a secure backend submission only after consent, validation, rate limits, privacy and operational ownership are defined.
4. Implement the author dashboard in small slices after identity and API contracts are approved; every visible control must work or be explicitly disabled/planned.

### P2 — Commercial and AI capabilities
1. Validate print supplier quotes, shipping/tax assumptions, provider costs and market pricing before displaying commercial prices.
2. Implement payment webhooks and an auditable ledger before enabling orders or royalties.
3. Implement AI usage reservations, reconciliation, quotas, cost ceilings and author approval before selling AI services.
4. Add cover studio, 3D previews, audio/video, distribution and marketing only after provider rights, costs, data handling and support are verified.

## Risk register

| Risk | Severity | Mitigation / release condition |
|---|---|---|
| Hosted Supabase behaviour differs from isolated PostgreSQL | Critical | Dedicated disposable hosted project; verify Auth/JWT/Storage/RLS and SDK responses |
| Author-to-author data leakage | Critical | RLS + grants + ownership constraints + two-author hosted tests |
| Manuscript upload bypasses quarantine | Critical | Keep upload disabled until scanner/worker lifecycle is end-to-end |
| Editor can invoke destructive API directly | Critical | Admin-only restrictive DELETE policies; PR #33/#38 tests; independent review |
| Migration drift across branches | High | One canonical ordered chain; fresh-install and upgrade tests after integration |
| Live website differs from tested branch | High | Controlled staging smoke tests and route/form/button inventory |
| AI spend or double charging | High | Idempotent jobs, reserve/settle ledger, quotas, kill switch and reconciliation |
| Incorrect print price or royalty statement | High | Source-backed costs, versioned contract, ledger reconciliation and owner review |
| Draft documentation mistaken for live feature | High | Label planned/mock/live accurately in UI and marketing |
| Overlapping agent edits | Medium | Single file owner, branch isolation, coordinator dependency checks |

## Weekly delivery checklist

- [ ] Refresh main, all open PR heads, base relationships and exact-head workflow status.
- [ ] Update this roadmap and the issue register from current evidence.
- [ ] Identify stale, duplicate or superseded PRs without closing them automatically.
- [ ] Confirm one accountable owner and acceptance criteria for every active task.
- [ ] Review failed/skipped/flaky tests and preserve logs/artifacts.
- [ ] Confirm no production credentials or data are used in CI.
- [ ] Record independent QA verdicts separately from implementer/CI claims.
- [ ] Keep production release blocked until P0 gates, staging evidence and owner approval are complete.

## Release decision rule

Current recommendation: **BLOCK production release**. CI successes validate selected branch-level tests, not the complete deployed service. Release can be reconsidered only after critical security gates, hosted disposable verification, staging end-to-end checks, independent QA PASS and explicit repository-owner approval.
