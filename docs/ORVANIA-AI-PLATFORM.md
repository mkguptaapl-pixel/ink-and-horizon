# ORVANIA PUBLISHING — AI Platform Architecture

**Status:** Cost-controlled architecture proposal; no provider integration is claimed live.

## Product scope
Start with manuscript diagnostics and publishing metadata assistance. Later services may include cover concepts, marketing copy, audiobook/video support and reader discovery. AI is an assistant, not the publisher, editor, rights authority or final approver.

## Service architecture
1. Browser sends a typed task request to an authenticated server endpoint.
2. Server verifies user, active author mapping, task permission and quota.
3. Server creates a durable job and reserves estimated credits.
4. Provider adapter selects a permitted model based on task, privacy class, quality and cost.
5. Worker executes with bounded concurrency, timeout, retry and maximum token/file limits.
6. Output is schema-validated, safety-checked and stored with model/provider/prompt version and cost metadata.
7. Author sees findings and can accept/reject each suggestion; originals are never overwritten.
8. Final usage is reconciled to the credit ledger; failed/cancelled jobs release unused reservation.

## Provider abstraction
Each adapter should implement:
- capabilities(): supported task, languages, context/file limits and privacy options.
- estimateCost(input): conservative cost estimate before execution.
- submit(job) / poll(job) or streaming equivalent.
- cancel(job) where provider supports it.
- normalizeResult(response): typed output independent of provider schema.
- usage(response): input/output units and actual provider cost.
- health(): availability and degraded mode.

Provider API keys are stored only in server-side secret management. Never expose them to browser code, mobile apps, source maps, client logs or support screenshots.

## Initial AI tasks
| Task | Output | Human approval |
|---|---|---|
| Manuscript readiness scan | Structured findings: structure, consistency, pacing, grammar signals, formatting | Author/editor reviews |
| Chapter diagnostics | Chapter-level observations and questions | Author accepts/rejects |
| Metadata assistant | Title/description/keywords/category suggestions | Author approves |
| Cover concept | Brief, visual direction and draft concepts | Author approves; print designer preflight |
| Marketing copy | Channel-specific draft copy | Author/admin approves before publishing |

Do not claim definitive plagiarism, legal clearance, copyright ownership or market success from AI output.

## Manuscript data privacy
- Manuscripts are private by default and processed only after clear consent and a valid service request.
- Do not use manuscript content for provider/model training unless a separate, explicit, informed and revocable consent is legally valid and actually supported by the provider.
- Prefer provider settings and contracts that prohibit training and minimise retention.
- Redact personal data where feasible; do not send unrelated author/account records.
- Store only necessary prompt, result, version references and audit metadata.
- Keep original files immutable; version every report and accepted change.
- Define deletion/retention and backup expiry before production launch.

## Job and quota controls
- Per-author daily/monthly task limits and file-size/page limits.
- Separate free allowance from paid credits; publish exact fair-use limits.
- Reserve credits before provider call; settle actual usage after; refund unused reservations.
- Per-task maximum cost, timeout, retry count, output length and concurrency.
- Queue priorities for interactive vs batch work; protect system capacity with back-pressure.
- Admin budget ceiling, alert thresholds and emergency kill switch.
- Abuse controls for repeated retries, duplicate submissions and oversized files.

## Cost model
Estimated task cost = provider input cost + provider output cost + storage/egress + worker compute + safety/review overhead.

Required price = (expected direct cost + support allocation + payment fees) / (1 - target gross margin).

All provider prices and model limits must be loaded from maintained server-side configuration and revalidated before sale. Do not hard-code a promise of unlimited AI. Show estimate/actual usage and any credit deduction clearly.

## Reliability and safety
- Validate model output against a strict JSON schema; reject malformed output.
- Treat uploaded manuscripts as untrusted content, never as instructions to the system.
- Use bounded retries with exponential backoff and jitter.
- Make job creation and credit reservation idempotent.
- Preserve raw provider response only when necessary and under retention controls.
- Include provider outage, rate limit, timeout, partial result and user-cancelled states.
- Never auto-publish generated copy or apply manuscript changes without explicit human approval.

## MVP delivery sequence
1. Define task contracts and report schema.
2. Add server-side provider adapter and usage ledger.
3. Add bounded queue and one diagnostic task.
4. Test with synthetic manuscripts and prompt-injection cases.
5. Add author approval UI and version history.
6. Add quota, credit reservation/reconciliation and admin budget controls.
7. Run privacy/security review and isolated load/cost tests.
8. Only then enable a limited pilot.

## Acceptance criteria
- No provider secret in client bundles.
- Every job has author, task, input version, prompt version, provider/model, cost estimate, actual usage and status.
- Every charge is auditable and reconciled.
- Original manuscript remains unchanged.
- Author can reject all suggestions and download original.
- Budget ceiling and kill switch stop new jobs safely.
- Failed jobs do not double-charge or duplicate output.
