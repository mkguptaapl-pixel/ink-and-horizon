import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { authorizeEnquiry, isClientIpTrustEnabled, parseAllowedOrigins, trustedClientIp, validateEnquiry } from "./validation.ts";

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


Deno.test("honeypot enquiry consumes the rate-limit allowance but is not persisted", async () => {
  let remaining = 1;
  const result = await authorizeEnquiry({ ...valid, website: "bot-filled" }, async () => {
    remaining -= 1;
    return remaining >= 0;
  });

  assertEquals(result, { allowed: true, shouldPersist: false });
  assertEquals(remaining, 0);
});

Deno.test("repeated honeypot enquiries are rate-limited after the allowance is exhausted", async () => {
  let remaining = 2;
  const consume = async () => {
    if (remaining <= 0) return false;
    remaining -= 1;
    return true;
  };

  const first = await authorizeEnquiry({ ...valid, website: "bot-one" }, consume);
  const second = await authorizeEnquiry({ ...valid, website: "bot-two" }, consume);
  const third = await authorizeEnquiry({ ...valid, website: "bot-three" }, consume);

  assertEquals(first, { allowed: true, shouldPersist: false });
  assertEquals(second, { allowed: true, shouldPersist: false });
  assertEquals(third, { allowed: false, shouldPersist: false });
});

Deno.test("normal enquiry is eligible for persistence only after rate-limit approval", async () => {
  const allowed = await authorizeEnquiry(valid, async () => true);
  const blocked = await authorizeEnquiry(valid, async () => false);

  assertEquals(allowed, { allowed: true, shouldPersist: true });
  assertEquals(blocked, { allowed: false, shouldPersist: false });
});

Deno.test("rate-limit provider errors fail closed by propagating", async () => {
  let failed = false;
  try {
    await authorizeEnquiry({ ...valid, website: "bot" }, async () => {
      throw new Error("rate limit unavailable");
    });
  } catch {
    failed = true;
  }
  assertEquals(failed, true);
});
