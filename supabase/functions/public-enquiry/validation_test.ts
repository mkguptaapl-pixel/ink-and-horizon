import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parseAllowedOrigins, validateEnquiry } from "./validation.ts";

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
