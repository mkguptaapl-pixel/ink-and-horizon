# ORVANIA PUBLISHING — Integration and End-to-End Delivery Plan

**Status:** Integration contract and sequencing plan. External services are not claimed connected.

## Integration principles
- One source of truth for user identity, author ownership, order state, financial ledger and manuscript processing state.
- Frontend consumes typed contracts; it does not infer permissions or create privileged state.
- Backend enforces authorization independently of UI.
- Provider integrations use adapters with explicit status, error and retry contracts.
- All asynchronous workflows have idempotency keys, correlation IDs, bounded retries and audit events.
- Integrate in small reviewed pull requests; never merge the whole draft stack as a batch.

## Dependency order
1. Phase 1 public website and responsive baseline.
2. Author identity mapping and unified sign-in.
3. Canonical schema and migration order, RLS/grants and Admin/Editor matrix.
4. Private Storage and legacy access lockdown.
5. Manuscript metadata, quarantine schema and cross-row integrity.
6. Worker identity, fenced job leases and one-object capabilities.
7. Control-plane transaction/outbox and scanner/parser implementation.
8. Author manuscript UI connected to real server states.
9. Publishing service catalogue, enquiry/quote/order contracts.
10. Payments/refunds/ledger and royalty statements.
11. AI provider adapters, quotas, credits and approval workflow.
12. Cover, print production, audio/video and distribution adapters.
13. Reader account, library and marketplace only after rights/fulfilment readiness.

## Service contracts
| Capability | Caller | Contract / response | Security boundary |
|---|---|---|---|
| Sign-in | Browser | Auth session; role-routed destination | Verified Auth + trusted role lookup |
| Author workspace | Browser | Own profile/projects/status only | Active author mapping + RLS |
| Enquiry | Public browser | Accepted/reference ID or clear failure | Validation, rate limit, privacy consent |
| Manuscript project | Author browser | Project ID/status; server assigns ownership | RLS and DB-generated ID |
| Upload session | Author browser | Short-lived one-object quarantine capability | Server verifies author/project/version/limits |
| Finalize upload | Author browser | Processing job reference | Server verifies actual Storage metadata; transactional outbox |
| Scan/parse | Worker | Job result and audit event | Authenticated worker identity + fenced lease |
| AI review | Author browser via server | Findings, usage estimate and status | Quota reservation, provider secret server-side |
| Quote/order | Author browser | Versioned quote/order state | Contract, payment confirmation and audit |
| Royalty statement | Author browser | Reconciled statement period | Own author ID; immutable ledger |
| Admin operations | Admin UI | Approved catalogue/service operations | Admin-only DB policies and audit |

## End-to-end author journey and gates
1. Visitor reads service/package details and submits an enquiry.
2. Operations responds with a versioned quote and scope.
3. Author accepts scope and contract; payment is confirmed by provider webhook, not browser redirect.
4. Invited author signs in; active author mapping is checked.
5. Author creates manuscript project and receives a safe upload session.
6. File is quarantined; trusted scanner/parser updates state.
7. AI/editorial report is generated; author accepts/rejects findings.
8. Cover/formatting and print specifications are prepared.
9. Author approves final cover, interior proof, metadata, list price and quantity.
10. Order enters production; fulfilment status and tracking are recorded.
11. Sales statements are imported and reconciled.
12. Author receives a transparent royalty statement with source-backed deductions and net payable.

At every step, failure is visible and recoverable. No workflow can skip approval or claim completion without authoritative backend state.

## Integration risks and mitigations
| Risk | Mitigation |
|---|---|
| Multiple PRs alter same workflow/schema | Single canonical branch sequence; integration owner reviews dependency graph |
| Migration drift | Sorted migration runner and fixture parity test |
| UI says success before server commit | UI waits for authoritative response and handles retry/idempotency |
| Duplicate payments/orders | Provider idempotency keys and webhook reconciliation |
| Cross-author access | RLS + grants + composite FKs + two-author tests |
| Upload bypass | Restrictive legacy Storage policy and quarantine-only server capability |
| Worker identity spoofing | Verified principal; ignore body-supplied worker ID |
| AI overspend | Pre-reserved credits, quotas, cost ceilings and kill switch |
| Rights/fulfilment overclaim | Provider capability registry; label unverified integrations as planned |
| Production migration failure | Backup, dry run, lock analysis, rollback/forward-fix and owner approval |

## Release environments
- **Local/CI:** synthetic data, disposable PostgreSQL, mocked provider adapters.
- **Disposable hosted Supabase:** manually provisioned isolated project, dedicated test accounts, environment secrets, no real author content.
- **Staging:** owner-approved non-production deployment with synthetic data and verified integrations.
- **Production:** only after independent QA PASS, backup/restore readiness and explicit owner approval.

## Integration acceptance
- Clean install and upgrade migrations produce the same schema.
- Every frontend API operation maps to a documented authorization contract.
- All author-facing states originate from backend truth.
- Full author journey passes in staging with synthetic data.
- Payment, refunds, production and royalty records reconcile.
- No feature is described as live until its external dependency is connected and verified.
