# ORVANIA Manuscript Control-Plane Prototype

**Status: local policy prototype only. Not a deployed API, Supabase Edge Function, or production-ready upload workflow.**

## Scope
This prototype implements adapter-driven policy for:
- Verified-user to active-author mapping.
- Author-owned project creation.
- Short-lived, single-object quarantine upload authorization.
- Server-side Storage metadata inspection at finalization.
- Atomic repository contract for version metadata + scan outbox + audit + state transition.
- Safe status projection.
- Download authorization only for a ready artifact in the clean bucket.

## Adapter contracts
- `verifyUser(request)`: must validate a Supabase JWT signature, issuer, audience, expiry and subject. Never decode-only.
- `resolveActiveAuthor(userId)`: must resolve exactly one active author mapping; missing/ambiguous/inactive fails closed.
- `repository`: all ownership checks and state changes must use transactional database operations. `finalizeAndEnqueueScan` MUST atomically insert version metadata, enqueue exactly one outbox job, append audit and transition the session.
- `storage.inspectObject`: fetches actual object metadata from trusted Storage API, not browser claims.
- Upload-session creation re-checks the repository response against the verified author, project, filename, media type, size, expiry window and exact quarantine object-key shape before issuing any capability. Finalization rejects an observed Storage media type that conflicts with the authorized session; file signatures still require scanner validation.
- `uploadAuthorizer.issue`: creates one-time, no-upsert, quarantine-only upload authorization. Verify real Supabase semantics before implementing.
- `downloadAuthorizer.issue`: issues a short-lived read capability for one clean artifact only.

## Format and limits
Initial upload allowlist: TXT, DOCX, ODT; maximum 50 MiB; one-time session expiry 10 minutes. PDF/RTF remain disabled pending isolated parser support. Declared media type and filename are untrusted hints. Scanner must perform file-signature and content validation.

## Critical release blockers
1. Replace the prototype's opaque path ID helper with a cryptographically secure UUID from the trusted server runtime.
2. Implement and test Supabase JWT verification and author mapping using a disposable Supabase project.
3. Implement repository transactions, constraints, idempotency, audit append-only enforcement and transactional outbox.
4. Implement server-generated upload authorization and prove expiry, no-upsert and object scoping.
5. Ensure quarantine is private and unreadable by authors, parser and AI until explicit worker authorization.
6. Wire scanner/parser worker gateway using authenticated worker identity and short-lived object capabilities.
7. Only promote validated outputs to clean storage; never let browser or scanner client set `ready`.
8. Add rate/size/quota controls, orphan cleanup, retention, backup/restore and security monitoring.
9. Execute two-author, anonymous, editor, admin, revoked-user and worker isolation tests against a disposable Supabase project.
10. Do not enable author uploads until every release blocker has passed review.

## Test
```sh
npm run test:control-plane
```
Tests use fake adapters and prove policy flow only; they do not prove Supabase, Storage, JWT or database behavior.
