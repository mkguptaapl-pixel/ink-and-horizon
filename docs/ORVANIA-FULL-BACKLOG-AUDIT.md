# ORVANIA Full Backlog Audit — Open Draft PRs #1–#94

**Snapshot:** 19 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Method:** live GitHub PR metadata, compare-branch results and exact-head Actions runs. This is a coordination/QA audit, not approval to merge.

## Executive summary

- The open backlog includes legacy Phase 1, secure manuscript processing, public enquiry/security, publishing studios and recent product/coordination work.
- All listed PRs remain Draft. A green historical or exact-head CI run does not establish production readiness.
- Most current exact-head workflow runs for PRs #1–#93 were successful, but PR #59 failed Playwright (30 passed, 6 failed).
- No workflow run was found for the current heads of #10, #12, #37, #39, #43 and #71; these require an appropriate validation decision, not an assumed pass.
- PR #94 current head `111d6923444b91128c884166bccef2105669d946` has a new exact-head workflow queued as run #50447731129. The previous head `bc78214c` completed all three jobs successfully.
- Diverged branches must be reconciled safely; no force-push, history rewrite, blind cherry-pick or merge was performed.

## Workstream register

| PRs | Workstream | Latest-head CI evidence | Integration / readiness notes |
|---|---|---|---|
| #1 | Phase 1 public-site English-only baseline | Passed (#49746819099) | Diverged 126 ahead / 45 behind; large legacy delta across 24 paths. Not safe to merge into current bilingual product without deliberate review. |
| #10–#20 | Author portal plan, manuscript workflow/storage, quarantine-first architecture and worker gateway | #11, #13–#20 passed; no run found for #10 and #12 | PR #10/#12 need doc/spec review. Security architecture does not activate uploads. |
| #21–#31 | Worker identity/gateway, control plane, upload bindings, manuscript integrity, RLS and Storage lockdown | All exact-head runs passed (#21–#31) | Review full migration chain, role matrix, private Storage and end-to-end ownership before enabling upload. |
| #32 | Manually gated disposable Supabase live validation | Passed (#49693802428) | Diverged 15 ahead / 17 behind; no live run/credentials configured. Remains operator-gated and disposable-only. |
| #33 | Migration filename/dependency order | Passed (#49756235220) | Confirm full chain order in disposable PostgreSQL before any hosted use. |
| #37–#42 | Release QA agent, delete-role hardening, specialist specs, delivery roadmap, secure enquiry intake/admin inbox | #38, #40–#42 passed; no run found for #37/#39 | Review agent criteria, policies, RLS and inbox authorization. |
| #43 | Enquiry rate-limit identity and notification architecture | No run found | Diverged 23 ahead / 43 behind. IP-header trust and email delivery remain explicitly gated; no provider or production configuration. |
| #44–#49 | IP provenance runbook, anti-abuse QA, honeypot/rate-limit fixes, admin UX, cleanup bounds, duplicate catalogue prevention | #44–#49 passed | #45 diverged 5 ahead / 11 behind; documentation/QA branch needs safe base reconciliation. |
| #51 | Author account security-definer search-path hardening | Passed (#49804352605) | Still requires broader schema/RLS/authenticated runtime verification before production readiness. |
| #55–#61 | Brand cleanup, website polish, 404/search files, homepage author journey/packages, ClamAV worker | #55, #58, #60, #61 passed; #56 passed but diverged 12 ahead / 45 behind; #59 failed (#50300893413: 30 passed, 6 failed) | #59 failures include homepage section/enquiry overlay intercepting pointer clicks. PR #88 later addresses related hit-testing but is itself diverged; integrate only through one owner-controlled homepage/test reconciliation. ClamAV code/CI does not mean a production scanner worker is deployed. |
| #70–#79 | Cross-module contracts, editorial readiness, finance, production, cover design, interior formatting, 3D preview, AI editorial review, audiobook | #70, #72–#79 passed; no run found for #71 | Review contract compatibility, user-facing UX, local-only AI boundaries and media processing safety. |
| #80–#87 | Marketing/distribution, rights/translation, reader shop, help centre, video, royalties, fulfilment, author project/contracts | All exact-head runs passed | Stacked dependency chain; keep Draft and validate contracts/permissions before integrating. |
| #88 | Mobile homepage interactions | Passed (#50434380753: 292 passed, 2 skipped) | Diverged 13 ahead / 17 behind; 4 shared files: `author-dashboard.html`, `index.html`, `tests/author-project-contract-workflow.spec.js`, `tests/public-site.spec.js`. Owner hand-off required. |
| #89–#94 | Payments architecture, SEO/WCAG, tablet nav, admin-helper execution, Command Center, orchestrator | #89–#93 passed exact-head CI; #94 prior head passed all three jobs (#50447492253); latest #94 head run #50447731129 queued | #89 currency rounding hand-off; #90 manual WCAG/crawler policy approval; #92 authenticated admin/non-admin runtime policy matrix and parent-schema compatibility; #94 exact-head CI pending. |

## Known divergence / integration blockers

| PR | Branch comparison | Required next step |
|---|---|---|
| #1 | 126 ahead / 45 behind | Treat as historical baseline; compare intent against current public site and retire/re-scope obsolete deltas, owner decision required. |
| #32 | 15 ahead / 17 behind | Reconcile disposable workflow with current CI YAML and preserve manual confirmation gate. |
| #43 | 23 ahead / 43 behind | Reconcile against current enquiry implementation; verify trusted client-IP provenance only in disposable environment. |
| #45 | 5 ahead / 11 behind | Rebase/recreate only with owner hand-off; keep QA findings read-only until then. |
| #56 | 12 ahead / 45 behind | Historical website polish overlaps later homepage/SEO changes; compare accepted deltas before integration. |
| #88 | 13 ahead / 17 behind | Integrator-owned reconciliation across four shared paths; preserve the exact-head test fix and later homepage work. |

## Immediate backlog order

1. Finish PR #94 exact-head CI run #50447731129; record final Playwright, PostgreSQL and ClamAV results.
2. Resolve PR #59's six Playwright failures by reconciling the verified PR #88 pointer/hit-testing fix with the current homepage/test owner; do not edit contested files independently.
3. Create an owner-approved reconciliation plan for diverged PRs #1, #32, #43, #45, #56 and #88. Do not merge stale branch snapshots.
4. Complete the missing validation decisions for #10, #12, #37, #39, #43 and #71 (documentation review vs appropriate automated checks).
5. Continue feature work only after the predecessor contracts and security gates are verified. Candidate remaining studio backlog is already represented in PR #75–#87; avoid duplicate implementations.

## Release and security boundaries

- Draft PRs only. No merge, production deployment or domain/DNS change.
- No production database/schema/data or production Supabase settings changed.
- No secrets, service-role keys, real author credentials or private manuscript data committed.
- No live registration, manuscript intake, payment, payout, distribution or support-email activation.
- Disposable PostgreSQL/ClamAV/Playwright CI results are not production operational evidence.
- Any missing test, manual accessibility review, policy approval or hosted runtime validation remains pending.


## Review hand-offs added in this continuation

| PR | Read-only assessment | Owner comment |
|---|---|---|
| #10 | BLOCK for implementation readiness; convert author mapping and composite ownership into DB-enforced constraints; keep upload gated behind Slice A | [#7861472916](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/10#issuecomment-7861472916) |
| #12 | BLOCK for implementation readiness; prove legacy DOC macro/embedded-object parser safety, upload-capability expiry/replay and quarantine read denial | [#7861473234](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/12#issuecomment-7861473234) |
| #37 | PASS as draft QA policy only; agent profile is not evidence of an executing reviewer; require dated verdict artifacts | [#7861473512](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/37#issuecomment-7861473512) |
| #39 | PASS as planning bundle only; require canonical cross-workstream contracts and contract tests before implementation | [#7861473892](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/39#issuecomment-7861473892) |
| #71 | BLOCK pending successful exact-head Playwright run for `490e817`; preserve browser-only/no-upload boundary | [#7861474237](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/71#issuecomment-7861474237) |

PR #94 latest head `57981e0af2a424944116ebf347e4c9627c2a695b` still has the Playwright `test` job in progress at this check; ClamAV and PostgreSQL security jobs passed. Do not mark the PR fully green until the test job completes.


## Latest coordinator-head validation refresh
- PR #94 head is now `2e0fae43c5820828b30cfa366cefa62bcc5b2baa`, Draft and GitHub-reported mergeable against `feat/orvania-command-center-dashboard` (base SHA `e8d8991f0069b97afe2469821ebf9b63e420b14e`). Exact-head run [#50448198222](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448198222) is active; ClamAV, PostgreSQL security and Playwright jobs were all in progress at refresh time.
- The immediately preceding PR #94 head `57981e0` had ClamAV and PostgreSQL pass while Playwright remained in progress; that evidence is superseded for current-head sign-off.
- PR #94 compare reports 30 commits ahead / 1 behind (diverged) but GitHub currently reports mergeable. Keep Draft; do not merge or deploy.


## Additional security and integration review — 19 Dec 2026

- PR #43: exact-head review found a P1 anti-abuse gap: the non-empty honeypot returns 202 before trusted IP extraction and the atomic per-IP rate-limit RPC. A bot can repeatedly invoke the function through the honeypot path without consuming the existing quota. Owner comment [#7861519539](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/43#issuecomment-7861519539) requests moving rate-limit consumption before the honeypot response and adding no-insert/quota regression tests. This is separate from the exact-route IP provenance gate; PR #43 remains blocked and diverged.
- PR #45 anti-abuse review independently documents the same EA-01 P1, plus distributed-IP/global-budget limitations, origin-not-authentication, and privacy-safe telemetry. It is a review plan, not a runtime fix.
- PR #59/#88: both owners received explicit hand-off comments [#7861514194](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/59#issuecomment-7861514194) and [#7861514563](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/88#issuecomment-7861514563). Shared files remain integrator-owned; no branch edits performed.
- PR #94 head `eb2ea0efd37f3fe382b7e014389381dc6d392756` exact-head workflow [#50448273127](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/50448273127) completed successfully: Playwright, disposable ClamAV EICAR, and PostgreSQL enquiry-migration security jobs all passed. This validates that SHA only; subsequent documentation commits require fresh CI.
