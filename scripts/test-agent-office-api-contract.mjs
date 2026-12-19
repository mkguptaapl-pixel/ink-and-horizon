import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../supabase/functions/agent-office/index.ts', import.meta.url), 'utf8');
const trustedRequestSource = await readFile(new URL('../supabase/functions/agent-action-approval-request/index.ts', import.meta.url), 'utf8');
const trustedRequestHelpers = await readFile(new URL('../supabase/functions/agent-action-approval-request/approval-request.ts', import.meta.url), 'utf8');
const config = await readFile(new URL('../supabase/config.toml', import.meta.url), 'utf8');

const ownerUi = await readFile(new URL('../agent-office.html', import.meta.url), 'utf8');

assert.match(config, /\[functions\.agent-office\]\s*verify_jwt\s*=\s*true/,
  'Agent Office Edge Function must require Supabase JWT verification');
assert.match(source, /client\.auth\.getUser\(accessToken\)/,
  'Agent Office must validate the supplied user session with Supabase Auth');
assert.match(source, /Authorization:\s*"Bearer "\s*\+\s*accessToken/,
  'Database requests must carry the caller user JWT so RLS applies');
assert.match(source, /ORVANIA_ALLOWED_ORIGINS/,
  'Agent Office must enforce an explicit website-origin allowlist');
assert.match(source, /MAX_BODY_BYTES/,
  'Agent Office request bodies must have a strict size limit');
assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS|service_role/i,
  'Agent Office API must never use a service-role or secret key');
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

console.log('Agent Office Edge Function security contract passed.');

const approvalRequestStart = source.indexOf('case "request_approval":');
const approvalRequestEnd = source.indexOf('case "decide_approval":', approvalRequestStart);
assert.ok(approvalRequestStart >= 0 && approvalRequestEnd > approvalRequestStart,
  "Agent Office must retain an explicit request_approval API action");
const approvalRequestAction = source.slice(approvalRequestStart, approvalRequestEnd);
assert.match(approvalRequestAction, /approval_requests_disabled/,
  "Approval request creation must fail closed until a trusted canonicalization boundary exists");
assert.match(approvalRequestAction, /response\(origin,\s*origins,\s*503/,
  "Disabled approval creation must return HTTP 503 rather than accept an unverified request");
assert.doesNotMatch(approvalRequestAction, /agent_office_request_approval|from\(["']agent_office_approval_requests["']\)\s*\.insert\(/,
  "The caller-JWT endpoint must not invoke a digest-accepting RPC or directly INSERT approval rows");
assert.doesNotMatch(approvalRequestAction, /payloadSha256|payload_sha256/,
  "The disabled caller-JWT path must not accept or forward a caller-supplied digest");

const trustedFunctionConfig = config.match(/\\[functions\\.agent-action-approval-request\\]([\\s\\S]*?)(?=\\n\\[|$)/)?.[1] ?? "";
assert.match(trustedFunctionConfig, /verify_jwt\\s*=\\s*true/,
  "Trusted request Edge Function must require platform JWT verification");
assert.match(trustedRequestSource, /createSupabaseContext\\(request,\\s*\\{\\s*auth:\\s*["']user["']/,
  "Trusted request endpoint must verify the caller JWT using Supabase server context");
assert.match(trustedRequestSource, /context\\.userClaims\\?\\.id/,
  "Requester identity must come only from verified Supabase claims");
assert.match(trustedRequestSource, /context\\.supabaseAdmin\\.rpc\\(\\s*["']agent_office_request_action_approval["']/,
  "Only the server-side admin client may invoke the service-role-only request RPC");
assert.match(trustedRequestSource, /context\\.supabase[\\s\\S]*?from\\(["']agent_office_agents["']\\)/,
  "Agent metadata lookup must use the caller-RLS client");
assert.match(trustedRequestSource, /context\\.supabaseAdmin[\\s\\S]*?from\\(["']agent_office_action_catalog["']\\)/,
  "Action catalog must be read only through the server-side admin client");
assert.match(trustedRequestSource, /parseActionApprovalRequest\\(requestBytes\\)/,
  "Original bounded request bytes must be passed to the strict approval JSON parser");
assert.match(trustedRequestSource, /actionApprovalRequestsEnabled\\(Deno\\.env\\.get\\(["']ORVANIA_ACTION_APPROVAL_REQUESTS_ENABLED["']\\)\\)/,
  "Trusted request endpoint must remain default-off unless explicitly enabled server-side");
assert.ok(
  trustedRequestSource.indexOf("actionApprovalRequestsEnabled") < trustedRequestSource.indexOf("createSupabaseContext"),
  "Feature gate must run before creating a privileged server context",
);
assert.match(trustedRequestSource, /validateActionPayloadSchema\\(input\\.payload,\\s*catalog\\.payload_schema\\)/,
  "Payload must be validated against the server-owned action catalog schema");
assert.match(trustedRequestSource, /p_requested_by:\\s*requesterId/,
  "The request RPC must receive the verified requester identity");
assert.doesNotMatch(trustedRequestSource, /payload\\.(?:requestedBy|userId|permissionLevel|requiredPermissionLevel)/,
  "Caller must not supply requester identity or permission thresholds");
assert.doesNotMatch(trustedRequestSource, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|sb_secret_/,
  "Server admin credentials must be encapsulated by the Supabase server context and never read into application response code");
assert.doesNotMatch(trustedRequestSource, /fetch\\(["']https?:|runAction|execute_tool|execute_action/,
  "Trusted request endpoint must not dispatch external actions or tools");
assert.match(trustedRequestHelpers, /parseStrictApprovalJson/,
  "Action request parser must reuse the strict raw-byte UTF-8 / duplicate-key scanner");
assert.match(trustedRequestHelpers, /canonicalizeApprovalValue/,
  "Action request helper must use the pinned RFC 8785 canonicalizer");
assert.match(trustedRequestHelpers, /additionalProperties !== false/,
  "Catalog payload schemas must reject unspecified properties by default");
