import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isClientIpTrustEnabled, parseAllowedOrigins, trustedClientIp, validateEnquiry } from "./validation.ts";
import { createPublicEnquiryHandler } from "./handler.ts";

const valid = {
  authorName: "Test Author",
  authorEmail: "author@example.test",
  bookTitle: "A Test Book",
  publishingType: "Print book",
  bookNote: "Please share the publishing process.",
  privacyConsent: true,
};

Deno.test("accepts a valid enquiry and normalizes email", () => {
  const result = validateEnquiry(valid);
  assertEquals(result.ok, true);
  if (result.ok) assertEquals(result.value.authorEmail, "author@example.test");
});

Deno.test("rejects missing privacy consent", () => {
  assertEquals(validateEnquiry({ ...valid, privacyConsent: false }).ok, false);
});

Deno.test("rejects invalid email addresses", () => {
  assertEquals(validateEnquiry({ ...valid, authorEmail: "not-an-email" }).ok, false);
});

Deno.test("rejects unknown publishing types", () => {
  assertEquals(validateEnquiry({ ...valid, publishingType: "Other" }).ok, false);
});

Deno.test("rejects overlong messages", () => {
  assertEquals(validateEnquiry({ ...valid, bookNote: "x".repeat(1201) }).ok, false);
});

Deno.test("rejects non-object and array payloads", () => {
  assertEquals(validateEnquiry(null).ok, false);
  assertEquals(validateEnquiry([valid]).ok, false);
});

Deno.test("accepts optional honeypot field without treating it as normal content", () => {
  const result = validateEnquiry({ ...valid, website: "spam" });
  assertEquals(result.ok, true);
  if (result.ok) assertEquals(result.value.website, "spam");
});

Deno.test("parses exact allowlisted origins", () => {
  assertEquals([...parseAllowedOrigins("https://orvaniaglobal.com, https://www.orvaniaglobal.com")], [
    "https://orvaniaglobal.com",
    "https://www.orvaniaglobal.com",
  ]);
});

Deno.test("uses the single Cloudflare client-IP header", () => {
  const headers = new Headers({
    "cf-connecting-ip": "203.0.113.10",
    "x-forwarded-for": "198.51.100.77, 203.0.113.10",
  });
  assertEquals(trustedClientIp(headers), "203.0.113.10");
});

Deno.test("does not fall back to caller-controlled X-Forwarded-For", () => {
  const headers = new Headers({ "x-forwarded-for": "198.51.100.77" });
  assertEquals(trustedClientIp(headers), null);
});

Deno.test("rejects missing, ambiguous, and malformed gateway client-IP values", () => {
  assertEquals(trustedClientIp(new Headers()), null);
  assertEquals(trustedClientIp(new Headers({ "cf-connecting-ip": "198.51.100.1, 203.0.113.2" })), null);
  assertEquals(trustedClientIp(new Headers({ "cf-connecting-ip": "not-an-ip" })), null);
  assertEquals(trustedClientIp(new Headers({ "cf-connecting-ip": "999.1.1.1" })), null);
  assertEquals(trustedClientIp(new Headers({ "cf-connecting-ip": "::::" })), null);
  assertEquals(trustedClientIp(new Headers({ "cf-connecting-ip": "x".repeat(65) })), null);
});

Deno.test("gateway client-IP trust remains disabled unless explicitly confirmed", () => {
  assertEquals(isClientIpTrustEnabled(null), false);
  assertEquals(isClientIpTrustEnabled(""), false);
  assertEquals(isClientIpTrustEnabled("TRUE"), false);
  assertEquals(isClientIpTrustEnabled("true"), true);
});


const handlerConfig = {
  allowedOrigins: "https://orvaniaglobal.com",
  supabaseUrl: "https://example.supabase.co",
  serviceKey: "test-service-role-key",
  hmacSecret: "test-hmac-secret",
  clientIpTrustConfirmed: true,
};

function makeRequest(payload: Record<string, unknown>) {
  return new Request("https://example.supabase.co/functions/v1/public-enquiry", {
    method: "POST",
    headers: {
      origin: "https://orvaniaglobal.com",
      "content-type": "application/json",
      "cf-connecting-ip": "203.0.113.10",
    },
    body: JSON.stringify(payload),
  });
}

Deno.test("honeypot consumes per-IP quota, returns generic acceptance, and never inserts", async () => {
  let attempts = 0;
  let inserts = 0;
  const handler = createPublicEnquiryHandler(handlerConfig, async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/consume_public_enquiry_rate_limit")) {
      attempts += 1;
      return Response.json(attempts <= 5);
    }
    if (url.pathname.endsWith("/public_enquiries")) {
      inserts += 1;
      return new Response(null, { status: 201 });
    }
    throw new Error("Unexpected mocked endpoint");
  });

  const statuses: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    const response = await handler(makeRequest({ ...valid, website: "bot trap" }));
    statuses.push(response.status);
    if (i < 5) assertEquals(await response.json(), { accepted: true });
  }

  assertEquals(statuses, [202, 202, 202, 202, 202, 429]);
  assertEquals(attempts, 6);
  assertEquals(inserts, 0);
});

Deno.test("rate-limit RPC failure fails closed for honeypot requests", async () => {
  const calls: string[] = [];
  const handler = createPublicEnquiryHandler(handlerConfig, async (input) => {
    calls.push(new URL(String(input)).pathname);
    return new Response("unavailable", { status: 503 });
  });

  const response = await handler(makeRequest({ ...valid, website: "bot trap" }));
  assertEquals(response.status, 503);
  assertEquals(await response.json(), { error: "submission_temporarily_unavailable" });
  assertEquals(calls, ["/rest/v1/rpc/consume_public_enquiry_rate_limit"]);
});

Deno.test("normal valid enquiry retains its rate-limit then insert flow", async () => {
  const calls: string[] = [];
  const handler = createPublicEnquiryHandler(handlerConfig, async (input) => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    if (url.pathname.endsWith("/consume_public_enquiry_rate_limit")) return Response.json(true);
    if (url.pathname.endsWith("/public_enquiries")) return new Response(null, { status: 201 });
    throw new Error("Unexpected mocked endpoint");
  });

  const response = await handler(makeRequest(valid));
  assertEquals(response.status, 202);
  assertEquals(await response.json(), { accepted: true });
  assertEquals(calls, [
    "/rest/v1/rpc/consume_public_enquiry_rate_limit",
    "/rest/v1/public_enquiries",
  ]);
});
