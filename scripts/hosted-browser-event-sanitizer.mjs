const EVENT_TYPES = new Set([
  "session.requested", "session.approved", "session.queued", "session.started",
  "session.paused", "session.resumed", "session.stopping", "session.completed",
  "session.failed", "session.expired", "session.cancelled", "page.navigated",
  "page.screenshot_captured", "action.approval_required", "action.approved",
  "action.rejected", "worker.heartbeat"
]);
const ACTOR_TYPES = new Set(["owner", "agent", "worker", "system"]);
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi,
  /\b(?:password|passwd|token|secret|api[_-]?key|authorization)\s*[:=]\s*[^\s,;]+/gi,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  /\b(?:\+?\d[\d ()-]{7,}\d)\b/g
];
function redactSummary(value) {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(SECRET_PATTERNS[0], "[REDACTED]")
    .replace(SECRET_PATTERNS[1], "[REDACTED]")
    .replace(SECRET_PATTERNS[2], "[REDACTED]")
    .replace(SECRET_PATTERNS[3], "[REDACTED]")
    .replace(/https?:\/\/[^\s]+/gi, "[URL REDACTED]")
    .slice(0, 240);
}
function safeOrigin(value, allowedHosts) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw new TypeError("Event origin must be a URL string.");
  let url;
  try { url = new URL(value); } catch { throw new Error("Event origin is invalid."); }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Event origin must be an HTTPS URL without embedded credentials.");
  }
  const host = url.hostname.toLowerCase();
  const allowed = allowedHosts.some(entry => {
    const normalized = entry.toLowerCase();
    return normalized.startsWith("*.")
      ? host.endsWith(normalized.slice(1)) && host !== normalized.slice(2)
      : host === normalized;
  });
  if (!allowed) throw new Error("Event origin is outside the session host allowlist.");
  return url.origin;
}
export function sanitizeBrowserSessionEvent(input, { allowedHosts = [] } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("A browser session event object is required.");
  }
  const { eventType, actorType, actionName, summary, originUrl } = input;
  if (!EVENT_TYPES.has(eventType)) throw new Error("Unsupported browser session event type.");
  if (!ACTOR_TYPES.has(actorType)) throw new Error("Unsupported browser session actor type.");
  if (typeof actionName !== "string" || !/^[a-z][a-z0-9_.-]{0,63}$/.test(actionName)) {
    throw new Error("A bounded action name is required.");
  }
  if (typeof summary !== "string" || summary.length > 2000) {
    throw new Error("Event summary must be a string of at most 2000 characters.");
  }
  return Object.freeze({
    eventType, actorType, actionName,
    origin: safeOrigin(originUrl, allowedHosts),
    summary: redactSummary(summary)
  });
}
