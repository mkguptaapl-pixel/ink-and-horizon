# ORVANIA Zero-Additional-Cost Agent Policy

**Owner requirement:** Every ORVANIA agent role and agent-assisted workflow must operate without requiring the owner to buy a subscription, upgrade a plan, purchase credits, or pay an API bill.

## Hard rules

1. No paid AI/model APIs, paid agent runtimes, premium coding-agent plans, paid plugins, paid automation services, paid hosting upgrades, or usage-based services may be a required dependency.
2. Do not add provider SDKs, API keys, billing integrations, or cloud workers that can incur a charge. This zero-cost requirement can be changed only if the owner later explicitly replaces it with a different written requirement.
3. Prefer local execution, open-source software, native browser features, and tools already available at no additional cost.
4. A free hosted tier may be used only as an optional convenience after its limits, privacy terms, data retention, and pause behavior are checked. The core agent workflow must still have a no-paid fallback.
5. When a free quota is exhausted, stop or fall back to a local/manual workflow (the local/manual fallback). Never auto-upgrade, enable metered billing, purchase credits, or silently switch to a paid model.
6. Do not send unpublished manuscripts, personal data, credentials, or confidential business data to public AI services. Local processing is preferred.
7. Do not claim an agent is autonomous, continuously running, or executing background work unless a real worker, queue, and observable execution evidence exist.
8. Do not promise unlimited AI generation. If local compute cannot support a feature, provide a transparent manual/offline workflow instead of making a paid API mandatory.
9. Keep all tests and development commands runnable with Node.js and existing open-source project dependencies wherever practical. If GitHub Actions free allowance is unavailable, pause hosted runs and provide local test instructions; do not rely on billable overages.
10. No feature may block access to an author's own files or manuscripts because a free quota ended or a subscription was not purchased.

## Approved default operating model

- Specialist roles are instruction profiles coordinated in the repository and ChatGPT conversation; they are not assumed to be separate always-on AI workers.
- Code checks, static analysis, formatting, browser tests, document parsing, and deterministic workflows should run locally with open-source tools.
- Agent task tracking and local work queues must work without Supabase or another paid cloud service.
- Supabase Free may be used only for optional cloud authentication/data features within its published free limits. It is not a required runtime for local agent work and must never be upgraded automatically.
- GitHub Free and GitHub Actions may be used only within the available free allowance. Do not depend on paid Copilot, premium runners, or billable overages.
- If a requested capability cannot be delivered to the required quality at zero additional cost, explain the limitation and keep the paid option disabled. Do not treat a request to proceed as permission to spend.

## Local operating procedure

Follow `docs/LOCAL-AGENT-WORKFLOW.md` for the current owner-controlled task-to-specialist hand-off. A prepared work brief is not evidence that an AI agent or background worker executed the task.

## Change-control checklist

Before adding any agent, model, API, service, package, or workflow, document:
- whether it is genuinely free and open source, or merely a limited free tier;
- whether it requires a paid plan, credit card, API key, or future upgrade;
- where data is processed and stored;
- what happens when quotas or connectivity fail;
- how the workflow continues without the service;
- how to remove the dependency.

**Acceptance criterion:** ORVANIA's agent roles and local agent workflows must remain usable with zero additional spend and without depending on any paid version of a third-party product.
