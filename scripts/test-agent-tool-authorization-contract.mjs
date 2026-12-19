import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000400_tool_authorization_preflight.sql", "utf8");
const endpoint = readFileSync("supabase/functions/agent-tool-authorize/index.ts", "utf8");
const config = readFileSync("supabase/config.toml", "utf8");

for (const marker of [
  "agent_office_authorize_tool_call", "service_role", "token_hash",
  "revoked_at", "expires_at", "verification_status", "runtime_status",
  "resource_scope", "permission_level>=3", "v_agent_permission_level < 3", "agent_permission_level_below_l3", "payload_sha256",
  "requested_action", "approval_requests", "task_id", "audit_events",
]) assert.ok(migration.includes(marker), `Tool authorization migration is missing: ${marker}`);

for (const marker of [
  "SUPABASE_SERVICE_ROLE_KEY", "crypto.subtle.digest", "agent_office_authorize_tool_call",
  "orv_rt_", "MAX_BODY_BYTES", "no-store", "toolKey", "resourceType",
  "resourceId", "requestedAction", "payloadSha256", "taskId", "approvalRequestId",
]) assert.ok(endpoint.includes(marker), `Tool authorization endpoint is missing: ${marker}`);

assert.ok(!endpoint.includes("tools.execute"), "Authorization preflight must not invoke external tools.");
assert.match(config, /\[functions\.agent-tool-authorize\][\s\S]*?verify_jwt\s*=\s*false/, "Custom runtime bearer credentials require explicit JWT verification override.");
console.log("PASS: Agent Tool Authorization preflight security contract.");
