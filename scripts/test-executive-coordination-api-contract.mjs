import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219001200_executive_coordination.sql", "utf8");
for (const marker of [
  "agent_office_create_coordination_plan", "agent_office_create_work_package",
  "agent_office_respond_work_package", "agent_office_coordination_snapshot",
  "agent_office_work_packages_scoped_read", "agent_office_handoff_events_scoped_read",
  "agent_office_is_owner()", "agent_office_has_access(v_department_id,4)",
]) assert.ok(migration.includes(marker), `Executive coordination migration missing: ${marker}`);

const api = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
for (const marker of [
  'from("agent_office_coordination_plans")',
  'from("agent_office_work_packages")',
  'from("agent_office_handoff_events")',
  'rpc("agent_office_coordination_snapshot")',
  'case "create_coordination_plan"',
  'case "create_work_package"',
  'case "respond_work_package"',
  'rpc("agent_office_create_coordination_plan"',
  'rpc("agent_office_create_work_package"',
  'rpc("agent_office_respond_work_package"',
]) assert.ok(api.includes(marker), `Owner API coordination contract missing: ${marker}`);

const ui = readFileSync("agent-office.html", "utf8");
for (const marker of [
  'id="coordinationPlanForm"', 'id="workPackageForm"',
  'id="coordinationPlanList"', 'id="workPackageList"',
  "create_coordination_plan", "create_work_package",
  "does not create an Agent task", "Executive coordination",
]) assert.ok(ui.includes(marker), `Executive coordination UI missing: ${marker}`);

console.log("PASS: Owner-only Executive coordination API and dashboard contract.");
