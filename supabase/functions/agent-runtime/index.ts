import { createClient } from "npm:@supabase/supabase-js@2";
import { verifyRuntimeRequest } from "../_shared/runtime-auth.ts";

const MAX_BODY_BYTES = 4_096;
const TOKEN_PATTERN = /^orv_rt_[a-f0-9]{64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVENT_TYPES = new Set(["heartbeat", "task_started", "task_succeeded", "task_failed"]);

type RuntimePayload = {
  action?: unknown;
  eventId?: unknown;
  eventType?: unknown;
  taskId?: unknown;
  summary?: unknown;
  errorCode?: unknown;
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

async function readPayload(request: Request): Promise<{ payload: RuntimePayload; bytes: Uint8Array }> {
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
  const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("invalid-body");
  }
  return { payload: value as RuntimePayload, bytes };
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return json(405, { error: "Only POST is supported." });
  }
  // Runtime traffic is machine-to-machine; browser-origin requests and CORS are not supported.
  if (request.headers.has("origin")) {
    return json(403, { error: "Browser-origin requests are not supported by the Agent Runtime endpoint." });
  }
  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return json(415, { error: "JSON requests are required." });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json(413, { error: "The runtime event is too large." });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(orv_rt_[a-f0-9]{64})$/);
  const token = match?.[1] ?? "";
  if (!TOKEN_PATTERN.test(token)) {
    return json(401, { error: "A valid Agent Runtime credential is required." });
  }

  let payload: RuntimePayload;
  let bodyBytes: Uint8Array;
  try {
    const parsed = await readPayload(request);
    payload = parsed.payload;
    bodyBytes = parsed.bytes;
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "body-too-large";
    return json(tooLarge ? 413 : 400, {
      error: tooLarge ? "The runtime event is too large." : "The runtime event body is invalid.",
    });
  }

  const action = typeof payload.action === "string" ? payload.action : "";
  const eventId = typeof payload.eventId === "string" ? payload.eventId : "";
  const eventType = typeof payload.eventType === "string" ? payload.eventType : "";
  const taskId = payload.taskId == null ? null : typeof payload.taskId === "string" ? payload.taskId : "";
  const summary = typeof payload.summary === "string" ? payload.summary.trim() : "";
  const errorCode = typeof payload.errorCode === "string" ? payload.errorCode.trim() : "";
  const taskControlAction = action === "claim_task" || action === "renew_task_lease";
  const invalidTaskControl = action === "claim_task"
    ? taskId !== null || eventId !== "" || eventType !== "" || summary !== "" || errorCode !== ""
    : action === "renew_task_lease"
    ? taskId === null || !UUID_PATTERN.test(taskId) || eventId !== "" || eventType !== "" || summary !== "" || errorCode !== ""
    : false;
  if (action !== "" && !taskControlAction
    || (taskControlAction && invalidTaskControl)
    || (!taskControlAction && (!UUID_PATTERN.test(eventId) || !EVENT_TYPES.has(eventType)
      || (taskId !== null && !UUID_PATTERN.test(taskId))
      || (eventType === "heartbeat" && taskId !== null)
      || (eventType !== "heartbeat" && taskId === null)))
    || summary.length > 500
    || errorCode.length > 80
    || (errorCode !== "" && !/^[A-Z0-9_.-]{1,80}$/.test(errorCode))
    || (errorCode !== "" && eventType !== "task_failed")) {
    return json(400, { error: "The runtime event or task-control fields are invalid." });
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
    console.error("Agent Runtime endpoint is missing server-side configuration.");
    return json(503, { error: "Agent Runtime is not configured." });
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
      console.warn("Agent Runtime nonce validation failed.", code || "unknown");
      return json(500, { error: "The runtime request could not be authenticated." });
    }
    if (nonceAccepted !== true) return json(409, { error: "This signed runtime request has already been used." });

    if (action === "claim_task") {
      const { data, error } = await client.rpc("agent_office_claim_runtime_task", {
        p_token_hash: proof.tokenHash,
      });
      if (error) {
        const code = error.code ?? "";
        if (code === "42501") return json(403, { error: "The runtime Agent is not authorized to claim tasks." });
        if (code === "22023") return json(400, { error: "The runtime task claim request is invalid." });
        console.warn("Agent Runtime task claim failed.", code || "unknown");
        return json(500, { error: "A runtime task could not be claimed." });
      }
      return json(200, { accepted: true, task: data ?? null });
    }

    if (action === "renew_task_lease") {
      const { data, error } = await client.rpc("agent_office_renew_runtime_task_lease", {
        p_token_hash: proof.tokenHash,
        p_task_id: taskId,
      });
      if (error) {
        const code = error.code ?? "";
        if (code === "42501") return json(403, { error: "The runtime Agent is not authorized to renew this task lease." });
        if (code === "22023") return json(400, { error: "The runtime task lease request is invalid." });
        console.warn("Agent Runtime task lease renewal failed.", code || "unknown");
        return json(500, { error: "The runtime task lease could not be renewed." });
      }
      return json(data === true ? 200 : 409, { accepted: data === true });
    }

    const { data, error } = await client.rpc("agent_office_ingest_runtime_event", {
      p_token_hash: proof.tokenHash,
      p_event_id: eventId,
      p_event_type: eventType,
      p_task_id: taskId,
      p_summary: summary,
      p_error_code: errorCode,
    });
    if (error) {
      const code = error.code ?? "";
      if (code === "42501") return json(403, { error: "The Agent Runtime credential or task is not authorized." });
      if (code === "22023") return json(400, { error: "The runtime event violates a workflow rule." });
      if (code === "P0001") return json(429, { error: "The Agent Runtime event rate limit was exceeded. Retry later." });
      console.warn("Agent Runtime ingestion failed.", code || "unknown");
      return json(500, { error: "The runtime event could not be recorded." });
    }
    return json(200, data && typeof data === "object" ? data as Record<string, unknown> : { accepted: true });
  } catch (error) {
    console.error("Agent Runtime request failed.", error instanceof Error ? error.name : "unknown");
    return json(500, { error: "The runtime event could not be recorded." });
  }
});
