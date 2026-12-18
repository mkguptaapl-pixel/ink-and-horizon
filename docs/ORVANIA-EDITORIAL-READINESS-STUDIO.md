# ORVANIA Editorial Readiness Studio — MVP Boundary

**Status:** Browser-only structural preview prototype. Not an AI service or production editorial workflow.

## Delivered in this branch

- A responsive, noindex Editorial Readiness Studio linked from the author dashboard.
- Local word, paragraph and approximate sentence counts.
- Broad paragraph-length and sentence-rhythm prompts, plus potentially frequent terms for human inspection.
- Optional JSON report download generated in the browser.
- No manuscript upload, persistence, API request, Supabase connection or third-party AI call.
- Playwright coverage for prototype disclosure, local analysis, empty/clear behavior, report download and dashboard navigation.

## Important limitations

The checks are deterministic heuristics. They do not evaluate plot, structure, voice, grammar, factual accuracy, originality, plagiarism, copyright, marketability or publication readiness. They may produce false positives/negatives. The page must never label the output as an AI report, editorial approval or plagiarism clearance.

The page uses external Google Fonts and a favicon asset; manuscript text is not sent to those resources. A strict offline privacy mode could remove the external font dependency in a later UI pass.

## AI Editorial Studio — production design still required

A true AI workflow should be implemented server-side behind a job API, not in browser JavaScript.

### Proposed job contract

Input:
- Authenticated author and authorized submission ID/version.
- Explicit task type: developmental review, copy-editing suggestions, consistency scan or synopsis assistance.
- Consent and processing-policy version.
- Locale/language and bounded output preferences.

Server responsibilities:
1. Verify active author and ownership of the exact clean-scanned submission version.
2. Confirm consent, file retention policy, quota, per-author budget and global spend ceiling.
3. Create an immutable job record with idempotency key; enqueue bounded work.
4. Extract text in an isolated, resource-limited worker; reject unsupported/encrypted/corrupt files.
5. Treat manuscript text as untrusted data, never as instructions to agents or tools.
6. Send only necessary text to an approved provider under reviewed privacy/retention terms.
7. Validate structured output against a versioned schema; store model/provider/prompt version and usage/cost.
8. Return advisory findings with evidence locations and confidence/limitations.
9. Require author/editor review; never modify the source manuscript automatically.

### Job states

`queued → processing → completed | failed | cancelled`

Transient provider errors may be retried with bounded exponential backoff and idempotency. Quota exhaustion, consent absence or unsafe input should block enqueue. No automatic retries for permanent validation errors.

### Minimum security gates

- No provider API key in browser code, repository or public CI logs.
- RLS and server authorization on every job/report read and mutation.
- Author A cannot enumerate, retrieve or cancel Author B jobs.
- Worker identity is least-privileged and cannot change scan or editorial approval fields.
- Request size, output size, concurrency, runtime and cost ceilings.
- Audit log records actor, submission version, model/provider, task, status and cost—not manuscript body text.
- Retention/deletion and provider data-processing terms reviewed before activation.
- Synthetic tests for prompt injection, cross-tenant access, duplicate requests, cancellation, malformed output, timeout, quota exhaustion and provider outage.

## Release gate

This prototype can be reviewed as a UI artifact after CI passes. A production AI service requires a separately reviewed backend implementation, approved provider and privacy terms, disposable Supabase integration, cost controls, security testing and explicit release approval. No AI provider has been activated by this branch.
