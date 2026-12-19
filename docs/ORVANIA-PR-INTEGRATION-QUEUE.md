# ORVANIA Pull Request Integration Queue

**Status:** Planning only — no merge, rebase, force-push or deployment performed.  
**Snapshot:** 19 December 2026 — refreshed exact-head CI and branch topology  
**Coordinator:** Command Center Integrator  
**Source of truth:** Live GitHub PR metadata and changed-file lists at the time of this snapshot.

## 1. Dependency graph

| PR | Workstream | Base | Integration dependency | Current GitHub mergeability | Queue status |
|---|---|---|---|---|---|
| #87 | Author project/contract workflow | #86 branch | Upstream of #88/#89/#90/#93 | mergeable | First parent candidate; still Draft |
| #88 | Mobile homepage interactions | #87 branch | After #87; owner must resolve diverged shared files | not mergeable | Blocked — 13 commits ahead / 17 behind; 4 shared paths |
| #89 | Payments/invoicing architecture | #87 branch | After #87; doc can be reviewed independently; shared test needs owner decision | mergeable | Review; do not integrate shared test until hand-off |
| #90 | SEO/AI discovery/WCAG | #87 branch | After #87 | mergeable | Review; crawler policy and manual accessibility gates open |
| #91 | Tablet navigation overflow | #90 branch | After #90 | mergeable | Child of #90; shared homepage/test files require integrator queue |
| #92 | Admin-helper execution security | #90 branch | After #90 | mergeable | Child of #90; workflow overlaps #93 |
| #93 | Command Center/Living Library/AUTO-ROUTER | #87 branch | After #87 | mergeable | Exact-head CI passed; Draft |
| #94 | Parallel Orchestrator | #93 branch | After #93 | mergeable | Latest-head CI must finish; Draft |

Mergeability is GitHub's current snapshot only, not approval, quality sign-off or authorization to merge. All PRs remain Draft under the project owner's standing release boundary.

## 2. Exact shared-file clash matrix

| Resource | PRs touching it | Single write owner for reconciliation | Rule |
|---|---|---|---|
| `index.html` | #87, #88, #90, #91, #93 | Command Center Integrator | Freeze all child-branch edits; reconcile one PR delta at a time |
| `tests/public-site.spec.js` | #87, #88, #90, #91, #93 | Command Center Integrator | Preserve test coverage from each accepted change; one write at a time |
| `author-dashboard.html` | #87, #88 | Author Workflow Owner, with integrator coordination | #88 submits a change request to #87 owner |
| `tests/author-project-contract-workflow.spec.js` | #87, #88, #89 | Author Workflow Owner, with integrator coordination | Payments formatting test must be accepted by #87 owner |
| `.github/workflows/playwright.yml` | #92, #93 | Command Center Integrator | Combine workflow intent only after inspecting both patches; no independent edits |
| `ORVANIA-PROJECT-HUB.md` | #87, #93, #94 | Command Center Integrator | Central ledger writes are sequential and SHA-checked |
| `README.md` | #90 | SEO PR owner | No cross-PR collision identified in this snapshot |

A filename intersection means the branches are not safe for simultaneous writes, even if GitHub currently says a PR is mergeable.

## 3. Proposed integration sequence (not an authorization)

1. **Parent baseline:** review and obtain owner approval for #87; integrate only after all quality gates and explicit merge authorization.
2. **#88 owner repair:** ask #88 owner to reconcile its mobile interaction changes against #87. Do not cherry-pick or copy patches into #87 without owner hand-off.
3. **#89 review:** keep architecture documentation isolated; resolve its shared currency test with #87 owner. No payment provider, invoicing or payout activation.
4. **#90 review/integration:** confirm crawler policy with owner, complete manual accessibility checks, validate metadata/canonical/sitemap and then consider integration after #87.
5. **#91:** integrate after #90; reconcile homepage/tablet navigation changes via integrator-owned single-file queue and run responsive Playwright.
6. **#92:** integrate after #90 only after authenticated non-admin/admin runtime authorization matrix, baseline schema compatibility and exact-head CI. Its workflow change must be reconciled with #93.
7. **#93:** integrate after #87; preserve Command Center, registry, reader, bookshelf and AUTO-ROUTER work. Run exact-head CI after shared workflow/homepage reconciliation.
8. **#94:** remains stacked on #93. Recheck exact-head CI after each documentation update; keep Draft and do not merge absent explicit owner approval.

## 4. Quality gates per PR

- QA: exact-head relevant tests pass; include regressions for every accepted delta.
- Security: secret scan, least-privilege review, auth/RLS checks, dependency and migration validation in disposable environments.
- Accessibility: keyboard, screen reader semantics, contrast, zoom/reflow and responsive viewport checks for UI.
- Performance: measure relevant page/asset budgets; record regressions and rationale.
- Release Auditor: independent read-only diff and risk review.
- A missing or unmeasured gate is **pending**, not passed. CI green alone is not production readiness.

## 5. Current evidence and blockers

- Exact current-head GitHub Actions runs for PR #80–#93 all completed successfully at the time of this refresh. These are branch CI results, not a production release sign-off.
- PR #93 exact-head run #50446135365 on `890249c9d7a4aa92df69a8762bc4ddf8ef5e4e91` passed Playwright, ephemeral PostgreSQL security/migration checks and disposable ClamAV EICAR.
- PR #94 current head `bc78214c6d3fae4ac6e39da19b147ffe60e93eb1`; exact-head run #50447492253 has ClamAV and PostgreSQL jobs successful, while the Playwright `test` job remains in progress. Recheck before marking fully green.
- PR #88 compare against #87 base: 13 commits ahead, 17 behind, status `diverged`; changed paths are `author-dashboard.html`, `index.html`, `tests/author-project-contract-workflow.spec.js`, and `tests/public-site.spec.js`. Its previous exact-head CI passed, but branch integration is blocked until a safe owner-approved reconciliation is performed.
- PR #80–#87 form a stacked dependency chain and remain Draft; CI success and mergeability do not authorize merging.
- PR #89 currency formatting/rounding expectation remains subject to #87 owner review.
- PR #90 manual WCAG review and crawler policy approval remain open.
- PR #92 authenticated runtime policy matrix and baseline schema compatibility review remain open.
- PR #91 depends on #90 and shares homepage/test files with other PRs.
- No separate autonomous workers are claimed. This is a coordinator-produced plan from GitHub metadata; review execution must be explicitly evidenced.

## 6. Safety boundary

- Draft PRs only; no merge or deployment without explicit owner approval.
- No production database/schema/data, secrets, DNS, payments, payouts, email, manuscript intake or paid services.
- No force-push, history rewrite, automatic rebase or edits to another owner's branch.
- If a task needs a locked file, send a change request to its current owner.


## Historical backlog audit
The full PR #1–#94 register, exact-head CI exceptions and diverged branches are documented in [ORVANIA-FULL-BACKLOG-AUDIT.md](ORVANIA-FULL-BACKLOG-AUDIT.md). PR #59 is blocked on homepage pointer interception; six diverged branches require owner-controlled reconciliation. Do not merge stale snapshots.
