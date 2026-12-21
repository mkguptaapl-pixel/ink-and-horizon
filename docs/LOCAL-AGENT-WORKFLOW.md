# ORVANIA Local-First Agent Workflow

## Purpose

This is the operating procedure for ORVANIA's specialist roles when no paid AI service, premium runtime, cloud worker or subscription is available. It is designed to add **zero cost** and keep owner work portable.

## What is available now

- The Agent Office task board stores tasks and activity in the current browser's local storage.
- Each task can produce a downloadable Markdown specialist brief.
- Each task tracks the owner-controlled execution stage: Not prepared, Brief prepared, Handed off, Evidence recorded, Verified or Blocked.
- The owner can record completion evidence and mark it verified only after evidence is present. This is a local owner attestation, not an independent audit or proof that an AI agent ran.
- Older task records and version-1 backups remain readable; missing execution fields default to Not prepared with empty evidence.
- The brief contains the assigned team's mission, work steps, expected deliverables, zero-cost safeguards and a completion report template.
- Exported task backups and work briefs are local files. The browser does not upload their contents to ORVANIA or an AI provider.
- Specialist role definitions are instruction profiles. They do not run as independent background workers merely because a task is assigned.

## Owner-controlled workflow

1. Create a task in Agent Office and assign one specialist team.
2. Select **Prepare work brief** on that task.
3. Review the generated Markdown file and remove any private details that are not needed for the work.
4. Hand the brief to an already-available tool or collaborator that can perform the task without extra payment. Use the current available ChatGPT access only within its existing limits, or follow the brief manually/offline.
5. Require the specialist to return changed files, evidence, exact test results, privacy/security impact and blockers.
6. Mark the task as handed off only after the brief is actually passed to a no-cost tool or collaborator. Record evidence or completion notes before using Verify evidence. Verification is an owner attestation stored locally, not an independent audit.
7. Keep approval and production release decisions with the owner.

## Zero-cost execution rules

- Do not add paid AI APIs, premium agent runtimes, subscriptions, credits, metered billing or automatic plan upgrades.
- Do not require Supabase, a cloud database, hosted worker, or paid automation for the local task board or work-brief export.
- If an existing free quota is exhausted, pause that hosted step or use a local/manual fallback. Never incur a charge to continue.
- Do not send unpublished manuscripts, credentials, personal information or confidential business records to public services without explicit owner approval.
- Never claim a task is running, an agent has executed, or work is verified unless observable execution evidence exists.
- Keep production deployment, publishing, payments, account changes and destructive operations behind explicit owner approval.

## Future autonomous execution gate

A real autonomous agent runtime may be added only if all of the following are true:

1. It runs locally or has a genuinely no-cost, non-billable execution path.
2. It works without a paid version of any third-party product.
3. Its model/runtime requirements are compatible with the owner's available hardware, or a documented manual fallback is provided.
4. It has a bounded queue, concurrency limit, timeouts, cancellation, retry policy and visible execution logs.
5. It cannot access private author files or secrets unless explicitly authorized.
6. It cannot publish, spend money, change production or perform irreversible actions without owner approval.
7. Its dependencies, license, data flow, resource requirements and failure behavior are documented and tested.

Until this gate is passed, Agent Office is a local work manager and specialist hand-off tool—not an always-on autonomous agent service.

## Acceptance checks

- The task board works without network access after the page has loaded.
- Work-brief export works in the browser without an AI API or upload.
- Export/restore keeps task and activity data portable.
- No mandatory paid service or automatic paid fallback is introduced.
