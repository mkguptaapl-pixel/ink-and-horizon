import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const migration = readFileSync("supabase/migrations/20261219001100_agent_performance_summary.sql", "utf8");
for (const marker of [
  "agent_office_performance_summary", "security_invoker=true",
  "agent_office_executions", "execution_count_7d", "success_rate_percent",
  "average_duration_seconds", "interval '7 days'", "agent_office_has_access(a.department_id,1)"",
]) assert.ok(migration.includes(marker), `Performance summary contract missing: ${marker}`);

const office = readFileSync("supabase/functions/agent-office/index.ts", "utf8");
assert.ok(office.includes('from("agent_office_performance_summary")'), "Owner API must load derived performance summaries.");
const ui = readFileSync("agent-office.html", "utf8");
for (const marker of ["performanceList", "success_rate_percent", "average_duration_seconds"]) {
  assert.ok(ui.includes(marker), `Performance UI missing: ${marker}`);
}
console.log("PASS: RLS-scoped Agent performance summary contract.");
