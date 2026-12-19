# ORVANIA PUBLISHING — Cost-Conscious Hosting & Hybrid Operations Architecture

**Status:** Proposed implementation standard for the ORVANIA platform  
**Decision:** Public customer-facing services must remain available when the owner's laptop is switched off.

## 1. Non-negotiable architecture rule

The owner's Windows laptop and external hard disk are development and backup resources only. They must never be the sole host, database, authentication provider, file server, queue processor, monitoring service, or source of truth for customer-facing production features.

Turning off, restarting, disconnecting, or losing the laptop must not interrupt:
- Public website availability.
- Customer and author sign-in.
- Enquiry submission and staff access to enquiries.
- Any released author or reader workflow.
- Secure access to customer-owned files.

A feature that depends on a local process is not production-ready until that dependency is moved to a supported always-available cloud service or is explicitly designed as an optional offline workflow.

## 2. Target architecture

| Layer | Preferred responsibility | Operating location |
|---|---|---|
| Public website and static assets | HTML/CSS/JS, catalogue presentation, public pages | Cloudflare Pages or equivalent managed static host |
| DNS and edge protection | DNS, HTTPS, caching, basic edge controls | Managed cloud provider |
| Authentication and application database | Customer identities, roles, catalogue, enquiries, application records | Supabase hosted production project |
| Private file storage | Manuscripts and customer documents, when upload is approved | Managed private object storage with access controls |
| Server-side functions | Validated requests, privileged operations, integrations | Managed cloud/serverless runtime |
| Background jobs | Bounded asynchronous work with retry, timeout and budget controls | Managed queue/worker service; no laptop dependency |
| Source control and CI | Version history, automated tests, build and deployment checks | GitHub |
| Development and QA | Local editing, lightweight scripts, synthetic test fixtures | Owner's laptop, only when in use |
| Offline archive | Encrypted copies of source, reports and approved backup exports | External hard disk plus a separate protected copy |

Cloudflare Pages is the preferred initial static hosting candidate, subject to plan-limit, build, domain, security and deployment verification. Supabase production and disposable test projects must remain separate.

## 3. Environment separation

Maintain three distinct environments:

1. **Local development:** synthetic data only; laptop can be switched off at any time.
2. **Disposable test/staging:** isolated Supabase project and test-only secrets; never contains real customer manuscripts or production credentials.
3. **Production:** separate hosted project, least-privilege credentials, reviewed migrations, monitoring, backups and an approved release process.

The currently approved disposable Supabase project is for testing only. Do not point the public domain or customer traffic at it. Never apply production migrations, alter production RLS/Storage policies, deploy functions, or seed/delete production data without a separately reviewed change and explicit owner approval.

## 4. Cost policy before customer demand

Use free tiers and existing hardware for development, preview builds, synthetic testing, documentation, code analysis and non-critical archives where practical.

Before paying for any service:
- Identify the exact feature that requires it.
- Check whether a free or already-paid service can meet the requirement.
- Record the provider, plan, included limits, overage pricing and cancellation path.
- Estimate expected monthly usage and define a hard spend ceiling.
- Obtain owner approval before starting a paid subscription or enabling billable usage.

Do not promise a fixed monthly bill until actual provider plans, taxes, currency conversion, storage, traffic, email and AI usage have been verified. Domain renewal and existing business email are separate costs from hosting.

## 5. Customer-ready launch gate

A free development stack is not automatically suitable for real customer data. Before enabling a customer-facing workflow, verify:

- The production project is the exact intended project and is separate from disposable testing.
- Authentication, authorization, RLS, Storage policies and server-side validation have been independently reviewed.
- Backup coverage, retention, restore procedure and recovery objectives are documented and tested.
- Monitoring and error alerting exist for the released workflow.
- Rate limiting and abuse controls have been tested against the deployed endpoint.
- Privacy notice, legal identity, contact details, retention and processor disclosures have been approved.
- The customer workflow passes hosted end-to-end tests on the exact release commit.
- A rollback/disablement path and a human support owner exist.
- No customer workflow depends on the owner's laptop or attached hard disk.

If a production-grade control is missing, keep the affected feature disabled or clearly marked as unavailable; do not silently substitute a fragile local process.

## 6. Laptop and external disk operating rules

The laptop may be shut down outside development sessions. It may run local tests or approved one-off tasks while the owner is working, but it is not a 24x7 production server.

The external disk is an offline backup/archive target, not live customer storage. Encrypt it, restrict access, scan files, and disconnect it when backup work is complete. Keep at least one additional protected backup copy for important project data; a single external disk is not a complete disaster-recovery strategy.

Do not store production secrets, unencrypted customer manuscripts, payment credentials or unnecessary personal data in local archives. Prefer encrypted, access-controlled backup exports and synthetic test fixtures.

## 7. Scale only from evidence

Do not pre-purchase large servers, GPU machines, always-on workers or multiple AI subscriptions before there is a measured need.

Track, at minimum:
- Monthly active customers and request volume.
- Database size, storage use, bandwidth/egress and backup size.
- Function invocations, execution time, failures and queue depth.
- Email delivery and authentication costs.
- AI requests, token usage, latency and cost per completed task.
- Availability, error rate and support incidents.

Review limits and spend before a provider quota is reached. Scale only the component that is demonstrably constrained. AI agents should be event-triggered, shared, permission-limited and subject to per-task and monthly budgets; do not run a fleet of idle agents.

## 8. Current implementation boundary

This document records the intended architecture; it does not mean that Cloudflare deployment, production Supabase configuration, object storage, queue workers, monitoring, backup restoration or production readiness have already been completed.

Current website and enquiry work remains under review in Draft PRs. Hosted disposable validation, legal review and exact release checks remain required. No production deployment or paid service is authorized by this document.

## 9. Acceptance criteria

- [ ] Public website remains available with the owner's laptop powered off.
- [ ] Released customer login, enquiry and database workflows run only on managed cloud infrastructure.
- [ ] Local development uses synthetic data and non-production credentials.
- [ ] Disposable testing and production are separate and independently verified.
- [ ] No production workflow relies on the external hard disk.
- [ ] Backup restore and incident/rollback procedures are tested.
- [ ] Paid services have an approved cost ceiling and usage alerts.
- [ ] Every release has exact commit, test evidence, security review and owner approval where required.
