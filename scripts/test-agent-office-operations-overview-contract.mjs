import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const page = readFileSync("agent-office.html", "utf8");
for (const marker of [
  'id="operationsOverview"',
  'id="opsQueuedAssigned"',
  'id="opsRunning"',
  'id="opsFailed"',
  'id="opsUnassigned"',
  'id="opsOpenIncidents"',
  'id="opsPendingHandoffs"',
  'id="opsDepartmentGrid"',
  'id="opsRiskList"',
  "function renderOperationsOverview()",
  "renderOperationsOverview();renderDepartments();",
  "health_state==='stale'",
  "status==='needs_information'",
]) assert.ok(page.includes(marker), `Agent Office operations overview missing: ${marker}`);

assert.ok(page.includes("Read-only snapshot"), "Operations overview must be explicitly read-only");
assert.ok(page.includes("No current operational exceptions"), "Empty state must be explicit");
assert.ok(!page.includes("operationsOverviewEnabled"), "Do not introduce a separate feature flag for this read-only panel");

const tests = readFileSync("tests/agent-office.spec.js", "utf8");
for (const marker of [
  "operationsOverview",
  "opsQueuedAssigned",
  "opsPendingHandoffs",
  "3 open tasks",
  "1 stale runtime",
]) assert.ok(tests.includes(marker), `Operations overview Playwright regression missing: ${marker}`);

console.log("Agent Office operations overview contract passed.");
