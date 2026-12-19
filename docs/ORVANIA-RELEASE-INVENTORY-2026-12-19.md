# ORVANIA Release Inventory Snapshot — 2026-12-19

**Assessment type:** Read-only repository and CI inventory  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Purpose:** Identify public-site candidate dependencies and exact-head CI evidence. This is a point-in-time snapshot, not release approval.

## Decision

**NOT READY — do not assemble or deploy a production release from the current public-site PR set yet.**

The open PR set contains stacked branches with different base branches, overlapping public-site files, and at least one failed exact-head CI run. A green run on a child PR does not independently prove that its parent chain is integrated, review-approved, or deployable from `main`.

## Public-site candidate inventory

| PR | Scope | Base branch | Exact head SHA | CI evidence | Assessment |
|---|---|---|---|---|---|
| [#55](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/55) | Brand cleanup, public site, enquiry workflow, initial migrations | `main` | `3342a862df7580a3d315037c651f9d014b410f4f` | Website Tests: success | Parent foundation; contains backend/migration scope, so not a static-only release |
| [#56](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/56) | Public website polish, catalogue, services, accessibility | `chore/orvania-brand-cleanup` (#55 head) | `3c74335e805de63d6d49c7dbe2800068904fdfbc` | Website Tests: success | Stacked on #55; overlaps index, services, 404, robots, sitemap and public-site tests |
| [#58](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/58) | 404 and search discovery files | `chore/orvania-brand-cleanup` (#55 head) | `fdd388ed6a1ed2127833b3b7867508302609f841` | Website Tests: success | Parallel to #56; overlaps 404, robots, sitemap and public-site tests |
| [#59](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/59) | Homepage visual refresh and author journey | `chore/orvania-brand-cleanup` (#55 head) | `d2fdd5519b74b799df39770d77f143af0fbb316e` | Website Tests: **failure** | Blocked; 6 Playwright tests failed, with 30-second timeouts across mobile navigation, search/filter, enquiry consent and homepage expectations |
| [#60](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/60) | Author access and publishing packages | `feat/orvania-homepage-visual-refresh` (#59 head) | `0f6ef1f83aec3185bc6a08f4c596c8714fa50e23` | Website Tests: success | Stacked on failed #59; also includes auth/dashboard and Supabase migrations/security tests. Not a static-only candidate |
| [#88](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/88) | Mobile homepage interactions and help navigation | `feat/orvania-author-project-contract-workflow` | `ab825077eb3cc7bb8ea08900434f50347fd12f7c` | Website Tests: success | Based on a broader author-workflow branch; includes dashboard and project workflow tests |
| [#90](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/90) | SEO, AI discovery and WCAG contrast | `feat/orvania-author-project-contract-workflow` | `e23f070dbb5bb5502e23398820da79fee3615885` | Not included in this snapshot's exact-head run check | Overlaps index, services, robots, sitemap and public-site tests |
| [#91](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/91) | Tablet navigation overflow fix | `feat/orvania-seo-ai-discovery` (#90 head) | `63a2573b796b6dfd45d7b436b4de1df891c54d26` | Website Tests: success | Stacked on #90; must be evaluated with its parent chain |
| [#101](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/101) | Isolated static test preview preparation | `feat/orvania-author-project-contract-workflow` | `2ee009160db49baa49b725f5810c754e365ec637` | Website Tests: success | Preview preparation is not proof of a deployed, isolated staging environment |
| [#102](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/102) | Responsive multi-viewport homepage coverage | `fix/orvania-tablet-navigation-overflow` (#91 head) | `28ea80b9b15e0594c37f77584d872e9b04b7d691` | Website Tests: success | Stacked on #91/#90; test evidence is useful but not a standalone release |

## Verified CI failure detail

For PR #59, workflow run [50300893413](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50300893413) completed with failure:

- Playwright job: failed.
- Author enquiry migration security job: passed.
- Website tests: 30 passed, 6 failed.
- Failures included mobile navigation expansion/closing, mobile search/filter, enquiry consent submission and homepage content expectations.
- Several failures ended in 30-second Playwright timeouts.
- Test report artifact was uploaded by the workflow.

The failed PR #59 result must not be hidden by the green CI on stacked PR #60. Review the child diff and its complete ancestry, then rerun required regression tests on the eventual integrated candidate SHA.

## Follow-up: PR #59 CI contention mitigation

After inspecting the failed run logs, the six failures were all associated with 30-second Playwright timeouts. The run used two workers while running desktop and mobile Chromium projects; the initial desktop tests passed, then later mobile/browser actions stalled. This is evidence of possible CI browser contention, not proof that every underlying UI behavior is correct.

A narrow test-runner configuration change was committed to PR #59:
- Commit: `96a6a833c834b25233b4a164310ff0f316cf896e`
- File: `playwright.config.js`
- Change: use one Playwright worker in CI; retain default local parallelism.

**Verification state:** NOT VERIFIED. No workflow run was returned for the new exact commit at the time of this snapshot. Do not treat this mitigation as a passing test or a fix for any application defect. Re-check the exact SHA's CI and inspect any remaining failure logs before considering PR #59 cleared.

## Dependency and overlap findings

1. PR #55 is the current public-site foundation in this slice and targets `main`.
2. PRs #56, #58 and #59 all build from the PR #55 branch. They are sibling branches, not a single sequential release.
3. PR #60 is stacked on #59 and contains higher-risk author portal and database work; exclude it from a public static release.
4. PR #90 and #91 form a separate chain based on the author project/contract workflow branch. PR #102 is stacked on #91.
5. PR #101 prepares a preview from the same broader author-workflow base; it does not by itself establish production-equivalent staging.
6. Multiple branches modify shared files including `index.html`, `publishing-services.html`, `404.html`, `robots.txt`, `sitemap.xml` and `tests/public-site.spec.js`. A designated integrator must reconcile these changes; do not merge sibling PRs blindly.

## Release gates still open

- Confirm current PR dependency graph and choose one canonical integration path from `main`.
- Resolve public-site shared-file overlaps and failed #59 test expectations/timeouts.
- Run the complete required CI and responsive/accessibility regression suite against the final integrated exact SHA.
- Obtain independent QA review and inspect the actual diff for the final candidate.
- Verify an isolated staging deployment, its URL, environment boundaries and rollback procedure. A successful test-preview build is not staging evidence.
- Exclude author authentication, private manuscript storage, Agent Office runtime, payments, royalties and production migrations from the static-site release.
- Record the exact final candidate SHA and Project Owner approval before any production deployment.

## Governance

This inventory is evidence only. It does not mark any PR ready, merge any branch, authorize production changes or claim that the website is live. Refresh all PR heads and workflow results before making a release decision.


## CI refresh — 2026-12-19 (latest check)

The following exact-head workflow states were rechecked after the initial snapshot:

- **PR #119**, exact head `41893cd009ad982fc4bf8674e3088cce2e3be7ee`: GitHub Actions run [50492680481](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50492680481) completed successfully. The single `test` job, including the Playwright website test step and report upload, completed with success. This is CI evidence for the documentation branch's current exact head; it is not a production release approval.
- **PR #59**, exact head `96a6a833c834b25233b4a164310ff0f316cf896e`: GitHub Actions run [50492661742](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50492661742) was still in progress at the latest check. The author-enquiry migration security job passed; the website test job was still running. Therefore PR #59 remains **NOT VERIFIED** until the full workflow completes successfully and its result is rechecked.
- **PR #118**, exact head `919f233ce5cf5fbedf06a0a6b0f4217cacb69a90`: its exact-head workflow run [50490339182](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50490339182) completed successfully.

These updates do not change the overall decision: **NOT READY**. No PR was merged and no production deployment was performed.
