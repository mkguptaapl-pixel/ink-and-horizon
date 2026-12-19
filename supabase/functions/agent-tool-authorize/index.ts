import { createClient } from "npm:@supabase/supabase-js@2";
import { verifyRuntimeRequest } from "../_shared/runtime-auth.ts";

const MAX_BODY_BYTES = 4_096;
const TOKEN_PATTERN = /^orv_rt_[a-f0-9]{64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Payload = {
  toolKey?: unknown;
  resourceType?: unknown;
  resourceId?: unknown;
  requestedAction?: unknown;
  payloadSha256?: unknown;
  taskId?: unknown;
  approvalRequestId?: unknown;
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Pragma": "no-cache",
    },
  });
}

async function readPayload(request: Request): Promise<{ payload: Payload; bytes: Uint8Array }> {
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
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("invalid-body");
  }
  return { payload: parsed as Payload, bytes };
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json(405, { error: "Only POST is supported." });
  if (request.headers.has("origin")) {
    return json(403, { error: "Browser-origin requests are not supported by this endpoint." });
  }
  if ((request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== "application/json") {
    return json(415, { error: "JSON requests are required." });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json(413, { error: "The authorization request is too large." });
  }

  const match = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(orv_rt_[a-f0-9]{64})$/);
  const token = match?.[1] ?? "";
  if (!TOKEN_PATTERN.test(token)) return json(401, { error: "A valid Agent Runtime credential is required." });

  let payload: Payload;
  let bodyBytes: Uint8Array;
  try {
    const parsed = await readPayload(request);
    payload = parsed.payload;
    bodyBytes = parsed.bytes;
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "body-too-large";
    return json(tooLarge ? 413 : 400, {
      error: tooLarge ? "The authorization request is too large." : "The authorization request body is invalid.",
    });
  }

  const toolKey = typeof payload.toolKey === "string" ? payload.toolKey : "";
  const resourceType = typeof payload.resourceType === "string" ? payload.resourceType : "";
  const resourceId = typeof payload.resourceId === "string" ? payload.resourceId.trim() : "";
  const requestedAction = typeof payload.requestedAction === "string" ? payload.requestedAction : "";
  const payloadSha256 = typeof payload.payloadSha256 === "string" ? payload.payloadSha256 : "";
  const taskId = typeof payload.taskId === "string" ? payload.taskId : "";
  const approvalRequestId = typeof payload.approvalRequestId === "string" ? payload.approvalRequestId : "";
  if (!/^[a-z0-9][a-z0-9._:-]{1,119}$/.test(toolKey)
    || !/^[a-z][a-z0-9_-]{1,79}$/.test(resourceType)
    || resourceId.length < 1 || resourceId.length > 200
    || !/^[a-z][a-z0-9._:-]{1,119}$/.test(requestedAction)
    || !/^[a-f0-9]{64}$/.test(payloadSha256)
    || !UUID_PATTERN.test(taskId) || !UUID_PATTERN.test(approvalRequestId)) {
    return json(400, { error: "The exact tool authorization fields are invalid." });
  }

  let proof: Awaited<ReturnType<typeof verifyRuntimeRequest>>;
  try {
    proof = await verifyRuntimeRequest(request, token, bodyBytes);
  } catch {
    return json(401, { error: "A valid, fresh signed runtime request is required." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Agent Tool Authorization endpoint is missing server-side configuration.");
    return json(503, { error: "Agent Tool Authorization is not configured." });
  }

  try {
    const client = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: nonceAccepted, error: nonceError } = await client.rpc("agent_office_consume_runtime_nonce", {
      p_token_hash: proof.tokenHash,
      p_nonce: proof.nonce,
      p_timestamp: proof.timestamp,
    });
    if (nonceError) {
      const code = nonceError.code ?? "";
      if (code === "42501" || code === "22023") return json(401, { error: "The signed runtime credential or nonce is invalid." });
      console.warn("Agent Tool Authorization nonce validation failed.", code || "unknown");
      return json(500, { error: "The authorization request could not be authenticated." });
    }
    if (nonceAccepted !== true) return json(409, { error: "This signed runtime request has already been used." });

    const { data, error } = await client.rpc("agent_office_authorize_tool_call", {
      p_token_hash: proof.tokenHash,
      p_tool_key: toolKey,
      p_resource_type: resourceType,
      p_resource_id: resourceId,
      p_requested_action: requestedAction,
      p_payload_sha256: payloadSha256,
      p_task_id: taskId,
      p_approval_request_id: approvalRequestId,
    });
    if (error) {
      const code = error.code ?? "";
      if (code === "42501") return json(403, { error: "The runtime credential is not authorized." });
      if (code === "22023") return json(400, { error: "The authorization request is invalid." });
      console.warn("Agent Tool Authorization preflight failed.", code || "unknown");
      return json(500, { error: "The authorization decision could not be completed." });
    }
    return json(200, data && typeof data === "object" ? data as Record<string, unknown> : { allowed: false, reason: "invalid_response" });
  } catch (error) {
    console.error("Agent Tool Authorization request failed.", error instanceof Error ? error.name : "unknown");
    return json(500, { error: "The authorization decision could not be completed." });
  }
});
