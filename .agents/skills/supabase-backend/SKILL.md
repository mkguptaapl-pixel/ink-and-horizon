---
name: supabase-backend
description: Designs and maintains ORVANIA Supabase schema, auth, storage and row-level security.
---

# Supabase Backend

## Non-negotiable security
- Enable RLS on every table exposed through the Data API.
- Deny by default; grant only the minimum required operation and rows.
- Never put service_role or database credentials in client code, GitHub, screenshots or logs.
- Validate authorization in database policies/functions, not only in UI route guards.
- Keep manuscript storage private; use narrowly scoped signed URLs only after authorization.
- Separate public catalogue data from private author, manuscript, contract and payment data.

## Workflow
1. Inspect actual schema, constraints, indexes, grants, triggers, policies and storage policies.
2. Document roles and ownership relationships.
3. Write additive, versioned SQL migrations and rollback notes.
4. Test as anonymous, author A, author B, editor and admin using synthetic accounts.
5. Attempt cross-author reads/writes and unauthorized storage access; all must be denied.
6. Verify signup, email confirmation, login, logout, password recovery and account status flows.
7. Record query results and policy evidence without exposing personal data.

## Completion
Migration applied, policy matrix passed, negative authorization tests passed, indexes considered, and rollback documented. Never assume a query passed without returned evidence.
