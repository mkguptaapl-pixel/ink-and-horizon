import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isClientIpTrustEnabled, parseAllowedOrigins, trustedClientIp, validateEnquiry } from "./validation.ts";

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
