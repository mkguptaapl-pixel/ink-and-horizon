import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { BrowserSessionManager } from "./hosted-browser-session-manager.mjs";

const MAX_BODY_BYTES = 8_192;

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(body));
}

function requireJson(request) {
  const contentType = (request.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") throw Object.assign(new Error("JSON requests are required."), { statusCode: 415 });
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request body too large.");
    chunks.push(chunk);
  }
  if (size === 0) return {};
  const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid request body.");
  return value;
}

function authorized(request, expectedToken) {
  const match = request.headers.authorization?.match(/^Bearer\s+(.+)$/i);
  const supplied = match?.[1] ?? "";
  const left = Buffer.from(supplied);
  const right = Buffer.from(expectedToken);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function validateWorkerConfig({ token, allowedHosts, port }) {
  if (typeof token !== "string" || token.length < 32) {
    throw new Error("ORVANIA_BROWSER_WORKER_TOKEN must contain at least 32 characters.");
  }
  if (!Array.isArray(allowedHosts) || allowedHosts.length === 0 || allowedHosts.length > 20 ||
    allowedHosts.some(host => typeof host !== "string" || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i.test(host) || !host.includes("."))) {
    throw new Error("An explicit ORVANIA_BROWSER_ALLOWED_HOSTS allowlist is required.");
  }
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error("Worker port must be between 1024 and 65535.");
  }
  return { token, allowedHosts: [...allowedHosts], port };
}

export function createLocalBrowserWorker({ manager, token, allowedHosts }) {
  validateWorkerConfig({ token, allowedHosts, port: 8787 });

  return createServer(async (request, response) => {
    if (!authorized(request, token)) return sendJson(response, 401, { error: "Unauthorized." });
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const parts = url.pathname.split("/").filter(Boolean);

    try {
      if (request.method === "POST" && url.pathname === "/sessions") {
        requireJson(request);
        const body = await readJson(request);
        const session = await manager.createSession({
          allowedHosts,
          ttlMs: body.ttlMs
        });
        return sendJson(response, 201, { session });
      }

      if (parts[0] !== "sessions" || !parts[1]) {
        return sendJson(response, 404, { error: "Route not found." });
      }
      const id = parts[1];

      if (request.method === "GET" && parts.length === 2) {
        const session = manager.getSession(id);
        return session ? sendJson(response, 200, { session }) : sendJson(response, 404, { error: "Session not found." });
      }

      if (request.method === "GET" && parts.length === 3 && parts[2] === "screenshot") {
        const screenshot = await manager.screenshot(id);
        response.writeHead(200, {
          "Content-Type": "image/png",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        });
        return response.end(screenshot);
      }

      if (request.method === "POST" && parts.length === 3) {
        if (parts[2] === "navigate") {
          requireJson(request);
          const body = await readJson(request);
          const session = await manager.navigate(id, body.url);
          return sendJson(response, 200, { session });
        }
        if (parts[2] === "pause") return sendJson(response, 200, { session: await manager.pause(id) });
        if (parts[2] === "resume") return sendJson(response, 200, { session: await manager.resume(id) });
        if (parts[2] === "stop") {
          const stopped = await manager.stop(id);
          return sendJson(response, stopped ? 200 : 404, { stopped });
        }
      }
      return sendJson(response, 404, { error: "Route not found." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Request failed.";
      const status = Number.isInteger(error?.statusCode) ? error.statusCode : /too large/i.test(message) ? 413 : /not found/i.test(message) ? 404 : /allowlist|public address|DNS|paused|protocol|absolute/i.test(message) ? 403 : 400;
      return sendJson(response, status, { error: message });
    }
  });
}

async function main() {
  if (process.env.ORVANIA_HOSTED_BROWSER_ENABLED !== "true") {
    throw new Error("Hosted browser worker is disabled. Set ORVANIA_HOSTED_BROWSER_ENABLED=true for local testing only.");
  }
  const token = process.env.ORVANIA_BROWSER_WORKER_TOKEN ?? "";
  const allowedHosts = (process.env.ORVANIA_BROWSER_ALLOWED_HOSTS ?? "")
    .split(",").map(value => value.trim()).filter(Boolean);
  const port = Number(process.env.ORVANIA_BROWSER_WORKER_PORT ?? "8787");
  validateWorkerConfig({ token, allowedHosts, port });

  // Validate every startup setting before spawning Chromium so bad configuration
  // cannot leave an orphan browser process behind.
  const browser = await chromium.launch({ headless: true });
  const manager = new BrowserSessionManager({ browser, maxSessions: 2 });
  const server = createLocalBrowserWorker({ manager, token, allowedHosts });
  server.listen(port, "127.0.0.1", () => {
    process.stdout.write("ORVANIA local browser worker listening on 127.0.0.1:" + port + "\n");
  });

  const shutdown = async () => {
    server.close();
    await manager.closeAll();
    await browser.close();
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Worker startup failed.") + "\n");
    process.exitCode = 1;
  });
}
