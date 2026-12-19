import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BrowserSessionManager } from "../scripts/hosted-browser-session-manager.mjs";

function fakeBrowser() {
  const contexts = [];
  return {
    contexts,
    async newContext(options) {
      const context = {
        options,
        routes: [],
        closed: false,
        async route(pattern, handler) { this.routes.push({ pattern, handler }); },
        async newPage() {
          this.page = {
            navigated: [],
            async goto(url) { this.navigated.push(url); },
            async screenshot() { return Buffer.from("synthetic-image"); }
          };
          return this.page;
        },
        async close() { this.closed = true; }
      };
      contexts.push(context);
      return context;
    }
  };
}

describe("BrowserSessionManager", () => {
  it("creates separate browser contexts for separate sessions", async () => {
    const browser = fakeBrowser();
    const manager = new BrowserSessionManager({
      browser,
      resolver: async () => [{ address: "8.8.8.8", family: 4 }]
    });
    const first = await manager.createSession({ allowedHosts: ["example.test"] });
    const second = await manager.createSession({ allowedHosts: ["example.test"] });

    assert.notEqual(first.id, second.id);
    assert.equal(browser.contexts.length, 2);
    assert.notEqual(browser.contexts[0], browser.contexts[1]);
    assert.equal(browser.contexts[0].options.serviceWorkers, "block");
    await manager.closeAll();
  });

  it("rejects navigation to a host outside the session allowlist", async () => {
    const manager = new BrowserSessionManager({
      browser: fakeBrowser(),
      resolver: async () => [{ address: "8.8.8.8", family: 4 }]
    });
    const session = await manager.createSession({ allowedHosts: ["example.test"] });
    await assert.rejects(manager.navigate(session.id, "https://evil.invalid"), /not allowlisted/);
    await manager.closeAll();
  });

  it("rejects navigation URLs containing embedded credentials", async () => {
    const browser = fakeBrowser();
    const manager = new BrowserSessionManager({
      browser,
      resolver: async () => [{ address: "8.8.8.8", family: 4 }]
    });
    const session = await manager.createSession({ allowedHosts: ["example.test"] });
    await assert.rejects(
      manager.navigate(session.id, "https://user:password@example.test/private"),
      /embedded credentials/i
    );
    assert.equal(browser.contexts[0].page.navigated.length, 0);
    await manager.closeAll();
  });

  it("does not allow a paused session to navigate", async () => {
    const manager = new BrowserSessionManager({
      browser: fakeBrowser(),
      resolver: async () => [{ address: "8.8.8.8", family: 4 }]
    });
    const session = await manager.createSession({ allowedHosts: ["example.test"] });
    await manager.pause(session.id);
    await assert.rejects(manager.navigate(session.id, "https://example.test"), /paused/);
    await manager.closeAll();
  });

  it("closes the isolated context and removes a stopped session", async () => {
    const browser = fakeBrowser();
    const manager = new BrowserSessionManager({ browser });
    const session = await manager.createSession({ allowedHosts: ["example.test"] });
    await manager.stop(session.id);
    assert.equal(browser.contexts[0].closed, true);
    assert.equal(manager.getSession(session.id), null);
    await manager.closeAll();
  });

  it("rejects wildcard host entries instead of broadening network access", async () => {
    const manager = new BrowserSessionManager({ browser: fakeBrowser() });
    await assert.rejects(manager.createSession({ allowedHosts: ["*.example.test"] }), /allowed hosts/);
    await manager.closeAll();
  });

  it("rejects unknown session identifiers", async () => {
    const manager = new BrowserSessionManager({ browser: fakeBrowser() });
    await assert.rejects(manager.pause("missing"), /not found/);
    await manager.closeAll();
  });
});


  describe("session creation cleanup", () => {
    it("closes a newly created context when page initialization fails", async () => {
      let closed = false;
      const browser = {
        async newContext() {
          return {
            async newPage() { throw new Error("synthetic page initialization failure"); },
            async close() { closed = true; }
          };
        }
      };
      const manager = new BrowserSessionManager({ browser });
      await assert.rejects(
        manager.createSession({ allowedHosts: ["example.test"] }),
        /synthetic page initialization failure/
      );
      assert.equal(closed, true, "partially initialized context must be closed");
    });
  });
