import { createClient } from "npm:@supabase/supabase-js@2";
import {
  canonicalizeApprovalValue,
  parseStrictApprovalJson,
} from "../agent-office/approval-envelope.ts";
import {
  buildActionApprovalEnvelope,
  parseActionApprovalRequest,
  resolveAdminKey,
  resolvePublishableKey,
  validateActionPayloadSchema,
  type ActionCatalogEntry,
} from "./approval-request.ts";

const MAX_BODY_BYTES = 16_384;

type DbError = { code?: string } | null;

function allowedOrigins(): string[] {
  return (Deno.env.get("ORVANIA_ALLOWED_ORIGINS") ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
}

function reply(
  request: Request,
  origins: string[],
  status: number,
  body: Record<string, unknown>,
): Response {
  const origin = request.headers.get("origin") ?? "";
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origin && origins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function databaseFailure(request: Request, origins: string[], error: DbError): Response {
  const code = error?.code ?? "unknown";
  if (code === "42501" || code === "PGRST301" || code === "PGRST302") {
    return reply(request, origins, 403, { error: "You are not authorized to request this action." });
  }
  if (code === "23505" || code === "55000") {
    return reply(request, origins, 409, { error: "The action approval request conflicts with current workflow state." });
  }
  if (code === "23503" || code === "23514" || code === "22023") {
    return reply(request, origins, 400, { error: "The action approval request violates a data or workflow rule." });
  }
  console.warn("Trusted action approval request failed.", code);
  return reply(request, origins, 500, { error: "The action approval request could not be completed." });
}

async function readBoundedBody(request: Request): Promise<Uint8Array> {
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
  return bytes;
}

function env(name: string): string | undefined {
  return Deno.env.get(name) ?? undefined;
}

Deno.serve(async (request: Request) => {
  const origins = allowedOrigins();
  const origin = request.headers.get("origin") ?? "";

  if (request.method === "OPTIONS") {
    if (!origin || !origins.includes(origin)) {
      return new Response("Origin not allowed", { status: 403, headers: { "Vary": "Origin" } });
    }
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin",
      },
    });
  }

  if (!origin || !origins.includes(origin)) {
    return reply(request, origins, 403, { error: "This website origin is not allowed." });
  }
  if (request.method !== "POST") {
    return reply(request, origins, 405, { error: "Method not allowed." });
  }

  // The feature gate is intentionally checked before body parsing, key resolution,
  // client creation or any database call. An unset flag is disabled.
  if (Deno.env.get("ORVANIA_ACTION_APPROVAL_REQUESTS_ENABLED") !== "true") {
    return reply(request, origins, 503, {
      error: "Action approval requests are disabled until the trusted request path is approved.",
      code: "approval_requests_disabled",
    });
  }

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return reply(request, origins, 415, { error: "JSON requests are required." });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return reply(request, origins, 413, { error: "The action approval request is too large." });
  }

  let requestBytes: Uint8Array;
  let input;
  try {
    requestBytes = await readBoundedBody(request);
    // Strict scanner runs against the original UTF-8 bytes before JSON parsing.
    parseStrictApprovalJson(requestBytes);
    input = parseActionApprovalRequest(requestBytes);
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "body-too-large";
    return reply(request, origins, tooLarge ? 413 : 400, {
      error: tooLarge ? "The action approval request is too large." : "The action approval request is invalid.",
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const publishableKey = resolvePublishableKey(env);
  const suppliedApiKey = request.headers.get("apikey") ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  const accessToken = tokenMatch?.[1]?.trim() ?? "";

  if (!supabaseUrl || !publishableKey || suppliedApiKey !== publishableKey || !accessToken) {
    return reply(request, origins, 401, { error: "A valid signed-in Supabase session is required." });
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: "Bearer " + accessToken } },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(accessToken);
  if (authError || !authData.user?.id) {
    return reply(request, origins, 401, { error: "Your session is invalid or expired." });
  }

  const adminKey = resolveAdminKey(env);
  if (!adminKey) {
    return reply(request, origins, 503, {
      error: "The server-side approval service is not configured.",
      code: "approval_request_service_unavailable",
    });
  }

  // This client exists only inside the Edge Function. Never serialize its key,
  // expose it to browser code, or use it for unrelated directory reads.
  const adminClient = createClient(supabaseUrl, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: agent, error: agentError } = await userClient
    .from("agent_office_agents")
    .select("department_id")
    .eq("id", input.agentId)
    .maybeSingle();
  if (agentError) return databaseFailure(request, origins, agentError);
  if (!agent?.department_id) {
    return reply(request, origins, 403, { error: "The requested Agent is not available to this user." });
  }

  const { data: catalog, error: catalogError } = await adminClient
    .from("agent_office_action_catalog")
    .select("action_key,tool_key,resource_type,allow_null_resource_id,required_permission_level,schema_version,catalog_version,payload_schema,enabled")
    .eq("action_key", input.actionKey)
    .eq("enabled", true)
    .maybeSingle();
  if (catalogError) return databaseFailure(request, origins, catalogError);
  if (!catalog || catalog.enabled !== true) {
    return reply(request, origins, 403, { error: "This action is not enabled in the server-owned action catalog." });
  }
  if (input.resourceId === null && catalog.allow_null_resource_id !== true) {
    return reply(request, origins, 400, { error: "This action requires an explicit resource ID." });
  }

  let canonical;
  try {
    validateActionPayloadSchema(input.payload, catalog.payload_schema);
    const catalogEntry: ActionCatalogEntry = {
      action_key: catalog.action_key,
      tool_key: catalog.tool_key,
      resource_type: catalog.resource_type,
      required_permission_level: catalog.required_permission_level,
      schema_version: catalog.schema_version,
      catalog_version: catalog.catalog_version,
    };
    canonical = await buildActionApprovalEnvelope(input, agent.department_id, catalogEntry);
  } catch {
    return reply(request, origins, 400, { error: "The action payload or server catalog schema is invalid." });
  }

  const { data: approvalRequestId, error: requestError } = await adminClient.rpc(
    "agent_office_request_action_approval",
    {
      p_requested_by: authData.user.id,
      p_agent_id: input.agentId,
      p_task_id: input.taskId,
      p_action_key: input.actionKey,
      p_resource_id: input.resourceId,
      p_grant_scope: input.grantScope,
      p_request_summary: input.requestSummary,
      p_payload_sha256: canonical.payloadSha256,
      p_envelope_sha256: canonical.envelopeSha256,
      p_canonical_payload: canonical.canonicalPayload,
      p_canonical_envelope: canonical.canonicalEnvelope,
    },
  );
  if (requestError) return databaseFailure(request, origins, requestError);
  if (typeof approvalRequestId !== "string") {
    return reply(request, origins, 500, { error: "The action approval request returned an invalid result." });
  }

  // Only the opaque request ID is returned; canonical payloads and server keys
  // remain inside the trusted boundary and Owner-only database review surface.
  return reply(request, origins, 201, {
    ok: true,
    approvalRequestId,
    payloadSha256: canonical.payloadSha256,
    envelopeSha256: canonical.envelopeSha256,
  });
});
