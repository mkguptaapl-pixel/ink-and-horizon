---
name: free-toolkit
description: Selects free and open-source tools for ORVANIA development, testing and maintenance without hidden recurring costs.
---

# Free-First Engineering Toolkit

## Selection rules
Prefer tools already in use, native browser capabilities and local/open-source utilities. Confirm current license, platform support, free-tier quotas and privacy terms before adoption. Do not assume a free tier is unlimited or suitable for production manuscripts.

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
Before adding a dependency or hosted service, record its purpose, license, free-tier limits, data handling, maintenance status, setup cost and removal path.
