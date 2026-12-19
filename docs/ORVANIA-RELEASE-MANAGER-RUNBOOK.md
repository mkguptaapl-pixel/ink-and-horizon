# ORVANIA Release Manager — Operating Runbook

**Status:** Proposed operational standard  
**Owner:** Project Owner  
**Related controls:** [Production Release Risk Gates](PRODUCTION-RELEASE-RISK-GATES.md), [Parallel Orchestration](ORVANIA-PARALLEL-ORCHESTRATION.md), [PR Integration Queue](ORVANIA-PR-INTEGRATION-QUEUE.md)

## Purpose

This runbook defines how the Release Manager inventories completed work, checks evidence, classifies risk and recommends whether a release candidate can be presented to the Project Owner. It does not authorize merges or production deployment.

## Operating cycle

1. Refresh live GitHub PR, branch, issue and workflow metadata.
2. Group PRs by dependency chain and changed-file overlap.
3. Separate complete implementation from prototypes, plans, mock UI and external prerequisites.
4. Pin every candidate to its exact head SHA.
5. Verify required CI runs for that exact SHA and inspect all required jobs.
6. Obtain independent QA and security evidence proportional to risk.
7. Verify staging, backup/restore, monitoring and rollback controls where applicable.
8. Publish a release readiness report and an owner decision record.
9. Keep blocked items out of the release candidate; do not merge or deploy without explicit approval.

## Release lanes

| Lane | Scope | Default treatment |
|---|---|---|
| Public static website | Public pages, copy, navigation, catalogue | R0/R1 depending on behavior; staging and responsive regression required |
| Author portal | Authentication, author records, dashboard, contracts | R2; hosted Auth/RLS and cross-author isolation required |
| Manuscript pipeline | Upload, storage, scanning, processing, download | R3; full lifecycle and security evidence required |
| Agent Office | Agent identity, tools, runtime, permissions, telemetry | R2/R3 depending on data and tool authority; independent security review required |
| Payments and royalties | Checkout, invoices, payouts, reconciliation | R3; provider/webhook, accounting and recovery evidence required |
| Platform operations | Database, secrets, DNS, domain, hosting | R3; owner-controlled change window and tested recovery required |

## Evidence states

- **PASS:** current, reproducible evidence for the exact candidate SHA and relevant environment.
- **FAIL:** a required test or acceptance criterion demonstrably fails.
- **NOT VERIFIED:** evidence is absent, stale, inaccessible or not representative of the target environment.
- **NOT APPLICABLE:** only when the reason is documented and accepted by the reviewer.

Do not convert NOT VERIFIED into PASS. Do not treat a mocked test as hosted integration evidence or a static preview as backend staging.

## Mandatory stop conditions

Stop the candidate and recommend NOT READY when:
- Required exact-head CI is missing, red or incomplete.
- PR dependencies or shared-file conflicts are unresolved.
- Security, privacy, authorization or tenant isolation has an unresolved high/critical finding.
- A migration has no safe recovery plan or backup/restore evidence.
- Staging shares production credentials/data or uses real author manuscripts.
- Rollback is undefined or cannot be executed safely.
- Release scope or exact SHA changes after review; restart relevant checks against the new SHA.

## Owner approval record

The Project Owner's approval must identify:
- exact commit SHA (or immutable release tag pointing to it);
- included PRs and deployment scope;
- target environment;
- accepted residual risks;
- deployment operator and time window;
- rollback trigger and responsible operator.

A general instruction to continue, a draft PR, a PASS verdict or READY FOR OWNER APPROVAL is not production authorization.

## Initial repository snapshot

The repository currently contains a large set of Draft/open PRs and stacked branches. Existing governance records identify shared-file conflicts and external hosted-verification gaps. Therefore, do not infer that the backlog is a single deployable release. Rebuild the inventory from live GitHub state for each assessment.

The initial high-risk hold points include hosted Supabase verification, author identity isolation, complete manuscript quarantine/scanning/promotion/download lifecycle, Agent runtime authorization and auditability, payment/webhook/reconciliation controls, and infrastructure recovery evidence. Reconfirm each from current evidence before reporting.
