export const BROWSER_SESSION_STATES = Object.freeze([
  "requested", "awaiting_approval", "queued", "starting", "active",
  "paused", "stopping", "completed", "failed", "expired", "cancelled"
]);

const TRANSITIONS = Object.freeze({
  requested: new Set(["awaiting_approval", "queued", "cancelled"]),
  awaiting_approval: new Set(["queued", "cancelled"]),
  queued: new Set(["starting", "cancelled", "expired"]),
  starting: new Set(["active", "stopping", "failed", "expired"]),
  active: new Set(["paused", "stopping", "completed", "failed", "expired"]),
  paused: new Set(["active", "stopping", "failed", "expired"]),
  stopping: new Set(["completed", "failed", "cancelled"]),
  completed: new Set(),
  failed: new Set(),
  expired: new Set(),
  cancelled: new Set()
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HOST = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i;

export function canTransitionBrowserSession(from, to) {
  return Boolean(TRANSITIONS[from]?.has(to));
}

export function assertBrowserSessionTransition(from, to) {
  if (!BROWSER_SESSION_STATES.includes(from) || !BROWSER_SESSION_STATES.includes(to)) {
    throw new TypeError("Unknown browser session state.");
  }
  if (!canTransitionBrowserSession(from, to)) {
    throw new Error(`Invalid browser session transition: ${from} -> ${to}.`);
  }
  return to;
}

export function normalizeBrowserSessionRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("A browser session request object is required.");
  }
  const { taskId, agentId, allowedHosts, ttlSeconds = 300, approvalRequired } = input;
  if (typeof taskId !== "string" || !UUID.test(taskId) ||
      typeof agentId !== "string" || !UUID.test(agentId)) {
    throw new Error("A valid task ID and Agent ID are required.");
  }
  if (!Array.isArray(allowedHosts) || allowedHosts.length < 1 || allowedHosts.length > 20 ||
      allowedHosts.some(host => typeof host !== "string" || !HOST.test(host) ||
        host.includes("..") || host.startsWith(".") || host.endsWith("."))) {
    throw new Error("An explicit, valid host allowlist of 1–20 entries is required.");
  }
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 30 || ttlSeconds > 900) {
    throw new Error("Browser session TTL must be between 30 and 900 seconds.");
  }
  if (typeof approvalRequired !== "boolean" || approvalRequired !== true) {
    throw new Error("Owner approval is required before a browser session is queued.");
  }
  return Object.freeze({
    taskId, agentId,
    allowedHosts: [...new Set(allowedHosts.map(host => host.toLowerCase()))],
    ttlSeconds, approvalRequired: true
  });
}
