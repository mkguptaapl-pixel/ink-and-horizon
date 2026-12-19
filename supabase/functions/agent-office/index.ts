import { createSupabaseContext } from "npm:@supabase/server@1.10.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.1";
import { parseStrictApprovalJson } from "./approval-envelope.ts";
import { buildActionApprovalEnvelope, validateActionApprovalRequest } from "./action-request.ts";

const MAX_BODY_BYTES = 16_000;
const AGENT_STATUSES = new Set([
  "active", "idle", "busy", "pending_approval", "suspended", "disabled", "failed",
]);

type Payload = Record<string, unknown>;
type DbError = { code?: string; message?: string } | null;

function allowedOrigins(): string[] {
  return (Deno.env.get("ORVANIA_ALLOWED_ORIGINS") ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
}

function response(origin: string, origins: string[], status: number, body: Record<string, unknown>): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origins.includes(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers });
}

function textValue(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\u0000/g, "").trim();
  return cleaned.length > 0 && cleaned.length <= max ? cleaned : null;
}

function uuid(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ? value : null;
}

function integerLevel(value: unknown): number | null {
  return Number.isInteger(value) && typeof value === "number" && value >= 0 && value <= 5
    ? value : null;
}

async function readBody(request: Request): Promise<Payload> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty-body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("body-too-large");
    }
    chunks.push(value);
  }
  const rawBytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    rawBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  // Strict raw-byte validation happens before any action routing or JSON parsing.
  const parsed: unknown = parseStrictApprovalJson(rawBytes);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid-body");
  return parsed as Payload;
}

function databaseFailure(origin: string, origins: string[], error: DbError): Response {
  const code = error?.code ?? "unknown";
  console.warn("Agent Office database operation failed.", code);
  if (code === "42501" || code === "PGRST301" || code === "PGRST302") {
    return response(origin, origins, 403, { error: "You are not authorized for this Agent Office action." });
  }
  if (code === "23505") return response(origin, origins, 409, { error: "This Agent Office record already exists." });
  if (code === "23503" || code === "23514" || code === "22023") {
    return response(origin, origins, 400, { error: "The Agent Office request violates a data or workflow rule." });
  }
  return response(origin, origins, 500, { error: "The Agent Office request could not be completed." });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") ?? "";
  const origins = allowedOrigins();

  if (request.method === "OPTIONS") {
    if (!origin || !origins.includes(origin)) {
      return new Response("Origin not allowed", { status: 403, headers: { "Vary": "Origin" } });
    }
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin",
      },
    });
  }

  if (!origin || !origins.includes(origin)) {
    return response(origin, origins, 403, { error: "This website origin is not allowed." });
  }
  if (request.method !== "GET" && request.method !== "POST") {
    return response(origin, origins, 405, { error: "Method not allowed." });
  }

  // Preserve the existing caller-authenticated path for all ordinary Agent
  // Office routes. Older projects may not yet have created the new named
  // publishable/secret keys required by the server SDK.
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? "";
  if (!supabaseUrl || !anonKey || !accessToken) {
    return response(origin, origins, 401, { error: "A valid signed-in session is required." });
  }
  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: "Bearer " + accessToken } },
  });
  const { data: authData, error: authError } = await client.auth.getUser(accessToken);
  if (authError || !authData.user?.id) {
    return response(origin, origins, 401, { error: "Your session is invalid or expired." });
  }
  const userId = uuid(authData.user.id);
  if (!userId) return response(origin, origins, 401, { error: "A valid signed-in session is required." });

  if (request.method === "GET") {
    // Runtime credential metadata is Owner-only. Do not let this privileged RPC
    // fail the entire directory response for ordinary department members.
    const { data: isOwner, error: ownerCheckError } = await client.rpc("agent_office_is_owner");
    if (ownerCheckError) return databaseFailure(origin, origins, ownerCheckError);

    const queries = await Promise.all([
      client.from("agent_office_departments").select("*").order("name"),
      client.from("agent_office_agents").select("*").order("display_name"),
      client.from("agent_office_agent_skills").select("*").limit(1000),
      client.from("agent_office_tool_grants").select("*").order("granted_at", { ascending: false }).limit(500),
      client.from("agent_office_tasks").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_executions").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_approval_requests").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_audit_events").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_runtime_events").select("*").order("received_at", { ascending: false }).limit(100),
    ]);
    const failed = queries.find((item) => item.error);
    if (failed?.error) return databaseFailure(origin, origins, failed.error);

    let runtimeCredentials: unknown[] = [];
    if (isOwner === true) {
      const { data, error } = await client.rpc("agent_office_list_runtime_credentials");
      if (error) return databaseFailure(origin, origins, error);
      runtimeCredentials = data ?? [];
    }

    return response(origin, origins, 200, {
      userId,
      departments: queries[0].data ?? [],
      agents: queries[1].data ?? [],
      skills: queries[2].data ?? [],
      toolGrants: queries[3].data ?? [],
      tasks: queries[4].data ?? [],
      executions: queries[5].data ?? [],
      approvals: queries[6].data ?? [],
      auditEvents: queries[7].data ?? [],
      runtimeEvents: queries[8].data ?? [],
      runtimeCredentials,
    });
  }

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return response(origin, origins, 415, { error: "JSON requests are required." });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return response(origin, origins, 413, { error: "The Agent Office request is too large." });
  }

  let payload: Payload;
  try {
    payload = await readBody(request);
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "body-too-large";
    return response(origin, origins, tooLarge ? 413 : 400, {
      error: tooLarge ? "The Agent Office request is too large." : "The request body is invalid.",
    });
  }

  const action = textValue(payload.action, 60);
  if (!action) return response(origin, origins, 400, { error: "An Agent Office action is required." });

  try {
    switch (action) {
      case "create_task": {
        const departmentId = uuid(payload.departmentId);
        const title = textValue(payload.title, 180);
        const description = typeof payload.description === "string" ? payload.description.slice(0, 5000) : "";
        const agentId = payload.agentId === undefined || payload.agentId === null ? null : uuid(payload.agentId);
        const allowedPriorities = ["low", "normal", "high", "critical"];
        const priority = payload.priority == null ? "normal" : String(payload.priority);
        if (!departmentId || !title || (payload.agentId != null && !agentId)
          || !allowedPriorities.includes(priority)
          || (payload.approvalRequired != null && typeof payload.approvalRequired !== "boolean")) {
          return response(origin, origins, 400, { error: "A valid department, title and optional Agent are required." });
        }
        const { data, error } = await client.from("agent_office_tasks").insert({
          department_id: departmentId, agent_id: agentId, title, description,
          priority, approval_required: payload.approvalRequired === true,
        }).select("id,status").single();
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 201, { ok: true, task: data });
      }
      case "request_approval": {
        // Action approval creation remains disabled unless explicitly enabled
        // by a reviewed server-side rollout change.
        if (Deno.env.get("ORVANIA_ACTION_APPROVALS_ENABLED") !== "true") {
          return response(origin, origins, 503, {
            error: "Action approval requests are disabled until the reviewed rollout is explicitly enabled.",
            code: "approval_requests_disabled",
          });
        }

        let requestInput: ReturnType<typeof validateActionApprovalRequest>;
        try {
          requestInput = validateActionApprovalRequest(payload);
        } catch {
          return response(origin, origins, 400, {
            error: "The action approval request fields are invalid.",
            code: "invalid_action_request",
          });
        }
        const {
          agentId, taskId, actionKey, grantScope, requestSummary, resourceId,
          payload: actionPayload,
        } = requestInput;

        // Check Agent visibility and the caller's L3/Owner authority through
        // RLS before reading the private action catalog or creating an admin client.
        const { data: agentData, error: agentError } = await client
          .from("agent_office_agents")
          .select("id,department_id")
          .eq("id", agentId)
          .maybeSingle();
        if (agentError) return databaseFailure(origin, origins, agentError);
        const agent = agentData as unknown as Record<string, unknown> | null;
        const departmentId = agent ? uuid(agent.department_id) : null;
        if (!agent || !departmentId) {
          return response(origin, origins, 403, { error: "The requested Agent is not available to this user." });
        }

        const [ownerResult, membershipResult] = await Promise.all([
          client.from("agent_office_owners").select("user_id").eq("user_id", userId).maybeSingle(),
          client.from("agent_office_memberships").select("permission_level")
            .eq("user_id", userId).eq("department_id", departmentId)
            .eq("is_active", true).gte("permission_level", 3).maybeSingle(),
        ]);
        if (ownerResult.error) return databaseFailure(origin, origins, ownerResult.error);
        if (membershipResult.error) return databaseFailure(origin, origins, membershipResult.error);
        if (!ownerResult.data && !membershipResult.data) {
          return response(origin, origins, 403, { error: "Active department L3 or Owner authority is required." });
        }

        // Only the explicitly enabled and pre-authorized action path creates
        // a privileged server context. Missing new Supabase keys fail closed.
        let approvalContext: Awaited<ReturnType<typeof createSupabaseContext>>;
        try {
          approvalContext = await createSupabaseContext(request, { auth: "none" });
        } catch {
          return response(origin, origins, 503, {
            error: "The trusted action approval service is not configured.",
            code: "approval_request_service_unavailable",
          });
        }
        if (approvalContext.error || !approvalContext.data) {
          return response(origin, origins, 503, {
            error: "The trusted action approval service is not configured.",
            code: "approval_request_service_unavailable",
          });
        }
        // The caller identity was independently verified with Auth above;
        // this context is intentionally admin-only and does not replace it.
        const admin = approvalContext.data.supabaseAdmin as SupabaseClient;

        const { data: catalogData, error: catalogError } = await admin
          .from("agent_office_action_catalog")
          .select("*")
          .eq("action_key", actionKey)
          .eq("enabled", true)
          .maybeSingle();
        if (catalogError) return databaseFailure(origin, origins, catalogError);
        const catalog = catalogData as unknown as Record<string, unknown> | null;
        if (!catalog || catalog.enabled !== true) {
          return response(origin, origins, 403, {
            error: "This action is not enabled in the server-owned action catalog.",
            code: "action_not_enabled",
          });
        }

        const requiredPermissionLevel = integerLevel(catalog.required_permission_level);
        const schemaVersion = typeof catalog.schema_version === "number" && Number.isInteger(catalog.schema_version)
          ? catalog.schema_version : null;
        const catalogVersion = typeof catalog.catalog_version === "number" && Number.isInteger(catalog.catalog_version)
          ? catalog.catalog_version : null;
        const toolKey = textValue(catalog.tool_key, 120);
        const resourceType = textValue(catalog.resource_type, 120);
        if (resourceId === null && catalog.allow_null_resource_id !== true) {
          return response(origin, origins, 400, {
            error: "This action requires an explicit resource ID.",
            code: "resource_id_required",
          });
        }
        if (requiredPermissionLevel === null || schemaVersion === null || catalogVersion === null ||
            !toolKey || !resourceType) {
          return response(origin, origins, 503, {
            error: "The server-owned action catalog entry is incomplete.",
            code: "action_catalog_invalid",
          });
        }

        let builtEnvelope;
        try {
          builtEnvelope = await buildActionApprovalEnvelope({
            agentId, departmentId, taskId, actionKey, toolKey, resourceType, resourceId,
            grantScope, requiredPermissionLevel, schemaVersion, catalogVersion,
            allowNullResourceId: catalog.allow_null_resource_id === true,
            payloadSchema: catalog.payload_schema, payload: actionPayload,
          });
        } catch (error) {
          const reason = error instanceof Error ? error.message : "invalid_action_payload";
          const invalidCatalog = reason.startsWith("payload_schema_") || reason === "action_envelope_input_invalid";
          return response(origin, origins, invalidCatalog ? 503 : 400, {
            error: invalidCatalog ? "The server-owned action schema is invalid." : "The action payload does not match the enabled action schema.",
            code: invalidCatalog ? "action_schema_unavailable" : "invalid_action_payload",
          });
        }

        const { data: approvalId, error: requestError } = await admin.rpc(
          "agent_office_request_action_approval",
          {
            p_requested_by: userId,
            p_agent_id: agentId,
            p_task_id: taskId,
            p_action_key: actionKey,
            p_resource_id: resourceId,
            p_grant_scope: grantScope,
            p_request_summary: requestSummary,
            p_payload_sha256: builtEnvelope.payloadSha256,
            p_envelope_sha256: builtEnvelope.envelopeSha256,
            p_canonical_payload: builtEnvelope.canonicalPayload,
            p_canonical_envelope: builtEnvelope.canonicalEnvelope,
          },
        );
        if (requestError) return databaseFailure(origin, origins, requestError);
        if (typeof approvalId !== "string") {
          return response(origin, origins, 409, { error: "The action approval request could not be created." });
        }
        return response(origin, origins, 201, { ok: true, approvalId });
      }
      case "decide_approval": {
        const approvalId = uuid(payload.approvalId);
        const decision = payload.decision;
        const note = typeof payload.note === "string" ? payload.note.slice(0, 1000) : "";
        if (!approvalId || (decision !== "approved" && decision !== "rejected")) {
          return response(origin, origins, 400, { error: "The approval decision is invalid." });
        }
        const { data, error } = await client.rpc("agent_office_decide_approval", {
          p_approval_id: approvalId, p_decision: decision, p_note: note,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 409, { ok: data === true });
      }
      case "suspend_agent": {
        const agentId = uuid(payload.agentId);
        const reason = typeof payload.reason === "string" ? payload.reason.slice(0, 300) : "";
        if (!agentId) return response(origin, origins, 400, { error: "A valid Agent ID is required." });
        const { data, error } = await client.rpc("agent_office_suspend_agent", {
          p_agent_id: agentId, p_reason: reason,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 409, { ok: data === true });
      }
      case "set_membership": {
        const userId = uuid(payload.userId);
        const departmentId = uuid(payload.departmentId);
        const permissionLevel = integerLevel(payload.permissionLevel);
        if (!userId || !departmentId || permissionLevel === null
          || (payload.isActive != null && typeof payload.isActive !== "boolean")) {
          return response(origin, origins, 400, { error: "The department membership fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_set_membership", {
          p_user_id: userId, p_department_id: departmentId,
          p_permission_level: permissionLevel, p_is_active: payload.isActive !== false,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 200, { ok: data === true });
      }
      case "update_agent_status": {
        const agentId = uuid(payload.agentId);
        const status = typeof payload.status === "string" ? payload.status : "";
        if (!agentId || !AGENT_STATUSES.has(status)) {
          return response(origin, origins, 400, { error: "The Agent status update is invalid." });
        }
        const { data, error } = await client.from("agent_office_agents").update({ status })
          .eq("id", agentId).select("id,status").maybeSingle();
        if (error) return databaseFailure(origin, origins, error);
        return data
          ? response(origin, origins, 200, { ok: true, agent: data })
          : response(origin, origins, 404, { error: "Agent not found." });
      }
      case "grant_tool": {
        const agentId = uuid(payload.agentId);
        const toolKey = textValue(payload.toolKey, 120);
        const resourceScope = textValue(payload.resourceScope, 240);
        const permissionLevel = integerLevel(payload.permissionLevel);
        const expiresAt = payload.expiresAt == null ? null : textValue(payload.expiresAt, 64);
        if (!agentId || !toolKey || !/^[a-z0-9][a-z0-9._:-]{1,119}$/.test(toolKey)
          || !resourceScope || permissionLevel === null
          || (payload.expiresAt != null && expiresAt === null)
          || (expiresAt !== null && (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now()))) {
          return response(origin, origins, 400, { error: "The tool grant fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_set_tool_grant", {
          p_agent_id: agentId,
          p_tool_key: toolKey,
          p_resource_scope: resourceScope,
          p_permission_level: permissionLevel,
          p_expires_at: expiresAt,
          p_revoke: false,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 409, { ok: data === true });
      }
      case "revoke_tool": {
        const grantId = uuid(payload.grantId);
        if (!grantId) return response(origin, origins, 400, { error: "A valid tool grant ID is required." });
        const { data, error } = await client.rpc("agent_office_revoke_tool_grant", {
          p_grant_id: grantId,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 404, { ok: data === true });
      }
      case "assign_skill": {
        const agentId = uuid(payload.agentId);
        const skillId = textValue(payload.skillId, 80);
        if (!agentId || !skillId || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(skillId)) {
          return response(origin, origins, 400, { error: "The Agent skill assignment is invalid." });
        }
        const { data, error } = await client.from("agent_office_agent_skills")
          .insert({ agent_id: agentId, skill_id: skillId }).select("agent_id,skill_id").single();
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 201, { ok: true, skill: data });
      }
      case "remove_skill": {
        const agentId = uuid(payload.agentId);
        const skillId = textValue(payload.skillId, 80);
        if (!agentId || !skillId) return response(origin, origins, 400, { error: "The Agent skill assignment is invalid." });
        const { data, error } = await client.from("agent_office_agent_skills")
          .delete().eq("agent_id", agentId).eq("skill_id", skillId).select("agent_id,skill_id");
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 200, { ok: true, removed: data?.length ?? 0 });
      }
      case "issue_runtime_credential": {
        const agentId = uuid(payload.agentId);
        const expiresAt = textValue(payload.expiresAt, 64);
        if (!agentId || !expiresAt || !Number.isFinite(Date.parse(expiresAt))) {
          return response(origin, origins, 400, { error: "A valid Agent and expiry timestamp are required." });
        }
        const { data, error } = await client.rpc("agent_office_issue_runtime_credential", {
          p_agent_id: agentId, p_expires_at: expiresAt,
        });
        if (error) return databaseFailure(origin, origins, error);
        const issued = Array.isArray(data) ? data[0] : null;
        if (!issued?.token || !issued?.credential_id) {
          return response(origin, origins, 500, { error: "The runtime credential could not be issued." });
        }
        return response(origin, origins, 201, { ok: true, credential: issued });
      }
      case "revoke_runtime_credential": {
        const credentialId = uuid(payload.credentialId);
        if (!credentialId) return response(origin, origins, 400, { error: "A valid runtime credential ID is required." });
        const { data, error } = await client.rpc("agent_office_revoke_runtime_credential", {
          p_credential_id: credentialId,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 404, { ok: data === true });
      }
      default:
        return response(origin, origins, 400, { error: "This Agent Office action is not supported." });
    }
  } catch (error) {
    console.error("Agent Office action failed.", error instanceof Error ? error.name : "unknown");
    return response(origin, origins, 500, { error: "The Agent Office action could not be completed." });
  }
});
