import { parseAllowedOrigins, validateQuoteEnquiry } from "./validation.ts";

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};
const allowedOrigins = parseAllowedOrigins(Deno.env.get("ALLOWED_ORIGINS") ?? "");
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const rateLimitSecret = Deno.env.get("RATE_LIMIT_HMAC_SECRET") ?? "";

function jsonResponse(status: number, body: Record<string, unknown>, origin?: string) {
  const headers = new Headers(jsonHeaders);
  if (origin && allowedOrigins.has(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", "apikey, authorization, content-type, x-client-info");
    headers.set("access-control-max-age", "600");
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function readBodyLimited(request: Request, limit: number): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new RangeError("request body too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function validSupabaseUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ||
      (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"));
  } catch {
    return false;
  }
}

async function supabasePost(path: string, body: unknown): Promise<Response> {
  return await fetch(new URL(path, supabaseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      prefer: "return=minimal",
    },
    body: JSON.stringify(body),
  });
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  if (!origin || !allowedOrigins.has(origin)) {
    return jsonResponse(403, { error: "origin_not_allowed" });
  }

  if (request.method === "OPTIONS") return jsonResponse(204, {}, origin);
  if (request.method !== "POST") return jsonResponse(405, { error: "method_not_allowed" }, origin);

  if (!validSupabaseUrl(supabaseUrl) || !serviceRoleKey || rateLimitSecret.length < 32 || allowedOrigins.size === 0) {
    return jsonResponse(503, { error: "service_unavailable" }, origin);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return jsonResponse(415, { error: "unsupported_media_type" }, origin);
  }
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > 8192)) {
    return jsonResponse(413, { error: "payload_too_large" }, origin);
  }

  let body: unknown;
  try {
    body = JSON.parse(await readBodyLimited(request, 8192));
  } catch (error) {
    if (error instanceof RangeError) return jsonResponse(413, { error: "payload_too_large" }, origin);
    return jsonResponse(400, { error: "invalid_json" }, origin);
  }

  const validation = validateQuoteEnquiry(body);
  if (!validation.ok) return jsonResponse(400, { error: validation.reason }, origin);

  // Bot submissions receive the same acknowledgement but are never persisted.
  if (validation.value.website) return jsonResponse(202, { accepted: true }, origin);

  // Use the Cloudflare edge client-IP header, not the left-most X-Forwarded-For
  // value, which can contain caller-supplied data. Fail closed if the gateway
  // header is missing or malformed; verify its behavior in a disposable project.
  const clientIp = request.headers.get("cf-connecting-ip")?.trim() ?? "";
  if (!clientIp || clientIp.length > 64 || clientIp.includes(",") || /\\s/.test(clientIp)) {
    return jsonResponse(400, { error: "client_context_missing" }, origin);
  }
  // Only a keyed HMAC digest is persisted; the raw address is never stored.

  try {
    const keyHash = await hmacHex(rateLimitSecret, clientIp);
    const rateLimitResponse = await supabasePost(
      "/rest/v1/rpc/consume_publishing_quote_request_rate_limit",
      { p_key_hash: keyHash },
    );
    if (!rateLimitResponse.ok) return jsonResponse(503, { error: "submission_temporarily_unavailable" }, origin);
    if (await rateLimitResponse.json() !== true) return jsonResponse(429, { error: "rate_limit_exceeded" }, origin);

    const insertResponse = await supabasePost("/rest/v1/publishing_quote_requests", {
      author_name: validation.value.authorName,
      author_email: validation.value.authorEmail,
      book_title: validation.value.bookTitle,
      publishing_format: validation.value.publishingFormat,
      project_brief: validation.value.projectBrief,
      privacy_consented_at: new Date().toISOString(),
    });
    if (!insertResponse.ok) return jsonResponse(503, { error: "submission_temporarily_unavailable" }, origin);
    return jsonResponse(202, { accepted: true }, origin);
  } catch {
    // Never expose provider errors, database details, personal data or secrets.
    return jsonResponse(503, { error: "submission_temporarily_unavailable" }, origin);
  }
});
