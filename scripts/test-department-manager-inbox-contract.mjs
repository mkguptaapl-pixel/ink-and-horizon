import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219001300_department_manager_inbox.sql", "utf8");
for (const marker of [
  "agent_office_manager_coordination_inbox",
  "permission_level >= 4",
  "agent_office_is_owner()",
  "security definer",
  "set search_path = ''",
  "revoke all on function",
  "grant execute on function",
]) assert.ok(migration.includes(marker), `Department Manager inbox migration missing: ${marker}`);

const api = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
for (const marker of [
  'rpc("agent_office_manager_coordination_inbox")',
  'accessMode: "department_manager"',
  'action !== "respond_work_package"',
]) assert.ok(api.includes(marker), `Department Manager API boundary missing: ${marker}`);

const ui = readFileSync("agent-office.html", "utf8");
for (const marker of [
  'id="managerDashboard"',
  'id="managerWorkPackageList"',
  'id="managerDepartmentList"',
  "Department Manager workspace",
  "renderManagerWorkspace",
]) assert.ok(ui.includes(marker), `Department Manager workspace UI missing: ${marker}`);

const sqlTest = readFileSync("supabase/tests/department-manager-inbox-security.sql", "utf8");
for (const marker of [
  "agent_office_manager_coordination_inbox",
  "permission_level=3",
  "permission_level=4",
  "Finance",
  "Technology",
  "Finance confidential package",
]) assert.ok(sqlTest.includes(marker), `Department Manager inbox security test missing: ${marker}`);

const e2e = readFileSync("tests/agent-office.spec.js", "utf8");
for (const marker of [
  "L4 department member sees only their department work packages",
  "L3 member is denied the Department Manager workspace",
  "managerDashboard",
  "managerWorkPackageList",
]) assert.ok(e2e.includes(marker), `Department Manager Playwright coverage missing: ${marker}`);

console.log("PASS: Department Manager inbox authorization, API and workspace contract.");
