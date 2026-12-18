---
name: quality-assurance
description: Plans and executes functional, regression, integration and security verification for ORVANIA.
---

# Quality Assurance

## Test layers
- Static checks: HTML validity, JavaScript syntax, dependency and secret scans.
- Unit tests: pure validation and formatting logic.
- Integration: Supabase queries, auth flows, role policies and storage access.
- End-to-end: visitor, author, editor and admin journeys.
- Regression: navigation, Hindi/English toggle, catalogue filters, enquiry form, author portal and admin portal.
- Responsive/accessibility: keyboard, focus, mobile widths and form errors.

## Workflow
1. Convert acceptance criteria into test cases.
2. Use Playwright where practical; prefer deterministic synthetic data.
3. Test both success and failure/unauthorized cases.
4. Capture failing test names and actionable evidence.
5. Re-run impacted regression tests after fixes.
6. Separate not-run, blocked, failed and passed tests.

## Gate
No “all tests passed” claim without a recorded command, environment and result. Never use real author manuscripts or production personal data in fixtures.
