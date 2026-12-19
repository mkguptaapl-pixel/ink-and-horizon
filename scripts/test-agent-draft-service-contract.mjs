import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000700_agent_draft_review_service.sql", "utf8");
const runtime = readFileSync("supabase/functions/agent-drafts/index.ts", "utf8");
const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
const ui = readFileSync("agent-office.html", "utf8");

for (const marker of [
  "agent_office_agent_drafts", "agent_office_set_agent_permission_level",
  "agent_office_create_draft", "agent_office_update_draft", "agent_office_review_draft",
  "permission_level>=2", "body_sha256", "approved", "rejected", "service_role",
]) assert.ok(migration.includes(marker), `Draft service migration is missing: ${marker}`);

for (const marker of [
  "SUPABASE_SERVICE_ROLE_KEY", "verifyRuntimeRequest", "agent_office_consume_runtime_nonce", "agent_office_create_draft",
  "agent_office_update_draft", "orv_rt_", "MAX_BODY_BYTES",
]) assert.ok(runtime.includes(marker), `Agent Draft endpoint is missing: ${marker}`);

assert.ok(office.includes("agent_office_agent_drafts"), "Owner API must return draft review records.");
assert.ok(office.includes("review_draft"), "Owner API must expose draft review.");
assert.ok(ui.includes("draftReviewList"), "Owner UI must show draft review queue.");
assert.ok(ui.includes("permissionLevelForm"), "Owner UI must assign Agent permission levels.");
assert.ok(ui.includes("does not publish"), "UI must distinguish draft approval from publication.");
console.log("PASS: Agent Draft Service security contract.");
