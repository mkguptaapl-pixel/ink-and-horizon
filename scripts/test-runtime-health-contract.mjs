import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000500_runtime_health_and_rate_limits.sql", "utf8");
const runtime = readFileSync("supabase/functions/agent-runtime/index.ts", "utf8");
const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
const ui = readFileSync("agent-office.html", "utf8");

for (const marker of [
  "agent_office_runtime_health", "security_invoker=true", "health_state",
  "interval '2 minutes'", "heartbeat_age_seconds", "Runtime event rate limit exceeded",
  "interval '1 minute'", "120", "30",
]) assert.ok(migration.includes(marker), `Runtime health migration is missing: ${marker}`);

assert.ok(runtime.includes('code === "P0001"'), "Runtime endpoint must map rate limits to HTTP 429.");
assert.ok(office.includes("agent_office_runtime_health"), "Owner API must return derived runtime health.");
assert.ok(ui.includes("runtimeHealth"), "Owner UI must display derived runtime health.");
assert.ok(ui.includes("stale"), "Owner UI must visibly distinguish stale runtimes.");
console.log("PASS: Runtime health and rate-limit security contract.");
