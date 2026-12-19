import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitizeBrowserSessionEvent } from "../scripts/hosted-browser-event-sanitizer.mjs";

const base = {
  eventType: "page.navigated",
  actorType: "worker",
  actionName: "page.navigate",
  summary: "Navigated to approved test page",
  originUrl: "https://example.test/private/path?token=abc#secret"
};

describe("browser session event sanitization", () => {
  it("stores only allowlisted HTTPS origin, never path/query/fragment", () => {
    const event = sanitizeBrowserSessionEvent(base, { allowedHosts: ["example.test"] });
    assert.equal(event.origin, "https://example.test");
  });

  it("redacts bearer tokens, credentials, emails, phone numbers and URLs", () => {
    const event = sanitizeBrowserSessionEvent({
      ...base,
      summary: "Bearer abc.def password=hunter2 user@example.com +1 415-555-0199 https://example.test/path?x=1"
    }, { allowedHosts: ["example.test"] });
    for (const secret of ["abc.def", "hunter2", "user@example.com", "415-555-0199", "https://"]) {
      assert.equal(event.summary.includes(secret), false, secret);
    }
    assert.equal(event.summary.includes("[REDACTED]"), true);
    assert.equal(event.summary.includes("[URL REDACTED]"), true);
  });

  it("rejects unsupported event and actor types", () => {
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, eventType: "arbitrary.raw_payload" }, { allowedHosts: ["example.test"] }), /Unsupported browser session event type/);
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, actorType: "anonymous" }, { allowedHosts: ["example.test"] }), /Unsupported browser session actor type/);
  });

  it("rejects non-HTTPS, credential-bearing and non-allowlisted origins", () => {
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, originUrl: "http://example.test" }, { allowedHosts: ["example.test"] }), /HTTPS/);
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, originUrl: "https://user:pass@example.test" }, { allowedHosts: ["example.test"] }), /HTTPS/);
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, originUrl: "https://other.test" }, { allowedHosts: ["example.test"] }), /allowlist/);
  });

  it("rejects oversized summaries and malformed action names", () => {
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, summary: "x".repeat(2001) }, { allowedHosts: ["example.test"] }), /at most 2000/);
    assert.throws(() => sanitizeBrowserSessionEvent({ ...base, actionName: "Page Navigate" }, { allowedHosts: ["example.test"] }), /action name/);
  });

  it("supports wildcard subdomains but not apex", () => {
    const event = sanitizeBrowserSessionEvent({ ...base, originUrl: "https://docs.example.test/a" }, { allowedHosts: ["*.example.test"] });
    assert.equal(event.origin, "https://docs.example.test");
    assert.throws(() => sanitizeBrowserSessionEvent(base, { allowedHosts: ["*.example.test"] }), /allowlist/);
  });
});
