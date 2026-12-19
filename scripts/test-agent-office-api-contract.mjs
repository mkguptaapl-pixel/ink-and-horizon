import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../supabase/functions/agent-office/index.ts', import.meta.url), 'utf8');
const config = await readFile(new URL('../supabase/config.toml', import.meta.url), 'utf8');
const ownerUi = await readFile(new URL('../agent-office.html', import.meta.url), 'utf8');
const actionRequestSource = await readFile(new URL('../supabase/functions/agent-office/action-request.ts', import.meta.url), 'utf8');

assert.match(config, /\[functions\.agent-office\]\s*verify_jwt\s*=\s*true/,
  'Agent Office Edge Function must require Supabase JWT verification');
assert.match(source, /client\.auth\.getUser\(accessToken\)/,
  'Existing Agent Office routes must retain verified caller authentication');
assert.match(source, /Authorization:\s*"Bearer "\s*\+\s*accessToken/,
  'Existing Agent Office routes must forward the verified caller token to the RLS client');
assert.doesNotMatch(source, /contextResult\.data\.supabase/,
  'The privileged server context must not replace the existing caller client for all routes');
assert.match(source, /ORVANIA_ALLOWED_ORIGINS/,
  'Agent Office must enforce an explicit website-origin allowlist');
assert.match(source, /MAX_BODY_BYTES/,
  'Agent Office request bodies must have a strict size limit');
assert.doesNotMatch(source, /Access-Control-Allow-Origin["']?\s*[:,]\s*["']\*["']/,
  'Agent Office must not use wildcard CORS');
assert.doesNotMatch(source, /console\.(?:log|warn|error)\([^\n]*(?:accessToken|authorization|apikey)/i,
  'Agent Office must not log credentials or bearer tokens');

for (const table of [
  'agent_office_departments','agent_office_agents','agent_office_agent_skills',
  'agent_office_tool_grants','agent_office_tasks','agent_office_executions',
  'agent_office_approval_requests','agent_office_audit_events',
]) {
  assert.ok(source.includes(`from("${table}")`),
    `Agent Office API is missing the RLS-scoped ${table} resource`);
}
for (const action of [
  'create_task','request_approval','decide_approval','suspend_agent',
  'set_membership','update_agent_status','grant_tool','revoke_tool',
  'assign_skill','remove_skill',
]) {
  assert.ok(source.includes(`case "${action}"`), `Agent Office API is missing action ${action}`);
}
assert.doesNotMatch(source, /case\s+["'](?:run_tool|execute_tool|execute_action)["']/,
  'The governance API must not invoke external tools or execute approved actions itself');


const ownerCheckIndex = source.indexOf('client.rpc("agent_office_is_owner")');
const credentialListIndex = source.indexOf('client.rpc("agent_office_list_runtime_credentials")');
const ownerGateIndex = source.lastIndexOf("if (isOwner === true)", credentialListIndex);
assert.ok(ownerCheckIndex >= 0 && credentialListIndex > ownerCheckIndex,
  'Agent Office GET must resolve Owner status before reading Owner-only runtime credential metadata');
assert.ok(ownerGateIndex > ownerCheckIndex && credentialListIndex > ownerGateIndex,
  'Only a verified Owner may invoke the Owner-only runtime credential listing RPC');


const grantAction = source.split('case "grant_tool":')[1]?.split('case "revoke_tool":')[0] ?? "";
const revokeAction = source.split('case "revoke_tool":')[1]?.split('case "assign_skill":')[0] ?? "";
assert.match(grantAction, /client\.rpc\("agent_office_set_tool_grant"/,
  "Grant creation must use the Agent-first governance RPC after direct authenticated grant writes are revoked");
assert.match(grantAction, /p_revoke:\s*false/,
  "Grant creation must call the governance RPC in create/update mode");
assert.match(revokeAction, /client\.rpc\("agent_office_revoke_tool_grant"/,
  "Grant revocation must use the Agent-first ID-specific governance RPC");
assert.match(revokeAction, /p_grant_id:\s*grantId/,
  "Grant revocation must target the exact selected grant ID, preventing tuple-reuse races");
assert.doesNotMatch(source, /from\("agent_office_tool_grants"\)\s*\.(?:insert|update|delete)\(/,
  "The authenticated Agent Office Edge Function must not bypass Agent-first grant governance with direct table writes");

assert.match(ownerUi, /client\.from\('agent_office_action_approval_envelopes'\)/,
  'Owner UI must fetch action envelopes through authenticated RLS, never a service key');
assert.match(ownerUi, /client\.rpc\('agent_office_decide_action_approval'/,
  'Action-kind approvals must use the dedicated Owner decision RPC');
assert.match(ownerUi, /data-action-approval/,
  'Action approvals must have a distinct decision control from workflow approvals');
assert.match(ownerUi, /Exact canonical payload|canonical_payload/,
  'Owner UI must display the exact digest-bound canonical payload');
assert.match(ownerUi, /Exact canonical envelope|canonical_envelope/,
  'Owner UI must display the exact digest-bound canonical envelope');
assert.match(ownerUi, /data-approval=/,
  'Workflow approvals must retain their separate generic decision path');



const approvalRequestStart = source.indexOf('case "request_approval":');
const approvalRequestEnd = source.indexOf('case "decide_approval":', approvalRequestStart);
assert.ok(approvalRequestStart >= 0 && approvalRequestEnd > approvalRequestStart,
  "Agent Office must retain an explicit request_approval API action");
const approvalRequestAction = source.slice(approvalRequestStart, approvalRequestEnd);
assert.match(approvalRequestAction, /createSupabaseContext\(request,\s*\{\s*auth:\s*"none"\s*\}\)/,
  "Only the action-request path may create the Supabase server context");
assert.match(approvalRequestAction, /approvalContext\.data\.supabaseAdmin/,
  "The service-role-only request RPC must use the server-only admin client");
assert.equal((source.match(/createSupabaseContext\(/g) ?? []).length, 1,
  "The privileged context must be created only once and only inside the action-request branch");
assert.ok(
  approvalRequestAction.indexOf("ORVANIA_ACTION_APPROVALS_ENABLED") < approvalRequestAction.indexOf("createSupabaseContext("),
  "The default-off feature gate must run before creating the privileged server context",
);
assert.ok(
  approvalRequestAction.indexOf("validateActionApprovalRequest(payload)") < approvalRequestAction.indexOf("createSupabaseContext("),
  "The exact request-field allowlist must be checked before creating the privileged server context",
);
assert.ok(
  approvalRequestAction.indexOf('from("agent_office_agents")') < approvalRequestAction.indexOf("createSupabaseContext(") &&
    approvalRequestAction.indexOf('from("agent_office_owners")') < approvalRequestAction.indexOf("createSupabaseContext(") &&
    approvalRequestAction.indexOf('from("agent_office_memberships")') < approvalRequestAction.indexOf("createSupabaseContext("),
  "Caller-RLS Agent visibility and L3/Owner authority checks must precede private catalog access and admin context creation",
);
assert.match(approvalRequestAction, /p_requested_by:\s*userId/,
  "Only the independently Auth-verified user ID may be passed to the request RPC");
assert.doesNotMatch(source, /Deno\.env\.get\(["']SUPABASE_(?:SECRET_KEYS|SERVICE_ROLE_KEY)["']\)/,
  "Edge Function must not manually read or expose Supabase secret keys");
const readBodyStart = source.indexOf("async function readBody");
const readBodyEnd = source.indexOf("function databaseFailure", readBodyStart);
const readBodySource = source.slice(readBodyStart, readBodyEnd);
assert.match(readBodySource, /const rawBytes = new Uint8Array\(total\)/,
  "Request body parser must preserve the original bounded UTF-8 bytes");
assert.match(readBodySource, /parseStrictApprovalJson\(rawBytes\)/,
  "Strict JSON validation must run against raw bytes before action routing");
assert.doesNotMatch(readBodySource, /JSON\.parse/,
  "Ordinary JSON.parse must not route requests before strict duplicate-key validation");
assert.match(approvalRequestAction, /ORVANIA_ACTION_APPROVALS_ENABLED["']\)\s*!==\s*"true"/,
  "Action request path must remain disabled by default behind an explicit server-side rollout flag");
assert.match(approvalRequestAction, /validateActionApprovalRequest\(payload\)/,
  "The action request must enforce an exact allowlisted input schema before using caller values");
assert.match(approvalRequestAction, /client[\s\S]*?from\(["']agent_office_agents["']\)/,
  "Agent visibility must be checked through the caller-RLS client");
assert.match(approvalRequestAction, /admin[\s\S]*?from\(["']agent_office_action_catalog["']\)/,
  "Only the server admin client may read the server-owned action catalog");
assert.match(actionRequestSource, /ACTION_REQUEST_KEYS/,
  "The request validator must use an exact allowlist of accepted request fields");
assert.match(actionRequestSource, /payload_schema_open_object_not_supported/,
  "Every nested object in the trusted payload schema must reject additional properties");
assert.match(actionRequestSource, /payload_schema_regex_not_supported/,
  "Regex-based payload schema keywords must be disabled to bound validation cost");
assert.match(approvalRequestAction, /buildActionApprovalEnvelope\(/,
  "Action payload and envelope digests must be computed server-side");
assert.match(approvalRequestAction, /admin\.rpc\(\s*"agent_office_request_action_approval"/,
  "The server-only request RPC must be used after validation");
assert.match(approvalRequestAction, /approval_requests_disabled/,
  "Disabled action request creation must return a stable fail-closed code");
assert.match(approvalRequestAction, /response\(origin,\s*origins,\s*503/,
  "Disabled action request creation must return HTTP 503");
assert.doesNotMatch(approvalRequestAction, /from\(["']agent_office_approval_requests["']\)\s*\.insert\(/,
  "The Edge Function must never directly INSERT approval rows");
assert.match(approvalRequestAction, /builtEnvelope\.payloadSha256[\s\S]*builtEnvelope\.envelopeSha256/,
  "Only server-computed digests may be passed to the guarded request RPC");

console.log('Agent Office Edge Function security contract passed.');
