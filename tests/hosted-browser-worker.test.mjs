import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createLocalBrowserWorker } from "../scripts/hosted-browser-worker.mjs";

async function withServer(manager, run) {
  const server = createLocalBrowserWorker({
    manager,
    token: "test-token-that-is-at-least-thirty-two-characters",
    allowedHosts: ["example.test"]
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

const auth = { Authorization: "Bearer test-token-that-is-at-least-thirty-two-characters" };

describe("local browser worker HTTP boundary", () => {
  it("rejects requests without a valid bearer token", async () => {
    await withServer({}, async base => {
      const response = await fetch(base + "/sessions");
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: "Unauthorized." });
    });
  });

  it("creates a session only after authentication", async () => {
    const manager = {
      async createSession(input) { return { id: "session-1", status: "active", allowedHosts: input.allowedHosts }; }
    };
    await withServer(manager, async base => {
      const response = await fetch(base + "/sessions", {
        method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ ttlMs: 60000 })
      });
      assert.equal(response.status, 201);
      assert.deepEqual((await response.json()).session, {
        id: "session-1", status: "active", allowedHosts: ["example.test"]
      });
    });
  });

  it("does not expose an unauthenticated session lookup", async () => {
    await withServer({ getSession: () => ({ id: "secret-session" }) }, async base => {
      const response = await fetch(base + "/sessions/secret-session");
      assert.equal(response.status, 401);
    });
  });

  it("returns a no-store screenshot only to an authenticated caller", async () => {
    await withServer({ async screenshot() { return Buffer.from("png-data"); } }, async base => {
      const response = await fetch(base + "/sessions/session-1/screenshot", { headers: auth });
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control"), /no-store/);
      assert.equal(await response.text(), "png-data");
    });
  });

  it("rejects malformed JSON without crashing the worker", async () => {
    await withServer({ async createSession() { throw new Error("should not be called"); } }, async base => {
      const response = await fetch(base + "/sessions", {
        method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: "{"
      });
      assert.equal(response.status, 400);
      const next = await fetch(base + "/unknown", { headers: auth });
      assert.equal(next.status, 404);
    });
  });

  it("validates worker secrets and host allowlist before browser startup", async () => {
    const { validateWorkerConfig } = await import("../scripts/hosted-browser-worker.mjs");
    assert.throws(() => validateWorkerConfig({ token: "short", allowedHosts: ["example.test"], port: 8787 }), /32 characters/);
    assert.throws(() => validateWorkerConfig({ token: "x".repeat(40), allowedHosts: [], port: 8787 }), /allowlist/);
    assert.throws(() => validateWorkerConfig({ token: "x".repeat(40), allowedHosts: ["*.example.test"], port: 8787 }), /allowlist/);
    assert.throws(() => validateWorkerConfig({ token: "x".repeat(40), allowedHosts: ["bad..example.test"], port: 8787 }), /allowlist/);
    assert.throws(() => validateWorkerConfig({ token: "x".repeat(40), allowedHosts: ["example.test"], port: 80 }), /port/);
    assert.deepEqual(validateWorkerConfig({
      token: "x".repeat(40), allowedHosts: ["example.test"], port: 8787
    }), { token: "x".repeat(40), allowedHosts: ["example.test"], port: 8787 });
  });

  it("requires JSON content type for session creation", async () => {
    await withServer({ async createSession() { throw new Error("should not be called"); } }, async base => {
      const response = await fetch(base + "/sessions", {
        method: "POST", headers: auth, body: "ttlMs=60000"
      });
      assert.equal(response.status, 415);
    });
  });

  it("returns 413 for oversized session request bodies", async () => {
    await withServer({ async createSession() { throw new Error("should not be called"); } }, async base => {
      const response = await fetch(base + "/sessions", {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ padding: "x".repeat(9000) })
      });
      assert.equal(response.status, 413);
    });
  });
});
