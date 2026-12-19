import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000300_agent_runtime_attestation.sql", "utf8");
const runtime = readFileSync("supabase/functions/agent-runtime/index.ts", "utf8");
const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
const config = readFileSync("supabase/config.toml", "utf8");

for (const marker of [
  "agent_office_runtime_credentials", "agent_office_runtime_events",
  "agent_office_issue_runtime_credential", "agent_office_revoke_runtime_credential",
  "agent_office_ingest_runtime_event", "service_role",
  "task_started", "task_succeeded", "task_failed", "heartbeat",
  "digest(", "approval_required", "revoked_at", "expires_at",
]) assert.ok(migration.includes(marker), `Runtime migration is missing: ${marker}`);

for (const marker of [
  "SUPABASE_SERVICE_ROLE_KEY", "verifyRuntimeRequest", "agent_office_consume_runtime_nonce", "agent_office_ingest_runtime_event",
  "orv_rt_", "heartbeat", "task_started", "task_succeeded", "task_failed",
  "MAX_BODY_BYTES", "Cache-Control", "no-store",
]) assert.ok(runtime.includes(marker), `Runtime endpoint is missing: ${marker}`);

assert.ok(!runtime.includes("createClient(supabaseUrl, publicKey"), "Runtime endpoint must not use a public key for privileged ingestion.");
assert.ok(office.includes("agent_office_issue_runtime_credential"), "Owner API must expose credential issuance.");
assert.ok(office.includes("agent_office_revoke_runtime_credential"), "Owner API must expose credential revocation.");
assert.match(config, /\[functions\.agent-runtime\][\s\S]*?verify_jwt\s*=\s*false/, "Custom runtime bearer credentials require explicit JWT verification override; the endpoint performs its own credential verification.");
console.log("PASS: Agent Runtime credential, ingestion and server-side security contract.");
