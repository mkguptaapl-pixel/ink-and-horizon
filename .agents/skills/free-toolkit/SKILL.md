---
name: free-toolkit
description: Selects free and open-source tools for ORVANIA development, testing and maintenance without hidden recurring costs.
---

# Zero-Cost Engineering Toolkit

## Binding zero-cost rules
No agent workflow may require a paid API/model, premium agent runtime, subscription, credits, paid hosting upgrade, or billable automation. Prefer tools already in use, native browser capabilities and local/open-source utilities. A free hosted tier is optional only; verify license, limits, privacy and pause behavior, and provide a no-paid fallback. When a quota ends, pause or run locally/manual—never auto-upgrade or incur charges. Do not send confidential manuscripts to public AI services.

## Recommended toolkit
| Need | Free-first tool | Use |
|---|---|---|
| Version control and review | Git + GitHub Free | Branches, commits, pull requests and issue tracking |
| Browser automation | Playwright | End-to-end and regression tests |
| Accessibility checks | axe-core / Lighthouse | Automated accessibility and performance checks |
| HTML quality | html-validate | Markup validation |
| JavaScript quality | ESLint | Linting where project structure supports it |
| Dependency hygiene | npm audit + Dependabot | Known dependency vulnerabilities and update alerts |
| Database development | Supabase CLI | Local migrations and schema workflow |
| API exploration | Browser DevTools / curl | Network, headers and endpoint checks |
| Performance | Lighthouse | Lab performance and accessibility baselines |
| CI | GitHub Actions | Automated checks within available free allowance |
| Documentation | Markdown in repository | Runbooks, architecture, test plans and decisions |

## Project constraints
- Current site is lightweight HTML/CSS/JavaScript; do not migrate frameworks without measured need.
- Existing package includes Playwright. Reuse it before adding another browser test framework.
- The owner's Windows laptop has limited resources; avoid heavy local services and do not require the laptop to run 24/7.
- Use synthetic fixtures. Never submit confidential manuscripts or author data to public AI tools.
- Do not add a tool merely because it is free; justify its value and maintenance burden.

## Adoption checklist
Before adding any agent, dependency or hosted service, record its purpose, license, whether it needs a paid plan/API key/card/credits, free-tier limits, data handling, what happens at quota exhaustion, no-paid fallback, maintenance status and removal path. Reject it if the workflow cannot remain usable at zero additional cost.
