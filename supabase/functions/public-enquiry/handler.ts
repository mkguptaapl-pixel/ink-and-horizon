import { parseAllowedOrigins, trustedClientIp, validateEnquiry } from "./validation.ts";

export type PublicEnquiryConfig = {
  allowedOrigins: string;
  supabaseUrl: string;
  serviceKey: string;
  hmacSecret: string;
  clientIpTrustConfirmed: boolean;
};

type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

const jsonHeaders = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function makeResponse(status: number, body: Record<string, unknown>, origin: string | undefined, origins: Set<string>) {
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
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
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

export function createPublicEnquiryHandler(config: PublicEnquiryConfig, fetcher: Fetcher = fetch) {
  const origins = parseAllowedOrigins(config.allowedOrigins);

  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin") ?? "";
    if (!origin || !origins.has(origin)) return makeResponse(403, { error: "origin_not_allowed" }, undefined, origins);
    if (request.method === "OPTIONS") return makeResponse(204, {}, origin, origins);
    if (request.method !== "POST") return makeResponse(405, { error: "method_not_allowed" }, origin, origins);

    if (!config.supabaseUrl || !config.serviceKey || !config.hmacSecret || origins.size === 0 || !config.clientIpTrustConfirmed) {
      return makeResponse(503, { error: "service_unavailable" }, origin, origins);
    }
    const contentType = request.headers.get("content-type") ?? "";
    if (!/^application\\/json(?:\\s*;|$)/i.test(contentType)) return makeResponse(415, { error: "unsupported_media_type" }, origin, origins);
    const declaredLength = request.headers.get("content-length");
    if (declaredLength !== null && (!/^\\d+$/.test(declaredLength) || Number(declaredLength) > 8192)) {
      return makeResponse(413, { error: "payload_too_large" }, origin, origins);
    }

    let body: unknown;
    try {
      body = JSON.parse(await readBodyLimited(request, 8192));
    } catch (error) {
      if (error instanceof RangeError) return makeResponse(413, { error: "payload_too_large" }, origin, origins);
      return makeResponse(400, { error: "invalid_json" }, origin, origins);
    }

    const validation = validateEnquiry(body);
    if (!validation.ok) return makeResponse(400, { error: validation.reason }, origin, origins);
    const clientIp = trustedClientIp(request.headers);
    if (!clientIp) return makeResponse(503, { error: "client_context_unavailable" }, origin, origins);

    try {
      const keyHash = await hmacHex(config.hmacSecret, clientIp);
      const rateLimit = await fetcher(new URL("/rest/v1/rpc/consume_public_enquiry_rate_limit", config.supabaseUrl), {
        method: "POST",
        headers: { "content-type": "application/json", apikey: config.serviceKey, authorization: `Bearer ${config.serviceKey}` },
        body: JSON.stringify({ p_key_hash: keyHash }),
      });
      if (!rateLimit.ok) throw new Error(`Rate-limit check failed: ${rateLimit.status}`);
      if (await rateLimit.json() !== true) return makeResponse(429, { error: "rate_limit_exceeded" }, origin, origins);

      // Honeypot requests consume the same per-IP quota but are never persisted.
      if (validation.value.website) return makeResponse(202, { accepted: true }, origin, origins);

      const insert = await fetcher(new URL("/rest/v1/public_enquiries", config.supabaseUrl), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: config.serviceKey,
          authorization: `Bearer ${config.serviceKey}`,
          prefer: "return=minimal",
        },
        body: JSON.stringify({
          author_name: validation.value.authorName,
          author_email: validation.value.authorEmail,
          book_title: validation.value.bookTitle,
          publishing_type: validation.value.publishingType,
          message: validation.value.bookNote,
          privacy_consented_at: new Date().toISOString(),
        }),
      });
      if (!insert.ok) throw new Error(`Supabase request failed: ${insert.status}`);
      return makeResponse(202, { accepted: true }, origin, origins);
    } catch {
      return makeResponse(503, { error: "submission_temporarily_unavailable" }, origin, origins);
    }
  };
}
