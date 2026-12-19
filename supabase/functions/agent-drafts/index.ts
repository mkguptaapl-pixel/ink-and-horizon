import { createClient } from "npm:@supabase/supabase-js@2";
import { verifyRuntimeRequest } from "../_shared/runtime-auth.ts";

const MAX_BODY_BYTES = 210_000;
const TOKEN_PATTERN = /^orv_rt_[a-f0-9]{64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DRAFT_TYPES = new Set(["article", "marketing_copy", "cover_brief", "qa_report", "other"]);

type Payload = {
  action?: unknown;
  taskId?: unknown;
  draftId?: unknown;
  title?: unknown;
  draftType?: unknown;
  body?: unknown;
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
    return json(403, { error: "Browser-origin requests are not supported by the Agent Draft endpoint." });
  }
  if ((request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== "application/json") {
    return json(415, { error: "JSON requests are required." });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json(413, { error: "The draft request is too large." });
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
      error: tooLarge ? "The draft request is too large." : "The draft request body is invalid.",
    });
  }

  const action = typeof payload.action === "string" ? payload.action : "";
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const body = typeof payload.body === "string" ? payload.body : "";
  if (title.length < 1 || title.length > 120 || body.length > 50_000) {
    return json(400, { error: "Draft title or body exceeds the allowed limits." });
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
    console.error("Agent Draft endpoint is missing server-side configuration.");
    return json(503, { error: "Agent Draft Service is not configured." });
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
      console.warn("Agent Draft nonce validation failed.", code || "unknown");
      return json(500, { error: "The draft request could not be authenticated." });
    }
    if (nonceAccepted !== true) return json(409, { error: "This signed runtime request has already been used." });

    if (action === "create") {
      const taskId = typeof payload.taskId === "string" ? payload.taskId : "";
      const draftType = typeof payload.draftType === "string" ? payload.draftType : "";
      if (!UUID_PATTERN.test(taskId) || !DRAFT_TYPES.has(draftType)) {
        return json(400, { error: "Task ID or draft type is invalid." });
      }
      const { data, error } = await client.rpc("agent_office_create_draft", {
        p_token_hash: proof.tokenHash, p_task_id: taskId, p_title: title,
        p_draft_type: draftType, p_body: body,
      });
      if (error) {
        if (error.code === "42501") return json(403, { error: "The Agent is not authorized to create this draft." });
        if (error.code === "22023") return json(400, { error: "Draft fields are invalid or exceed limits." });
        console.warn("Agent Draft creation failed.", error.code ?? "unknown");
        return json(500, { error: "The Agent draft could not be created." });
      }
      return json(201, { ok: true, draftId: data, status: "draft" });
    }
    if (action === "update") {
      const draftId = typeof payload.draftId === "string" ? payload.draftId : "";
      if (!UUID_PATTERN.test(draftId)) return json(400, { error: "Draft ID is invalid." });
      const { data, error } = await client.rpc("agent_office_update_draft", {
        p_token_hash: proof.tokenHash, p_draft_id: draftId, p_title: title, p_body: body,
      });
      if (error) {
        if (error.code === "42501") return json(403, { error: "The Agent is not authorized to update this draft." });
        if (error.code === "22023") return json(400, { error: "Draft fields are invalid or exceed limits." });
        console.warn("Agent Draft update failed.", error.code ?? "unknown");
        return json(500, { error: "The Agent draft could not be updated." });
      }
      return json(200, { ok: true, draftId: data, status: "draft" });
    }
    return json(400, { error: "Draft action must be create or update." });
  } catch (error) {
    console.error("Agent Draft request failed.", error instanceof Error ? error.name : "unknown");
    return json(500, { error: "The Agent Draft request could not be completed." });
  }
});
