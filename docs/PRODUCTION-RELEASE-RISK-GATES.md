# ORVANIA PUBLISHING — Production Release & Risk Gate

Status: Proposed governance policy (Draft PR only)
Owner: Project Owner
Scope: Website, author portal, Agent Office, APIs, database, storage, AI processing, payments, DNS and hosting.

## 1. Release lifecycle

Every change must move through:

1. Development — isolated feature branch; no production credentials or data.
2. Automated QA — focused tests, full relevant suite, static/security checks and exact-head CI.
3. Risk review — classify impact, likelihood, reversibility and data sensitivity.
4. Staging — production-like isolated environment with synthetic accounts/data.
5. Release candidate — immutable commit SHA, release notes, backup/restore evidence and rollback plan.
6. Production approval — explicit Project Owner approval for the named release SHA and deployment scope.
7. Deployment — controlled rollout, smoke tests and monitoring.
8. Post-release — record outcome, incidents and rollback decision.

A completed task or passing CI is not, by itself, permission to deploy.

## 2. Risk classification

| Level | Examples | Required controls | Release posture |
|---|---|---|---|
| R0 — Low | Copy, static content, isolated cosmetic change | Preview, link/accessibility check, CI | May be considered for routine release after review |
| R1 — Moderate | Navigation, responsive UI, public catalogue | Unit/E2E regression, desktop/mobile review, staging | Owner-approved release |
| R2 — High | Authentication, roles, author dashboard, enquiry APIs, Agent tools | Independent security review, authorization/RLS tests, abuse/rate-limit tests, staging, rollback | Explicit Owner approval; no unattended production deploy |
| R3 — Critical | Manuscript upload/storage/processing, private author data, payments, royalties, database migrations, secrets, DNS/domain/hosting changes | Threat model, independent review, migration/restore rehearsal, synthetic end-to-end tests, protected environment, monitoring and tested rollback | Block production until every gate passes and Owner approves exact SHA |

If uncertain, classify upward. Any change that can expose, corrupt or delete private data is at least R3.

## 3. Mandatory release checklist

- [ ] Scope and acceptance criteria are documented.
- [ ] Exact source branch and immutable commit SHA are recorded.
- [ ] Relevant focused tests and full required test suite pass.
- [ ] CI is green for the exact release SHA (not merely a parent or descendant).
- [ ] Security review covers authentication, authorization, RLS, input validation, secrets and dependency risks as applicable.
- [ ] Regression tests cover existing public and author flows.
- [ ] UI changes pass mobile/desktop, keyboard and accessibility checks.
- [ ] Staging tests use synthetic data and isolated credentials.
- [ ] Database changes have reviewed migrations, preflight checks, rollback notes and verified backup/restore evidence.
- [ ] No secrets, private manuscripts or real author data are in artifacts, logs or browser code.
- [ ] Monitoring, alert ownership and post-deploy smoke tests are ready.
- [ ] Rollback trigger, operator and exact rollback procedure are documented.
- [ ] Project Owner approves this exact commit SHA and production scope.

A failed or unverified item blocks release. Mark unknown as NOT VERIFIED, never as passed.

## 4. Environment and data boundaries

- Development and staging must not share production database credentials or storage buckets.
- Staging must use synthetic users, manuscripts and payment fixtures.
- Do not run destructive tests or experimental migrations against production.
- Public browser code may contain only the public Supabase URL and anon/publishable key, and only after RLS is verified.
- Service-role keys, database passwords and runtime credentials remain server-side and must never enter commits, client bundles or logs.
- Do not enable author login, manuscript upload, AI processing or payments merely because their UI exists.
- Static preview is not a functional staging backend and is not evidence of production readiness.

## 5. Deployment and rollback controls

- Deploy only from a reviewed release candidate, never from an arbitrary working branch.
- Use protected production environments and least-privilege deployment credentials.
- Prefer a small canary/limited rollout where the platform supports it.
- Run smoke tests immediately after deployment; verify public pages, navigation, error rates and critical integrations.
- Stop rollout on unexpected authorization failures, data integrity issues, elevated errors or security alerts.
- For database changes, use backward-compatible expand/contract migrations where feasible. Do not assume a down migration can restore deleted data.
- Roll back application code immediately when safe; restore database backups only under a separately reviewed recovery plan.
- Record deployed SHA, operator, approval, timestamps, test evidence and outcome.

## 6. Current project-specific release posture (initial assessment)

- Public static website: candidate for isolated preview/staging review; production readiness not established by this document.
- Responsive/navigation changes: require exact-head regression evidence and visual review.
- Author authentication/dashboard: HOLD pending backend authorization and RLS verification.
- Manuscript upload and processing: HOLD. Quarantine storage alone is not a complete upload/scan/promotion/download pipeline.
- Agent Office/runtime/tool execution: HOLD until identity, permissions, audit, replay protection, isolation and incident controls are independently reviewed end-to-end.
- Payments, royalties and financial workflows: HOLD pending provider, webhook, reconciliation, authorization and refund/rollback validation.
- DNS, domain and hosting changes: Owner-only change window with pre-change records and recovery plan.

This is a preliminary classification based on repository documentation and PR evidence. It is not a penetration test, live infrastructure audit, backup verification or deployment approval.

## 7. Release decision record

For every candidate release, append:
- Release ID and exact commit SHA:
- Included PRs:
- Risk level and rationale:
- Test/CI links and exact-head result:
- Independent reviewer:
- Staging environment and test evidence:
- Data/security impact:
- Backup/restore evidence:
- Rollback plan:
- Owner decision: APPROVED / REJECTED / DEFERRED
- Deployment record and post-release result:

No approval may be inferred from a general instruction to continue development. Production approval must identify the exact release candidate and scope.
