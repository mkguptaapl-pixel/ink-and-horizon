# ORVANIA Parallel Orchestration — Operating Protocol

**Status:** Draft coordination protocol for review.  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Coordination branch:** `agent/command-center/orchestrator-v1`  
**Coordinator:** Command Center Integrator.  
**Purpose:** Run independent work in parallel without shared-file writes, lost commits, broken builds or unsupported claims about autonomous workers.

## 1. Non-negotiable operating rules

1. **One owner per resource.** Every file, directory subtree, route, database object, configuration and external integration has one write owner at a time. A task may have several reviewers, but only one writer.
2. **No shared editing.** If a task needs a resource owned by another task, create a change request for that owner. Do not edit the file on a second branch as a workaround.
3. **Isolated branch per task.** New tasks use `agent/<role>/<task-id>`, based on the agreed integration base. Never work on `main` or another task's branch. Existing PR branches retain their current owner until the integrator explicitly accepts a hand-off.
4. **Small tasks.** Target less than one working day, few files, one acceptance outcome. Split larger work.
5. **Contracts first.** Reuse and freeze the cross-module contracts in `docs/ORVANIA-CROSS-MODULE-PLATFORM-CONTRACTS.md` and any module-specific API/schema/design contract before parallel implementation. Contract changes require integrator approval and a versioned change note.
6. **Lock before write.** Check `config/orvania-resource-locks.json`; claim a resource before editing. Record UTC date/time, owner, task, branch, expected finish and lock status. Release only after commit and hand-off.
7. **No silent blockers.** A blocked task reports the conflict, evidence and request to the owner, then switches to an independent read-only task if one is available.
8. **Migrations only.** Database changes are versioned migration files with rollback notes, RLS review and disposable verification. No manual production SQL.
9. **One-at-a-time integration.** The integrator merges/rebases only after explicit owner approval and in dependency order. For this project, all PRs remain Draft and unmerged until the owner explicitly authorizes otherwise. CI/review can proceed; merge/deploy cannot.
10. **Failure recovery.** If integration breaks a build, stop the queue, preserve logs, revert only the integrator's own integration commit when safe, and return the task to its owner. Never rewrite or force-push another owner's history.
11. **Evidence-based gates.** No task is done until QA, security, accessibility, performance and Release Auditor checks are either passed or explicitly marked not applicable with a reason. Production readiness is a separate decision.
12. **Free-first.** No paid API, model, hosting, subscription, package or service without explicit owner approval. No quota bypass or fabricated usage readings.

## 2. Batch planning and clash check

For every batch, the Command Center publishes:

| Task ID | Agent/role owner | Exact files/resources | Depends on | Parallel? | Status |
|---|---|---|---|---|---|

Before starting:
- Expand directory globs to exact file paths.
- Compare every task's resource list, including shared configs, tests, routes, database objects and generated files.
- Any intersection means **not parallel for writing**. Put the tasks in sequence or split ownership by exact file.
- Read-only review may run in parallel with implementation if it does not mutate shared state.
- A task that depends on another task's API/schema waits for the frozen contract or uses a synthetic mock matching that contract.
- Shared files such as `package.json`, global CSS, workflow YAML, routes, registry, project hub and database schema have one integrator owner.

## 3. Lock protocol

The lock registry is `config/orvania-resource-locks.json`.

Allowed states:
- `free`: no active write owner.
- `claimed`: one named owner has the write lock.
- `write-frozen`: conflicting branches or a sensitive integration decision exist; only the integrator may reconcile.
- `review-only`: read access is allowed; no writes.
- `released`: owner completed the task and supplied commit/test evidence.

Lock lifecycle:
1. Read current registry and GitHub branch/PR state.
2. Claim the exact resource set in the task plan before editing.
3. Commit only on the task branch; update the registry and task board.
4. Report changed files, commit SHA, test evidence and blockers.
5. Integrator verifies the hand-off, then releases the lock.
6. Expired lock: ask owner for status. Reassign only after confirming no uncommitted work; never assume inactivity means safe release.

**Important limitation:** The JSON registry is a coordination ledger, not a transactional distributed mutex. GitHub branch protection, PR review and integrator checks are still required. Two contributors must not claim the same lock concurrently. If atomic lock enforcement is later required, propose a GitHub Actions/issue-based lease with expiry and concurrency groups as a separate reviewed task.

## 4. Parallel execution model

- Independent UI, SEO content, legal documentation and isolated backend migration tasks may run concurrently only when their exact file sets do not overlap.
- Frontend tasks use synthetic fixtures until backend contracts are frozen.
- Backend tasks use isolated test databases and versioned migrations.
- QA and Release Auditor may perform read-only reviews concurrently.
- Integrator owns shared files and integration branches; other tasks send change requests instead of editing them.

## 5. Agent report format

Every task reports one line and a short evidence note:

`Task ID | Status (todo/doing/blocked/review/done) | Files changed | Blockers | Needs from other agents | Next step`

Attach:
- branch and PR URL;
- commit SHA;
- exact test command and result;
- security/data impact;
- accessibility/performance result or not-applicable reason;
- remaining risk and rollback note.

## 6. Quality gates

| Gate | Minimum evidence |
|---|---|
| QA | Relevant unit/integration/Playwright tests; regression check |
| Security | Secret scan, authorization/RLS review, dependency/security checks relevant to change |
| Accessibility | Keyboard, semantic labels, contrast, responsive viewport checks for UI |
| Performance | No unexplained regression; budget/measurement recorded |
| Release Auditor | Independent read-only review of diff, tests, risks and deployment boundary |

A failed or unmeasured gate is not a pass. A prototype can be accepted as a prototype only when its limitations are explicit.

## 7. Current repository clash findings (19 Dec 2026)

Live open Draft PRs were queried. The following files are contested and must be write-frozen until an integrator-owned reconciliation task:
- `index.html`: touched by PRs #87, #88, #90, #91 and #93.
- `tests/public-site.spec.js`: touched by PRs #87, #88, #90, #91 and #93.
- `.github/workflows/playwright.yml`: touched by PRs #92 and #93.
- `tests/author-project-contract-workflow.spec.js`: touched by PRs #87 and #89.
- `author-dashboard.html`: touched by PRs #87 and #88.
- `ORVANIA-PROJECT-HUB.md`: shared central ledger; integrator-only writes.

Do not try to make these PRs parallel by force-pushing, changing bases or copying patches. Preserve each branch and resolve in dependency order.

Disjoint current PR areas suitable for parallel **read-only review**:
- PR #90 SEO deliverables: `docs/ORVANIA-SEO-AI-DISCOVERY-AUDIT.md`, `publishing-services.html`, `llms.txt`, `robots.txt`, `sitemap.xml`, plus contested homepage/test files that remain frozen.
- PR #92 security migration: `supabase/migrations/20261219000100_restrict_admin_helper_execution.sql` and `supabase/tests/admin-helper-execution-security.sql`; its shared workflow edit remains frozen.
- PR #89 payments architecture: `docs/ORVANIA-PAYMENTS-INVOICING-ARCHITECTURE.md`; its author-workflow test edit remains frozen.

These are existing PR owners, not evidence that autonomous workers are running. The Command Center can coordinate work and execute available tool calls, but it must report honestly when separate agents or concurrent workspaces are not actually available.

## 8. Current integration boundaries

- Base for the current Command Center work is PR #93's target branch `feat/orvania-author-project-contract-workflow`; do not assume every stacked PR is independently mergeable.
- PR #93 remains Draft. No merge, production deploy, production database/schema, DNS, secrets or paid service changes.
- The exact-head website workflow is tracked separately; never infer a later commit passed because an earlier commit passed.
- Existing cross-module contract PR #70 is the canonical contract source. Reuse it; do not create a competing contract document.

## 9. Next operating cycle

1. Finish the current PR #93 exact-head Playwright run and record exact SHA/results.
2. Run independent read-only reviews of PR #90, #92 and #89; submit findings to each owner rather than editing their files.
3. Reconcile the shared-file cluster (#87/#88/#90/#91/#93) with a single integrator-owned change plan.
4. Keep database/security migration validation isolated and dependent on the agreed parent branch.
5. Only after owner-approved integration and all quality gates may a PR be marked ready; merge/deployment still require explicit owner approval.
