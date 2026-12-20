import { createClient } from "npm:@supabase/supabase-js@2";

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

function apiKeys(): string[] {
  return [
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
  ].filter((value, index, values) => value.length > 20 && values.indexOf(value) === index);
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
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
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

  const suppliedApiKey = request.headers.get("apikey") ?? "";
  const expectedApiKeys = apiKeys();
  if (!suppliedApiKey || expectedApiKeys.length === 0 || !expectedApiKeys.includes(suppliedApiKey)) {
    return response(origin, origins, 401, { error: "A valid ORVANIA API key is required." });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  const accessToken = tokenMatch?.[1]?.trim() ?? "";
  if (!accessToken) return response(origin, origins, 401, { error: "A valid signed-in session is required." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const publicKey = expectedApiKeys[0];
  if (!supabaseUrl || !publicKey) {
    console.error("Agent Office endpoint is missing public Supabase configuration.");
    return response(origin, origins, 503, { error: "Agent Office is not configured." });
  }

  const client = createClient(supabaseUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: "Bearer " + accessToken } },
  });

  const { data: authData, error: authError } = await client.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return response(origin, origins, 401, { error: "Your session is invalid or expired." });
  }

  const { data: ownerAccess, error: ownerAccessError } = await client.rpc("agent_office_is_owner");
  if (ownerAccessError) return databaseFailure(origin, origins, ownerAccessError);
  const isOwner = ownerAccess === true;

  if (request.method === "GET") {
    if (!isOwner) {
      const { data: managerInbox, error: managerInboxError } = await client.rpc("agent_office_manager_coordination_inbox");
      if (managerInboxError) return databaseFailure(origin, origins, managerInboxError);
      const inbox = managerInbox && typeof managerInbox === "object"
        ? managerInbox as Record<string, unknown>
        : {};
      return response(origin, origins, 200, {
        userId: authData.user.id,
        accessMode: "department_manager",
        departments: Array.isArray(inbox.departments) ? inbox.departments : [],
        workPackages: Array.isArray(inbox.workPackages) ? inbox.workPackages : [],
        handoffEvents: Array.isArray(inbox.handoffEvents) ? inbox.handoffEvents : [],
      });
    }
    const queries = await Promise.all([
      client.from("agent_office_departments").select("*").order("name"),
      client.from("agent_office_agents").select("*").order("display_name"),
      client.from("agent_office_agent_skills").select("*").limit(1000),
      client.from("agent_office_tool_grants").select("*").order("granted_at", { ascending: false }).limit(500),
      client.from("agent_office_tasks").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_executions").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_approval_requests").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_audit_events").select("*").order("created_at", { ascending: false }).limit(500),
      client.rpc("agent_office_list_runtime_credentials"),
      client.from("agent_office_runtime_events").select("*").order("received_at", { ascending: false }).limit(100),
      client.from("agent_office_runtime_health").select("*").order("display_name", { ascending: true }),
      client.from("agent_office_agent_drafts").select("*").order("created_at", { ascending: false }).limit(200),
      client.from("agent_office_incidents").select("*").order("last_seen_at", { ascending: false }).limit(200),
      client.from("agent_office_incident_events").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_performance_summary").select("*").order("display_name", { ascending: true }),
      client.from("agent_office_coordination_capabilities").select("*"),
      client.from("agent_office_coordination_plans").select("*").order("created_at", { ascending: false }).limit(100),
      client.from("agent_office_work_packages").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("agent_office_handoff_events").select("*").order("created_at", { ascending: false }).limit(500),
      client.rpc("agent_office_coordination_snapshot"),
    ]);
    const failed = queries.find((item) => item.error);
    if (failed?.error) return databaseFailure(origin, origins, failed.error);
    return response(origin, origins, 200, {
      userId: authData.user.id,
      departments: queries[0].data ?? [],
      agents: queries[1].data ?? [],
      skills: queries[2].data ?? [],
      toolGrants: queries[3].data ?? [],
      tasks: queries[4].data ?? [],
      executions: queries[5].data ?? [],
      approvals: queries[6].data ?? [],
      auditEvents: queries[7].data ?? [],
      runtimeCredentials: queries[8].data ?? [],
      runtimeEvents: queries[9].data ?? [],
      runtimeHealth: queries[10].data ?? [],
      drafts: queries[11].data ?? [],
      incidents: queries[12].data ?? [],
      incidentEvents: queries[13].data ?? [],
      performance: queries[14].data ?? [],
      coordinationCapabilities: queries[15].data ?? [],
      coordinationPlans: queries[16].data ?? [],
      workPackages: queries[17].data ?? [],
      handoffEvents: queries[18].data ?? [],
      coordinationSnapshot: queries[19].data ?? null,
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
  if (!isOwner && action !== "respond_work_package") {
    return response(origin, origins, 403, { error: "Department Manager accounts may only respond to their own department work packages." });
  }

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
        const agentId = uuid(payload.agentId);
        const departmentId = uuid(payload.departmentId);
        const requestedAction = textValue(payload.requestedAction, 120);
        const resourceType = textValue(payload.resourceType, 80);
        const summary = textValue(payload.summary, 1000);
        const resourceId = payload.resourceId == null ? null : textValue(payload.resourceId, 200);
        const taskId = payload.taskId == null ? null : uuid(payload.taskId);
        const digest = payload.payloadSha256 == null ? null : textValue(payload.payloadSha256, 64);
        if (!agentId || !departmentId || !requestedAction || !/^[a-z][a-z0-9._:-]{1,119}$/.test(requestedAction)
          || !resourceType || !summary || (payload.taskId != null && !taskId)
          || (payload.resourceId != null && !resourceId)
          || (payload.payloadSha256 != null && digest === null)
          || (digest !== null && !/^[a-f0-9]{64}$/.test(digest))) {
          return response(origin, origins, 400, { error: "The approval request fields are invalid." });
        }
        const { data, error } = await client.from("agent_office_approval_requests").insert({
          agent_id: agentId, department_id: departmentId, task_id: taskId, requested_action: requestedAction,
          resource_type: resourceType, resource_id: resourceId, request_summary: summary,
          payload_sha256: digest,
        }).select("id,status").single();
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 201, { ok: true, approval: data });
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
        const { data, error } = await client.from("agent_office_tool_grants").insert({
          agent_id: agentId, tool_key: toolKey, resource_scope: resourceScope,
          permission_level: permissionLevel, expires_at: expiresAt,
        }).select("id,agent_id,tool_key,resource_scope,permission_level,expires_at").single();
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 201, { ok: true, grant: data });
      }
      case "revoke_tool": {
        const grantId = uuid(payload.grantId);
        if (!grantId) return response(origin, origins, 400, { error: "A valid tool grant ID is required." });
        const { data, error } = await client.from("agent_office_tool_grants")
          .update({ revoked_at: new Date().toISOString() })
          .eq("id", grantId).is("revoked_at", null)
          .select("id,revoked_at").maybeSingle();
        if (error) return databaseFailure(origin, origins, error);
        return data
          ? response(origin, origins, 200, { ok: true, grant: data })
          : response(origin, origins, 404, { error: "Active tool grant not found." });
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
      case "assign_department_manager": {
        const departmentId = uuid(payload.departmentId);
        const agentId = payload.agentId == null || payload.agentId === "" ? null : uuid(payload.agentId);
        if (!departmentId || (payload.agentId != null && payload.agentId !== "" && !agentId)) {
          return response(origin, origins, 400, { error: "A valid Department and optional Agent profile are required." });
        }
        const { data, error } = await client.rpc("agent_office_assign_department_manager", {
          p_department_id: departmentId, p_agent_id: agentId,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 404, { ok: data === true });
      }
      case "set_agent_permission_level": {
        const agentId = uuid(payload.agentId);
        const permissionLevel = Number(payload.permissionLevel);
        if (!agentId || !Number.isInteger(permissionLevel) || permissionLevel < 0 || permissionLevel > 5) {
          return response(origin, origins, 400, { error: "Agent and permission level L0–L5 are required." });
        }
        const { data, error } = await client.rpc("agent_office_set_agent_permission_level", {
          p_agent_id: agentId, p_permission_level: permissionLevel,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 404, { ok: data === true });
      }
      case "scan_stale_runtimes": {
        const thresholdSeconds = payload.thresholdSeconds == null ? 120 : Number(payload.thresholdSeconds);
        if (!Number.isInteger(thresholdSeconds) || thresholdSeconds < 120 || thresholdSeconds > 3600) {
          return response(origin, origins, 400, { error: "Heartbeat threshold must be between 120 and 3600 seconds." });
        }
        const { data, error } = await client.rpc("agent_office_scan_stale_runtime_incidents", {
          p_threshold_seconds: thresholdSeconds,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, 200, { ok: true, created: Number(data) || 0 });
      }
      case "update_incident": {
        const incidentId = uuid(payload.incidentId);
        const status = textValue(payload.status, 16);
        const note = payload.note == null ? "" : textValue(payload.note, 500);
        if (!incidentId || !status || !["acknowledged","resolved"].includes(status) || note === null) {
          return response(origin, origins, 400, { error: "Incident triage fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_update_incident", {
          p_incident_id: incidentId, p_status: status, p_note: note,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 409, { ok: data === true });
      }
      case "create_coordination_plan": {
        const title = textValue(payload.title, 180);
        const objective = textValue(payload.objective, 2000);
        const priority = payload.priority == null ? "normal" : textValue(payload.priority, 16);
        if (!title || title.length < 3 || !objective || objective.length < 3
          || !priority || !["low", "normal", "high", "critical"].includes(priority)) {
          return response(origin, origins, 400, { error: "Coordination plan fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_create_coordination_plan", {
          p_title: title, p_objective: objective, p_priority: priority,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data ? 201 : 409, { ok: Boolean(data), planId: data ?? null });
      }
      case "create_work_package": {
        const planId = uuid(payload.planId);
        const departmentId = uuid(payload.departmentId);
        const title = textValue(payload.title, 180);
        const scopeSummary = textValue(payload.scopeSummary, 2000);
        const acceptanceCriteria = textValue(payload.acceptanceCriteria, 2000);
        if (!planId || !departmentId || !title || title.length < 3
          || !scopeSummary || scopeSummary.length < 3
          || !acceptanceCriteria || acceptanceCriteria.length < 3) {
          return response(origin, origins, 400, { error: "Department work package fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_create_work_package", {
          p_plan_id: planId, p_department_id: departmentId, p_title: title,
          p_scope_summary: scopeSummary, p_acceptance_criteria: acceptanceCriteria,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data ? 201 : 409, { ok: Boolean(data), workPackageId: data ?? null });
      }
      case "respond_work_package": {
        const workPackageId = uuid(payload.workPackageId);
        const decision = textValue(payload.response, 32);
        const note = typeof payload.note === "string" ? payload.note.slice(0, 1000) : "";
        if (!workPackageId || !decision || !["accepted", "declined", "needs_information"].includes(decision)) {
          return response(origin, origins, 400, { error: "Department work package response fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_respond_work_package", {
          p_work_package_id: workPackageId, p_response: decision, p_note: note,
        });
        if (error) return databaseFailure(origin, origins, error);
        return response(origin, origins, data === true ? 200 : 404, { ok: data === true });
      }
      case "review_draft": {
        const draftId = uuid(payload.draftId);
        const decision = textValue(payload.decision, 16);
        const reviewNote = payload.reviewNote == null || payload.reviewNote === "" ? "" : textValue(payload.reviewNote, 500);
        if (!draftId || !decision || !["approved","rejected"].includes(decision) || reviewNote === null) {
          return response(origin, origins, 400, { error: "Draft review fields are invalid." });
        }
        const { data, error } = await client.rpc("agent_office_review_draft", {
          p_draft_id: draftId, p_decision: decision, p_review_note: reviewNote,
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
