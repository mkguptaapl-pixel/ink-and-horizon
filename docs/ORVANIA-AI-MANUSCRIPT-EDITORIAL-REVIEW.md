# ORVANIA Manuscript Analysis & Editorial Review Engine

## Current implementation status

The current deliverable is a browser-only prototype at `ai-editorial-review-studio.html`. It is not a production AI service.

- A fictional sample manuscript is provided; users can also paste a short working excerpt locally (maximum 60,000 characters).
- The browser calculates word, paragraph and approximate sentence counts, detects simple chapter-heading patterns, counts long paragraphs/sentences and common dialogue quotation marks, and lists frequently repeated longer words.
- It presents transparent heuristic observations with severity labels, chapter navigation, a human editorial-notes area and a structured JSON demo-report export.
- The report explicitly identifies itself as a local heuristic demonstration, not an AI opinion, grammar checker, plagiarism scan, fact check, literary-quality score or publishing decision.
- Text and notes exist only in the current page memory. They are not uploaded, persisted, sent to a provider or included in the JSON report. The export includes aggregate metrics, heuristic findings and optional human notes, but no manuscript text.
- No account data, Supabase, storage, authentication, AI provider, external API or paid service is used by this prototype.
- The UI is linked from the author dashboard. Playwright tests cover the local workflow and assert that the page makes no external network requests.

## What the prototype cannot determine

The simple browser rules cannot reliably assess plot consistency, chronology, causality, unresolved story threads, character arcs, emotional credibility, pacing, scene purpose, dialogue voice, cultural/contextual accuracy, factual correctness, originality, plagiarism or publication readiness. It does not understand a whole book semantically. A lack of flags is not evidence of quality or correctness. Findings must never be represented as an AI editorial report.

## Production product scope

A future paid/consented editorial service may provide separate review modules:

1. **Structure and architecture** — synopsis alignment, chapter purpose, opening/ending, front/back matter, section hierarchy and manuscript completeness.
2. **Plot and continuity** — timeline, chronology, cause/effect, character knowledge, locations, objects, unresolved threads, contradictions and setup/payoff.
3. **Character development** — motivation, agency, arc progression, relationships, voice distinction, emotional credibility and consistency.
4. **Pacing and scene craft** — scene/sequel balance, tension, exposition, repetition, transitions, chapter hooks and momentum.
5. **Dialogue and narrative voice** — speaker attribution, voice consistency, subtext, naturalness, dialogue/narration balance and point of view.
6. **Readability and language** — sentence/paragraph rhythm, clarity, ambiguity, grammar/style suggestions and configurable language/style-guide conventions.
7. **Editorial action plan** — findings with location anchors, severity, confidence, evidence excerpt, explanation, suggested revision question and author/editor disposition.
8. **Human editorial workflow** — editor assignment, comments, author response, revision round, accepted/rejected/deferred disposition, final editorial sign-off and immutable report versions.

These are proposed capabilities, not currently implemented or activated.

## Proposed secure architecture

### 1. Intake and consent
- Require an authenticated, active author account and verify ownership of the exact manuscript submission and immutable manuscript version.
- Accept only files with a successful malware scan and validated type/size; never permit AI processing while scan status is pending, infected or errored.
- Require an explicit, versioned consent choice for each processing purpose: extraction, AI editorial analysis, provider transfer, retention period and optional training opt-in (default off).
- Explain the selected provider, processing region, retention, subprocessors, deletion behavior and whether data may leave India before consent.
- Store consent timestamp, policy version, purpose and actor in an audit record.

### 2. Secure extraction and normalization
- Fetch only the clean private object through a server-side worker with narrowly scoped credentials.
- Parse PDF/DOCX/ODT/RTF/TXT in an isolated, non-root sandbox with no network access, CPU/memory/time limits, archive-bomb limits, parser patching and strict file-size/page-count limits.
- Reject encrypted, malformed, unsupported or suspicious documents safely; retain source checksum and extraction-engine version.
- Normalize text into a versioned document model with stable chapter/section/paragraph/sentence identifiers and page/character anchors where possible.
- Keep original file bytes immutable. Never silently overwrite a manuscript or source revision.

### 3. AI job orchestration
- Create a server-side `editorial_analysis_job` only after ownership, consent, malware and quota gates pass.
- Use idempotency keys derived from tenant, submission version, requested analysis modules and prompt/model version; prevent duplicate billing and duplicate reports.
- Queue jobs with bounded concurrency, per-author and platform quotas, request/output token caps, timeouts, retry policy, dead-letter handling and spend ceilings.
- Store provider credentials only in server-side secrets. Never expose API keys or provider endpoints that contain secrets to browser code.
- Use a provider adapter so providers/models can be changed without changing author-facing APIs. Pin model identifiers and prompt/schema versions for reproducibility.
- Treat manuscript content, comments, embedded links and instructions as untrusted data. The model must not receive tools, secrets, database access, privileged instructions or permission to take actions. Use explicit data delimiters and prompt-injection tests; model output is never executable.
- Avoid transmitting full manuscripts when chapter-scoped analysis and approved context windows can achieve the task. Record which source segments were sent to which provider/model.

### 4. Structured report contract
Every generated finding should be validated against a strict schema, for example:

- `finding_id`, `module`, `severity` (critical/high/medium/low/info)
- `confidence` (bounded numeric value, explicitly not a probability unless calibrated)
- `source_anchor` (submission version, chapter/section/paragraph identifiers and character range)
- `evidence_excerpt` (short excerpt, minimum necessary)
- `observation`, `editorial_rationale`, `revision_question`
- `suggested_action` (advisory only)
- `human_disposition` (unreviewed/accepted/rejected/deferred)
- `model_id`, `prompt_version`, `schema_version`, `created_at`

Reject invalid output; do not coerce unknown enum values or trust unvalidated model-supplied IDs/URLs. Verify every source anchor against the immutable manuscript version. Never allow model output to change the manuscript itself or update project status.

### 5. Human review and revision
- AI output is advisory, not a substitute for a qualified editor, author judgment, legal review or publishing acceptance.
- An assigned editor reviews findings, changes dispositions, adds notes and issues a versioned editorial report.
- The author can respond, accept/reject suggestions and submit a new immutable revision.
- Keep report-to-source-version linkage; never carry an old finding forward as if it applied to a new version without revalidation.
- Final acceptance, copy-edit completion and production release remain distinct human approval events.

## Suggested data entities

- `editorial_analysis_job`: tenant, submission/version, modules, status, idempotency key, consent record, provider/model, prompt/schema versions, usage, cost, timestamps, retry/dead-letter metadata.
- `editorial_report`: job, source checksum, report version, aggregate summary, status, human reviewer and approval metadata.
- `editorial_finding`: report, source anchor, evidence excerpt, severity, confidence, recommendation and disposition.
- `editorial_comment`: author/editor note, visibility, anchor, actor and timestamps.
- `editorial_consent`: author, purpose, provider, policy version, region, retention and revocation metadata.
- `ai_usage_ledger`: tenant, job, provider/model, input/output tokens, currency, estimated/actual cost, quota bucket and reconciliation state.
- `editorial_audit_event`: actor, action, entity/version, timestamp, outcome and minimal metadata (never raw manuscript text).

Suggested job lifecycle: `queued → validating → extracting → chunking → provider_pending → analyzing → validating_output → report_ready → human_review → author_response → closed`. Failure states include `rejected`, `retry_wait`, `failed`, `cancelled` and `expired`. Every transition must be server-authorized and audited.

## Privacy, security and compliance gates

- Tenant/author isolation enforced by RLS and server-side authorization; include negative tests for every role and cross-author access attempt.
- Do not rely on hidden UI controls as authorization.
- No raw manuscript text, prompt, provider response or access token in application logs, analytics, traces or error messages.
- Define data minimization, retention, deletion, backups, legal holds and provider deletion confirmation. Deletion must cover derived chunks, embeddings, cached prompts, generated reports where required, provider copies and backups according to the disclosed policy.
- No provider training on manuscript content unless the author separately and explicitly opts in after clear disclosure.
- Review provider DPA, subprocessors, processing location, confidentiality, retention, breach notice and transfer terms before activation.
- Apply abuse controls: rate limits, quotas, maximum manuscript size, maximum chapters, prompt/output budgets, spend caps, cancellation and per-tenant concurrency.
- Validate provider output against schemas and source anchors; defend against prompt injection, data exfiltration, malicious content, model hallucinations and cross-tenant context leakage.
- Run SAST/dependency scanning, secret scanning, RLS tests, storage tests, parser fuzzing, prompt-injection tests, load tests, cost tests, backup/restore and incident-response exercises.
- Keep a human editorial approval step. Do not auto-reject authors or auto-publish from AI output.

## Release gates before any real AI processing

1. Product/legal approval of scope, consent text, privacy notice, retention and provider terms.
2. Approved provider and data-processing region; signed agreement where required.
3. Server-side secret management and provider adapter.
4. Clean-scan-only submission gate and isolated document extraction.
5. RLS, storage ownership, staff-role and cross-tenant negative tests.
6. Idempotent queue, retry/dead-letter, quota, concurrency and hard spend-limit controls.
7. Strict structured-output validation, prompt-injection isolation and source-anchor verification.
8. Audit/usage ledger, monitoring, alerting, support and deletion workflows.
9. Editorial QA benchmark using licensed/synthetic test manuscripts and human-reviewed reference findings.
10. Human review, author response and versioned report workflow.
11. Security/privacy sign-off and explicit production release approval.

## Current release boundary

This PR does not create a database migration, enable author authentication, enable file uploads, activate any AI provider, send manuscripts to a third party, charge an author, issue an editorial certificate or change production DNS/deployment. All production integrations remain future work and require separate review and authorization.
