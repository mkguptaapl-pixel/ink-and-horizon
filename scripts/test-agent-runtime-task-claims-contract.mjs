import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219001400_agent_runtime_task_claims.sql", "utf8");
for (const marker of [
  "agent_office_claim_runtime_task",
  "agent_office_renew_runtime_task_lease",
  "runtime_lease_expires_at",
  "runtime_claim_attempts",
  "for update skip locked",
  "service_role",
  "approval_required",
  "verification_status<>'verified'",
  "agent_office_guard_task_write",
  "Only the Owner or signed runtime service may change runtime task lease fields",
]) assert.ok(migration.toLowerCase().includes(marker.toLowerCase()), `Runtime task claim migration missing: ${marker}`);

const runtime = readFileSync("supabase/functions/agent-runtime/index.ts", "utf8");
for (const marker of [
  '"claim_task"',
  '"renew_task_lease"',
  'rpc("agent_office_claim_runtime_task"',
  'rpc("agent_office_renew_runtime_task_lease"',
  "verifyRuntimeRequest",
  "agent_office_consume_runtime_nonce",
]) assert.ok(runtime.includes(marker), `Signed runtime task-claim API missing: ${marker}`);

const sqlTest = readFileSync("supabase/tests/agent-runtime-task-claims-security.sql", "utf8");
for (const marker of [
  "agent_office_claim_runtime_task",
  "agent_office_renew_runtime_task_lease",
  "approval_required",
  "runtime_lease_expires_at",
  "runtime_claim_attempts",
  "expired pre-start lease",
  "L4 department member unexpectedly extended a runtime lease",
]) assert.ok(sqlTest.toLowerCase().includes(marker.toLowerCase()), `Runtime task claim security test missing: ${marker}`);

console.log("PASS: Signed Agent Runtime task claim, lease and approval-gate contract.");
