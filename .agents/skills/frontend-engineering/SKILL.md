---
name: frontend-engineering
description: Implements maintainable, secure and responsive ORVANIA web interfaces.
---

# Frontend Engineering

## Workflow
1. Inspect the current HTML/CSS/JS structure and supported browsers.
2. Reuse established design tokens and components; keep changes focused.
3. Validate all user input on the client for usability and on the server/database for security.
4. Use textContent or safe DOM APIs for untrusted data; avoid unsafe innerHTML.
5. Handle loading, empty, success, validation and failure states.
6. Keep secrets out of frontend bundles. Only public configuration belongs in browser code.
7. Avoid adding libraries where native browser APIs suffice; pin and justify dependencies.
8. Verify links, forms, language switching, mobile menu and all affected journeys.

## Output
Files changed, behavior, browser compatibility, responsive checks, test evidence and known limitations.
