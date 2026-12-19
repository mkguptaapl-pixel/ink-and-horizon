import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219000600_department_manager_assignment.sql", "utf8");
const api = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
const ui = readFileSync("agent-office.html", "utf8");

for (const marker of [
  "manager_agent_id", "agent_office_assign_department_manager",
  "agent_office_is_owner", "department_id", "suspended", "permission_level",
  "verification_status", "audit_events",
]) assert.ok(migration.includes(marker), `Department manager migration is missing: ${marker}`);

assert.ok(api.includes("assign_department_manager"), "Owner API must expose manager assignment.");
assert.ok(ui.includes("managerForm"), "Owner UI must expose manager assignment.");
assert.ok(ui.includes("Department Manager"), "UI must label department manager assignment.");
assert.ok(ui.includes("does not grant permissions"), "UI must explain manager assignment is not a permission grant.");
console.log("PASS: Department Manager assignment security contract.");
