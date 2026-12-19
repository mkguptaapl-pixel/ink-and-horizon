import { authorizeEnquiry, isClientIpTrustEnabled, parseAllowedOrigins, trustedClientIp, validateEnquiry } from "./validation.ts";

const jsonHeaders = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const origins = parseAllowedOrigins(Deno.env.get("ALLOWED_ORIGINS") ?? "");
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const hmacSecret = Deno.env.get("RATE_LIMIT_HMAC_SECRET") ?? "";
const clientIpTrustConfirmed = isClientIpTrustEnabled(Deno.env.get("CLIENT_IP_HEADER_TRUST_CONFIRMED") ?? null);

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

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  if (!origin || !origins.has(origin)) return response(403, { error: "origin_not_allowed" });

  if (request.method === "OPTIONS") return response(204, {}, origin);
  if (request.method !== "POST") return response(405, { error: "method_not_allowed" }, origin);

  if (!supabaseUrl || !serviceKey || !hmacSecret || origins.size === 0 || !clientIpTrustConfirmed) {
    return response(503, { error: "service_unavailable" }, origin);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return response(415, { error: "unsupported_media_type" }, origin);
  }
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > 8192)) {
    return response(413, { error: "payload_too_large" }, origin);
  }

  let body: unknown;
  try {
    const raw = await readBodyLimited(request, 8192);
    body = JSON.parse(raw);
  } catch (error) {
    if (error instanceof RangeError) return response(413, { error: "payload_too_large" }, origin);
    return response(400, { error: "invalid_json" }, origin);
  }

  const validation = validateEnquiry(body);
  if (!validation.ok) return response(400, { error: validation.reason }, origin);

  // Never trust the caller-controlled first element of X-Forwarded-For.
  // Missing or malformed gateway client context must not disable rate limiting.
  const clientIp = trustedClientIp(request.headers);
  if (!clientIp) return response(503, { error: "client_context_unavailable" }, origin);

  try {
    const authorization = await authorizeEnquiry(validation.value, async () => {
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
      return await rateLimit.json() === true;
    });

    if (!authorization.allowed) return response(429, { error: "rate_limit_exceeded" }, origin);
    // Honeypot submissions consume quota but receive the same generic success response.
    if (!authorization.shouldPersist) return response(202, { accepted: true }, origin);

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
