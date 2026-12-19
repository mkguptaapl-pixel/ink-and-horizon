import { randomUUID } from "node:crypto";
import { resolveAllowedTarget } from "./hosted-browser-policy.mjs";

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const MAX_TTL_MS = 15 * 60 * 1000;

export class BrowserSessionManager {
  #browser;
  #sessions = new Map();
  #resolver;
  #maxSessions;

  constructor({ browser, resolver, maxSessions = 2 } = {}) {
    if (!browser || typeof browser.newContext !== "function") {
      throw new TypeError("A Playwright-compatible browser instance is required.");
    }
    this.#browser = browser;
    this.#resolver = resolver;
    this.#maxSessions = Math.max(1, Math.min(Number(maxSessions) || 2, 5));
  }

  getSession(id) {
    const session = this.#sessions.get(id);
    if (!session) return null;
    return {
      id: session.id,
      status: session.status,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      allowedHosts: [...session.allowedHosts]
    };
  }

  async createSession({ allowedHosts = [], ttlMs = DEFAULT_TTL_MS } = {}) {
    if (this.#sessions.size >= this.#maxSessions) throw new Error("Browser session capacity reached.");
    if (!Array.isArray(allowedHosts) || allowedHosts.length === 0 ||
      allowedHosts.length > 20 ||
      allowedHosts.some(host => typeof host !== "string" || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i.test(host) || !host.includes("."))) {
      throw new Error("One or more explicit allowed hosts are required.");
    }
    const ttl = Number.isInteger(ttlMs) ? Math.max(30_000, Math.min(ttlMs, MAX_TTL_MS)) : DEFAULT_TTL_MS;
    const id = randomUUID();
    let context;
    try {
      context = await this.#browser.newContext({
        serviceWorkers: "block",
        acceptDownloads: false,
        ignoreHTTPSErrors: false
      });
      const page = await context.newPage();
      const session = {
        id, context, page, allowedHosts: [...allowedHosts],
        status: "active",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + ttl).toISOString(),
        paused: false,
        timer: null
      };

      await context.route("**/*", async route => {
        if (session.paused || session.status !== "active") {
          await route.abort("blockedbyclient");
          return;
        }
        try {
          const target = new URL(route.request().url());
          if (!["http:", "https:"].includes(target.protocol)) throw new Error("Unsupported protocol.");
          if (target.username || target.password) throw new Error("Embedded credentials are not allowed.");
          await resolveAllowedTarget(target.hostname, session.allowedHosts, this.#resolver);
          await route.continue();
        } catch {
          await route.abort("blockedbyclient");
        }
      });

      session.timer = setTimeout(() => {
        void this.stop(id, "expired");
      }, ttl);
      session.timer.unref?.();
      this.#sessions.set(id, session);
      return this.getSession(id);
    } catch (error) {
      // Initialization can fail after Chromium has allocated a context.
      // Close that partial context so it cannot leak browser state/resources.
      if (context) await context.close().catch(() => {});
      throw error;
    }
  }

  async navigate(id, url) {
    const session = this.#sessions.get(id);
    if (!session) throw new Error("Browser session not found.");
    if (session.paused || session.status === "paused") throw new Error("Browser session is paused.");
    if (session.status !== "active") throw new Error("Browser session is not active.");
    let target;
    try {
      target = new URL(url);
    } catch {
      throw new Error("A valid absolute HTTP(S) URL is required.");
    }
    if (!["http:", "https:"].includes(target.protocol)) throw new Error("Unsupported protocol.");
    if (target.username || target.password) throw new Error("Embedded credentials are not allowed.");
    await resolveAllowedTarget(target.hostname, session.allowedHosts, this.#resolver);
    await session.page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 20_000 });
    return this.getSession(id);
  }

  async pause(id) {
    const session = this.#requireActive(id);
    session.paused = true;
    session.status = "paused";
    return this.getSession(id);
  }

  async resume(id) {
    const session = this.#sessions.get(id);
    if (!session || session.status !== "paused") throw new Error("Browser session not found or not paused.");
    session.paused = false;
    session.status = "active";
    return this.getSession(id);
  }

  async screenshot(id) {
    const session = this.#requireActive(id);
    if (session.paused) throw new Error("Browser session is paused.");
    return session.page.screenshot({ type: "png", fullPage: false });
  }

  async stop(id, finalStatus = "stopped") {
    const session = this.#sessions.get(id);
    if (!session) return false;
    // Revoke access synchronously before asynchronous browser cleanup.
    session.status = finalStatus;
    clearTimeout(session.timer);
    this.#sessions.delete(id);
    await session.context.close();
    return true;
  }

  async closeAll() {
    await Promise.all([...this.#sessions.keys()].map(id => this.stop(id, "stopped")));
  }

  #requireActive(id) {
    const session = this.#sessions.get(id);
    if (!session || session.status !== "active") throw new Error("Browser session not found or not active.");
    return session;
  }
}
