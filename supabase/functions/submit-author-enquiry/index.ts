import { createClient } from "npm:@supabase/supabase-js@2";

const ENQUIRY_TYPES = new Set([
  "traditional_publishing",
  "self_publishing",
  "editing_design",
  "ebook_audiobook_video",
  "not_sure",
]);
const PRIVACY_NOTICE_VERSION = "2026-12-18-v1";
const MAX_BODY_BYTES = 12_000;

type EnquiryPayload = {
  name?: unknown;
  email?: unknown;
  bookTitle?: unknown;
  type?: unknown;
  summary?: unknown;
  privacyConsent?: unknown;
  privacyNoticeVersion?: unknown;
  website?: unknown;
};

function jsonResponse(
  origin: string,
  allowedOrigins: string[],
  status: number,
  payload: Record<string, unknown>,
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (allowedOrigins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\u0000/g, "").trim();
  return cleaned.length <= maxLength ? cleaned : null;
}

async function readJsonBody(request: Request): Promise<EnquiryPayload> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty-body");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("body-too-large");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(body)) as EnquiryPayload;
}

function getExpectedPublishableKeys(): string[] {
  const keysJson = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (keysJson) {
    try {
      const parsed = JSON.parse(keysJson);
      return Object.values(parsed).filter((value): value is string => typeof value === "string");
    } catch {
      // Fall through to the legacy anon key.
    }
  }
  const legacyKey = Deno.env.get("SUPABASE_ANON_KEY");
  return legacyKey ? [legacyKey] : [];
}

function getServerSecretKey(): string {
  const secretKeysJson = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeysJson) {
    try {
      const secretKeys = JSON.parse(secretKeysJson);
      if (typeof secretKeys.default === "string" && secretKeys.default.length > 20) {
        return secretKeys.default;
      }
    } catch {
      // Fall through to the legacy environment variable for older projects.
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigins = (Deno.env.get("ORVANIA_ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (request.method === "OPTIONS") {
    if (!origin || !allowedOrigins.includes(origin)) {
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

  if (request.method !== "POST") {
    return jsonResponse(origin, allowedOrigins, 405, { error: "Method not allowed." });
  }
  if (!origin || !allowedOrigins.includes(origin)) {
    return jsonResponse(origin, allowedOrigins, 403, { error: "This website origin is not allowed." });
  }
  const suppliedApiKey = request.headers.get("apikey") ?? "";
  const expectedApiKeys = getExpectedPublishableKeys();
  if (!suppliedApiKey || expectedApiKeys.length === 0 || !expectedApiKeys.includes(suppliedApiKey)) {
    return jsonResponse(origin, allowedOrigins, 401, { error: "A valid ORVANIA website API key is required." });
  }
  const requestContentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (requestContentType !== "application/json") {
    return jsonResponse(origin, allowedOrigins, 415, { error: "JSON requests are required." });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse(origin, allowedOrigins, 413, { error: "The enquiry is too large." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const secretKey = getServerSecretKey();
  const rateLimitSalt = Deno.env.get("ORVANIA_RATE_LIMIT_SALT") ?? "";
  if (!supabaseUrl || !secretKey || rateLimitSalt.length < 32) {
    console.error("Author enquiry endpoint is missing required server configuration.");
    return jsonResponse(origin, allowedOrigins, 503, { error: "Online enquiries are temporarily unavailable." });
  }

  let payload: EnquiryPayload;
  try {
    payload = await readJsonBody(request);
  } catch (error) {
    if (error instanceof Error && error.message === "body-too-large") {
      return jsonResponse(origin, allowedOrigins, 413, { error: "The enquiry is too large." });
    }
    return jsonResponse(origin, allowedOrigins, 400, { error: "The enquiry could not be read." });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "The enquiry format is invalid." });
  }

  // Quietly accept honeypot submissions without storing them.
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return jsonResponse(origin, allowedOrigins, 202, { ok: true });
  }

  const nameValue = cleanText(payload.name, 100);
  const emailValue = cleanText(payload.email, 254);
  const bookTitleValue = cleanText(payload.bookTitle, 160);
  const summaryValue = payload.summary === undefined ? "" : cleanText(payload.summary, 3000);
  const name = nameValue ?? "";
  const email = (emailValue ?? "").toLowerCase();
  const bookTitle = bookTitleValue ?? "";
  const summary = summaryValue ?? "";
  const enquiryType = typeof payload.type === "string" ? payload.type : "";

  if (nameValue === null || bookTitleValue === null || emailValue === null || summaryValue === null) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "One or more enquiry fields exceed the allowed length or are invalid." });
  }
  if (name.length < 1 || bookTitle.length < 1) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "Please provide your name and book title." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "Please provide a valid email address." });
  }
  if (!ENQUIRY_TYPES.has(enquiryType)) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "Please select a valid publishing interest." });
  }
  if (payload.privacyConsent !== true || payload.privacyNoticeVersion !== PRIVACY_NOTICE_VERSION) {
    return jsonResponse(origin, allowedOrigins, 400, { error: "Please review and accept the current privacy notice." });
  }

  const forwardedIp = request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "";
  if (!forwardedIp || forwardedIp.length > 128) {
    return jsonResponse(origin, allowedOrigins, 503, { error: "Online enquiries are temporarily unavailable." });
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  try {
    const ipHash = await sha256Hex(rateLimitSalt + ":ip:" + forwardedIp);
    const emailHash = await sha256Hex(rateLimitSalt + ":email:" + email);

    for (const keyHash of [ipHash, emailHash]) {
      const { data, error } = await admin.rpc("consume_author_enquiry_rate_limit", {
        p_key_hash: keyHash,
        p_limit: keyHash === ipHash ? 8 : 4,
        p_window_seconds: 3600,
      });
      if (error || !Array.isArray(data) || data.length !== 1) {
        console.error("Author enquiry rate-limit check failed.", error?.code ?? "no-result");
        return jsonResponse(origin, allowedOrigins, 503, { error: "Online enquiries are temporarily unavailable." });
      }
      if (data[0].allowed !== true) {
        return jsonResponse(origin, allowedOrigins, 429, {
          error: "Too many enquiries were sent. Please try again later.",
          retryAfterSeconds: data[0].retry_after_seconds,
        });
      }
    }

    const { data, error } = await admin
      .from("author_enquiries")
      .insert({
        author_name: name,
        author_email: email,
        book_title: bookTitle,
        enquiry_type: enquiryType,
        summary: summary || null,
        privacy_consent: true,
        privacy_notice_version: PRIVACY_NOTICE_VERSION,
        source: "website",
        status: "new",
      })
      .select("id")
      .single();

    if (error || !data?.id) {
      console.error("Author enquiry insert failed.", error?.code ?? "no-result");
      return jsonResponse(origin, allowedOrigins, 500, { error: "Your enquiry could not be saved. Please try again." });
    }

    return jsonResponse(origin, allowedOrigins, 201, { ok: true, enquiryId: data.id });
  } catch (error) {
    console.error("Author enquiry handler failed.", error instanceof Error ? error.name : "unknown");
    return jsonResponse(origin, allowedOrigins, 500, { error: "Your enquiry could not be processed. Please try again." });
  }
});
