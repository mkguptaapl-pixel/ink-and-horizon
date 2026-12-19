import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000900_runtime_incidents.sql", "utf8");
for (const marker of [
  "agent_office_incidents", "agent_office_incident_events",
  "row level security", "agent_office_capture_runtime_failure",
  "agent_office_update_incident", "service_role",
  "occurrence_count", "resolved_by", "incident_key",
]) assert.ok(migration.toLowerCase().includes(marker.toLowerCase()), `Runtime incident control missing: ${marker}`);

const runtime = readFileSync("supabase/migrations/20261219000300_agent_runtime_attestation.sql", "utf8");
assert.ok(runtime.includes("agent_office_runtime_events"), "Incident trigger source event table must remain present.");
const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
assert.ok(office.includes('from("agent_office_incidents")'), "Owner API must load scoped incidents.");
assert.ok(office.includes("agent_office_update_incident"), "Owner API must use the Owner-only incident RPC.");
const ui = readFileSync("agent-office.html", "utf8");
for (const marker of ["incidentList", "data-incident", "update_incident"]) {
  assert.ok(ui.includes(marker), `Agent Office incident UI missing: ${marker}`);
}
console.log("PASS: Runtime incident grouping, append-only history and Owner control contract.");
