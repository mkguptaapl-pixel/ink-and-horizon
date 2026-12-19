# ORVANIA AUTO-ROUTER — Daily Maintenance Checklist

**Version:** 1.0.0  
**Owner:** ORVANIA PUBLISHING project owner  
**Purpose:** A low-cost operational checklist. This is a runbook, not proof that monitoring or background jobs are active.

## Daily checklist

### 1. Availability and public experience
- [ ] Check the approved public homepage and HTTPS certificate.
- [ ] Check critical public routes: homepage, catalogue, packages/services, contact/enquiry and reader entry points.
- [ ] Review the latest scheduled/PR Playwright workflow and open failures.
- [ ] Check mobile navigation and one narrow viewport after relevant UI changes.
- [ ] Record URL, UTC check time, result and evidence. Do not invent uptime percentages.

### 2. Errors and incidents
- [ ] Review GitHub Actions failures and recent error reports available to the team.
- [ ] Review hosting/runtime logs only if a supported, authorized connector is available.
- [ ] Check suspicious authentication, upload, download or enquiry activity only where privacy-safe logs exist.
- [ ] Escalate suspected data exposure, unauthorized access, malware or payment failure immediately.
- [ ] Preserve minimal evidence; do not copy secrets, tokens, manuscript text or personal data into this log.

### 3. Security and dependencies
- [ ] Review GitHub Dependabot alerts and proposed dependency updates.
- [ ] Review repository security workflow results (Playwright, ephemeral PostgreSQL, ClamAV EICAR as applicable).
- [ ] Confirm no secret or .env file was committed.
- [ ] Review new permissions, third-party scripts and external endpoints in recent diffs.
- [ ] Run npm run agents:check when agent profiles, skills or their registry change.
- [ ] Do not run destructive tests against production.

### 4. Backups and recovery
- [ ] Verify the latest backup/export timestamp in the actual database/hosting provider.
- [ ] Verify retention and backup coverage for database, private storage and configuration.
- [ ] Confirm restore instructions and authorized recovery owner remain available.
- [ ] Record the most recent restore-test evidence and date.
- [ ] If provider backup status is inaccessible, record NOT VERIFIED; never mark it passed.

### 5. Resource and quota management
- [ ] Review GitHub Actions minutes/storage where account telemetry is available.
- [ ] Review Supabase database, storage, egress and project status for the isolated test project; production read-only review only.
- [ ] Review AI provider token quotas only through an authorized usage dashboard/connector.
- [ ] At 80% of a verified free quota, stop using that service and switch to the next eligible free route.
- [ ] If quota data is unavailable, record NOT AVAILABLE rather than estimating.
- [ ] Do not create multiple accounts, evade limits, or enable paid usage.

### 6. Cost and routing log
- [ ] Record task classification: type, complexity, risk and expected token size.
- [ ] Record selected skill/tool/service, why it was chosen, result and evidence.
- [ ] Record actual usage/cost only where provider telemetry exposes it.
- [ ] Record retry, timeout, quality issue, rate-limit or fallback reason.
- [ ] Never record credentials, raw tokens, private manuscripts or author/customer personal data.

### 7. Owner-facing daily summary
- [ ] Tasks completed and links to commits/PRs.
- [ ] Tools/services used and measured cost (or NOT AVAILABLE).
- [ ] Quota status and 80% switches, if measurable.
- [ ] Failures, security concerns and items requiring owner decision.
- [ ] Next three tasks.
- [ ] Explicitly state whether production monitoring, backups and alerts are verified or not configured.

## Weekly checks
- [ ] Lighthouse performance, accessibility and SEO audit on public pages.
- [ ] Broken-link and metadata checks.
- [ ] Review analytics only where consent/privacy configuration and access are approved.
- [ ] Review content freshness and outdated package/service details.
- [ ] Review dependency updates and remove unused dependencies.

## Every pull request / release candidate
- [ ] Tests and security checks pass on the exact commit.
- [ ] Review changed files, authorization boundaries and RLS impact.
- [ ] Check headers, CSP, CORS, cookies and rate limiting where applicable.
- [ ] Verify rollback notes and backup/restore readiness.
- [ ] Smoke-test desktop, mobile, keyboard and core routes.
- [ ] Production deploy remains blocked until explicit owner approval.

## Automation status and limitations

Current repository has Playwright CI on pull requests/pushes to main, a disposable PostgreSQL security workflow, ClamAV EICAR integration coverage and a manual disposable Supabase RLS workflow. The maintenance runbook also describes weekly public-site smoke checks.

The following are NOT confirmed as active: daily external uptime monitoring, production error-log integration, provider backup verification, automated restore tests, payment-failure alerts, Lighthouse schedule, analytics digest and production incident notifications. Do not claim these are running until an approved endpoint, provider integration, alert destination and successful test evidence exist.

## Incident severity
- **Critical:** suspected private manuscript/author data exposure, production credential leak, unauthorized admin access, confirmed malware or payment integrity issue. Stop affected work, preserve evidence and notify the owner immediately.
- **High:** production outage, failed security gate, repeated auth/download abuse or failed restore test. Pause release and notify the owner.
- **Normal:** non-critical visual defect, broken non-core link or routine dependency update. Log and prioritize in the next work cycle.
