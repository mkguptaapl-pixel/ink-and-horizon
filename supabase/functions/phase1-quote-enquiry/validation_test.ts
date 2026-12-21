import { validateQuoteEnquiry, parseAllowedOrigins } from "./validation.ts";

const valid = {
  authorName: "  Test Author  ",
  authorEmail: " AUTHOR@EXAMPLE.TEST ",
  bookTitle: " A Test Book ",
  publishingFormat: "ebook",
  projectBrief: "Please share the process.",
  privacyConsent: true,
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("valid quote enquiry is normalized", () => {
  const result = validateQuoteEnquiry(valid);
  assert(result.ok, "expected valid enquiry");
  assert(result.value.authorName === "Test Author", "name should be trimmed");
  assert(result.value.authorEmail === "author@example.test", "email should be lowercased");
});

Deno.test("only eBook, audiobook and combined requests are accepted", () => {
  for (const publishingFormat of ["ebook", "audiobook", "both"]) {
    assert(validateQuoteEnquiry({ ...valid, publishingFormat }).ok, publishingFormat + " should be accepted");
  }
  assert(!validateQuoteEnquiry({ ...valid, publishingFormat: "paperback" }).ok, "paperback must be deferred");
  assert(!validateQuoteEnquiry({ ...valid, publishingFormat: "video" }).ok, "video must be deferred");
});

Deno.test("consent is mandatory", () => {
  assert(!validateQuoteEnquiry({ ...valid, privacyConsent: false }).ok, "missing consent must be rejected");
});

Deno.test("invalid email and overlong fields are rejected", () => {
  assert(!validateQuoteEnquiry({ ...valid, authorEmail: "not-an-email" }).ok, "invalid email must fail");
  assert(!validateQuoteEnquiry({ ...valid, authorName: "A" }).ok, "short name must fail");
  assert(!validateQuoteEnquiry({ ...valid, bookTitle: "x".repeat(181) }).ok, "long title must fail");
  assert(!validateQuoteEnquiry({ ...valid, projectBrief: "x".repeat(2001) }).ok, "long brief must fail");
});

Deno.test("non-object payloads and missing required fields are rejected", () => {
  assert(!validateQuoteEnquiry(null).ok, "null must fail");
  assert(!validateQuoteEnquiry([valid]).ok, "array must fail");
  assert(!validateQuoteEnquiry({ ...valid, bookTitle: undefined }).ok, "missing title must fail");
});

Deno.test("honeypot field is returned for silent bot rejection", () => {
  const result = validateQuoteEnquiry({ ...valid, website: "filled-by-bot" });
  assert(result.ok && result.value.website === "filled-by-bot", "honeypot value must be preserved");
});

Deno.test("only exact secure origins are allowlisted", () => {
  const origins = parseAllowedOrigins("https://orvaniaglobal.com, https://www.orvaniaglobal.com, https://evil.test/path, *, http://evil.test");
  assert(origins.size === 2, "only two exact HTTPS origins should be accepted");
  assert(origins.has("https://orvaniaglobal.com"), "canonical origin should be present");
  assert(origins.has("https://www.orvaniaglobal.com"), "www origin should be present");
});
