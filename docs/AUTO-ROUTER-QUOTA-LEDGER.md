# ORVANIA AUTO-ROUTER — Quota & Routing Ledger

**Version:** 1.0.0  
**Timezone:** UTC for daily aggregation; owner-facing summaries may also show Asia/Kolkata.  
**Rule:** Never infer token balance or cost. Unknown telemetry is NOT AVAILABLE, not zero.

## Service quota snapshot

| Service / resource | Intended use | Free-first status | Daily usage / remaining quota | Cost |
|---|---|---|---|---|
| Repository skills and scripts | Specialist instructions, registry checks | Existing / preferred first | Not metered as AI tokens | No incremental service cost |
| GitHub Actions | CI, Playwright, PostgreSQL and ClamAV tests | Existing; subject to account allowance | Not available from current chat | Not measured |
| Local Node.js / npm | Config checks and project scripts | Existing project tooling | Local execution; no provider quota | No incremental service cost |
| Playwright | Browser regression tests | Existing project dependency / CI | CI minutes not currently visible | Not measured |
| PostgreSQL CI service | Disposable schema/security checks | Existing ephemeral CI service | CI minutes not currently visible | Not measured |
| ClamAV CI service | EICAR integration test | Existing CI container | CI minutes not currently visible | Not measured |
| Supabase disposable test project | Isolated RLS/auth verification | Existing test project; free-plan limits must be checked in provider dashboard | Not available from current chat | Not measured |
| Dependabot | Dependency update alerts/PRs | GitHub repository feature | Alerts/usage not metered here | No separate paid use intentionally enabled |
| Lighthouse / accessibility CLI | Performance, accessibility, SEO audits | Free/open-source candidate; not yet confirmed installed | Not run / not measured | No paid service selected |
| Free-tier AI providers | Only if available and appropriate | No provider quota connected to this router | Tokens and remaining quota unavailable | Not measured |
| Local LLM (Ollama etc.) | Private/bulk tasks | Use only if installed/approved | Not detected / not measured | Local compute only if used |
| Paid AI, APIs, hosting or monitoring | None without approval | BLOCKED | N/A | Requires explicit approval |

## Daily ledger

Append one row per meaningful routing decision. Group routine identical deterministic checks into one entry when the evidence link preserves detail.

| UTC date | Task / classification | Route and tool | Measured usage | Cost | Result / evidence | Fallback reason |
|---|---|---|---|---|---|---|
| 2026-12-19 | AUTO-ROUTER setup / maintenance / low / low risk / small | Existing devops-maintenance skill; GitHub repository tools; config/docs only | AI tokens and GitHub quota unavailable | Not measured; no paid service invoked | routing.json, daily checklist and quota ledger added in Draft PR #93 | None |

## 80% switch policy
- Switch at 80% only when the provider exposes a verifiable quota denominator and current usage.
- Record provider, plan/limit, usage, timestamp and evidence URL.
- Switch to the next eligible free route; do not bypass rate limits or create extra accounts.
- If a provider reports a rate limit, retry once only when safe; then switch.
- If telemetry is missing, mark NOT AVAILABLE and avoid claiming that the quota is below 80%.

## Token accounting

This repository does not currently receive ChatGPT or third-party model token telemetry. The router can record model/service and measured usage when a supported usage dashboard or connector is available. Until then, token counts and remaining quotas must remain NOT AVAILABLE. Do not estimate from message length or claim exact savings.

## Cost accounting

Report only actual provider charges or a clearly labelled zero-incremental-cost local/repository action. GitHub Actions, Supabase and other free tiers can have limits and policy changes; check the account dashboard before relying on them. No paid option may be activated without explicit owner approval.
