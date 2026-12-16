import { parseAllowedOrigins, validateEnquiry } from "./validation.ts";

const jsonHeaders = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const origins = parseAllowedOrigins(Deno.env.get("ALLOWED_ORIGINS") ?? "");
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const hmacSecret = Deno.env.get("RATE_LIMIT_HMAC_SECRET") ?? "";

function response(status: number, body: Record<string, unknown>, origin?: string) {
  const headers = new Headers(jsonHeaders);
  if (origin && origins.has(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", "authorization, apikey, content-type, x-client-info");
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

async function supabasePost(path: string, body: unknown) {
  const result = await fetch(new URL(path, supabaseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      prefer: "return=minimal",
    },
    body: JSON.stringify(body),
  });
  if (!result.ok) throw new Error(`Supabase request failed: ${result.status}`);
  return result;
}

async function readBodyLimited(request: Request, limit: number): Promise<string> {\n  const reader = request.body?.getReader();\n  if (!reader) return "";\n  const chunks: Uint8Array[] = [];\n  let total = 0;\n  while (true) {\n    const { done, value } = await reader.read();\n    if (done) break;\n    total += value.byteLength;\n    if (total > limit) {\n      await reader.cancel();\n      throw new RangeError("request body too large");\n    }\n    chunks.push(value);\n  }\n  const bytes = new Uint8Array(total);\n  let offset = 0;\n  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }\n  return new TextDecoder().decode(bytes);\n}\n\nDeno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  if (!origin || !origins.has(origin)) return response(403, { error: "origin_not_allowed" });

  if (request.method === "OPTIONS") return response(204, {}, origin);
  if (request.method !== "POST") return response(405, { error: "method_not_allowed" }, origin);

  if (!supabaseUrl || !serviceKey || !hmacSecret || origins.size === 0) {
    return response(503, { error: "service_unavailable" }, origin);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return response(415, { error: "unsupported_media_type" }, origin);
  }
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 8192) return response(413, { error: "payload_too_large" }, origin);

  let body: unknown;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 8192) {
      return response(413, { error: "payload_too_large" }, origin);
    }
    body = JSON.parse(raw);
  } catch {
    return response(400, { error: "invalid_json" }, origin);
  }

  const validation = validateEnquiry(body);
  if (!validation.ok) return response(400, { error: validation.reason }, origin);

  // Honeypot submissions receive the same success response but are never stored.
  if (validation.value.website) return response(202, { accepted: true }, origin);

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "";
  const clientIp = forwardedFor.split(",")[0].trim();
  if (!clientIp) return response(400, { error: "client_context_missing" }, origin);

  try {
    const keyHash = await hmacHex(hmacSecret, clientIp);
    const rateLimit = await fetch(new URL("/rest/v1/rpc/consume_public_enquiry_rate_limit", supabaseUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({ p_key_hash: keyHash }),
    });
    if (!rateLimit.ok) throw new Error(`Rate-limit check failed: ${rateLimit.status}`);
    if (await rateLimit.json() !== true) return response(429, { error: "rate_limit_exceeded" }, origin);

    await supabasePost("/rest/v1/public_enquiries", {
      author_name: validation.value.authorName,
      author_email: validation.value.authorEmail,
      book_title: validation.value.bookTitle,
      publishing_type: validation.value.publishingType,
      message: validation.value.bookNote,
      privacy_consented_at: new Date().toISOString(),
    });
    return response(202, { accepted: true }, origin);
  } catch {
    // Do not expose provider errors, database details, or secrets to the visitor.
    return response(503, { error: "submission_temporarily_unavailable" }, origin);
  }
});
