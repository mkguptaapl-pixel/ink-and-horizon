import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BROWSER_SESSION_STATES,
  canTransitionBrowserSession,
  assertBrowserSessionTransition,
  normalizeBrowserSessionRequest
} from "../scripts/hosted-browser-lifecycle.mjs";

const taskId = "11111111-1111-4111-8111-111111111111";
const agentId = "22222222-2222-4222-8222-222222222222";
const valid = { taskId, agentId, allowedHosts: ["example.test"], ttlSeconds: 300, approvalRequired: true };

describe("browser session lifecycle contract", () => {
  it("defines the complete persisted lifecycle", () => {
    assert.deepEqual(BROWSER_SESSION_STATES, [
      "requested", "awaiting_approval", "queued", "starting", "active",
      "paused", "stopping", "completed", "failed", "expired", "cancelled"
    ]);
  });

  it("allows only the forward lifecycle transitions", () => {
    assert.equal(canTransitionBrowserSession("requested", "awaiting_approval"), true);
    assert.equal(canTransitionBrowserSession("awaiting_approval", "queued"), true);
    assert.equal(canTransitionBrowserSession("queued", "starting"), true);
    assert.equal(canTransitionBrowserSession("starting", "active"), true);
    assert.equal(canTransitionBrowserSession("active", "paused"), true);
    assert.equal(canTransitionBrowserSession("paused", "active"), true);
    assert.equal(canTransitionBrowserSession("active", "stopping"), true);
    assert.equal(canTransitionBrowserSession("stopping", "completed"), true);
  });

  it("prevents terminal states from being reopened", () => {
    for (const terminal of ["completed", "failed", "expired", "cancelled"]) {
      for (const next of BROWSER_SESSION_STATES) {
        assert.equal(canTransitionBrowserSession(terminal, next), false);
      }
    }
  });

  it("rejects skipping worker startup or reversing state", () => {
    assert.throws(() => assertBrowserSessionTransition("queued", "active"), /Invalid browser session transition/);
    assert.throws(() => assertBrowserSessionTransition("active", "queued"), /Invalid browser session transition/);
    assert.throws(() => assertBrowserSessionTransition("paused", "completed"), /Invalid browser session transition/);
  });

  it("rejects unknown lifecycle values", () => {
    assert.throws(() => assertBrowserSessionTransition("unknown", "active"), /Unknown browser session state/);
  });

  it("normalizes a valid Owner-approved session request", () => {
    assert.deepEqual(normalizeBrowserSessionRequest({
      ...valid, allowedHosts: ["EXAMPLE.TEST", "example.test"]
    }), {
      taskId, agentId, allowedHosts: ["example.test"], ttlSeconds: 300, approvalRequired: true
    });
  });

  it("requires task and Agent identity", () => {
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, taskId: "bad" }), /task ID and Agent ID/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, agentId: null }), /task ID and Agent ID/);
  });

  it("requires a bounded explicit host allowlist", () => {
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, allowedHosts: [] }), /host allowlist/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, allowedHosts: ["example.test", "bad..test"] }), /host allowlist/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, allowedHosts: Array(21).fill("example.test") }), /host allowlist/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, allowedHosts: ["*.example.test"] }), /host allowlist/);
  });

  it("enforces a 30-second to 15-minute TTL", () => {
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, ttlSeconds: 29 }), /TTL/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, ttlSeconds: 901 }), /TTL/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, ttlSeconds: 30.5 }), /TTL/);
  });

  it("requires explicit Owner approval before queueing", () => {
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, approvalRequired: false }), /Owner approval/);
    assert.throws(() => normalizeBrowserSessionRequest({ ...valid, approvalRequired: undefined }), /Owner approval/);
  });
});
