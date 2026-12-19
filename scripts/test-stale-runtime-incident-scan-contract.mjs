import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219001000_stale_runtime_incident_scan.sql", "utf8");
for (const marker of [
  "agent_office_scan_stale_runtime_incidents", "agent_office_runtime_health",
  "STALE_HEARTBEAT", "agent_office_incident_events", "agent_office_is_owner",
  "p_threshold_seconds", "occurrence_count",
]) assert.ok(migration.includes(marker), `Stale runtime scan contract missing: ${marker}`);

const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
assert.ok(office.includes("agent_office_scan_stale_runtime_incidents"), "Owner API must call the stale runtime scan RPC.");
const ui = readFileSync("agent-office.html", "utf8");
for (const marker of ["scanStaleRuntimes", "scan_stale_runtimes", "incidentScanMessage"]) {
  assert.ok(ui.includes(marker), `Stale runtime scan UI missing: ${marker}`);
}
console.log("PASS: Owner-only stale runtime scan and idempotent incident contract.");
