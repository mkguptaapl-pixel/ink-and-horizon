#!/usr/bin/env node
/**
 * ORVANIA Website Self-Test
 * Read-only, same-origin HTTP/link checker for a locally running website.
 * Requires Node.js 18+; no third-party packages.
 */
import process from "node:process";

const args = process.argv.slice(2);
const readArg = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const baseUrl = readArg("--url", "http://127.0.0.1:3000/");
const maxUrls = Number(readArg("--max", "100"));
const timeoutMs = Number(readArg("--timeout", "8000"));

function fail(message) {
  console.error("[FAIL]", message);
  process.exit(2);
}

let base;
try {
  base = new URL(baseUrl);
} catch {
  fail("Invalid URL. Example: http://127.0.0.1:3000/");
}

if (
  base.protocol !== "http:" ||
  !["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)
) {
  fail("Safety restriction: target must be local HTTP (127.0.0.1, localhost or ::1).");
}
if (!Number.isInteger(maxUrls) || maxUrls < 1 || !Number.isInteger(timeoutMs) || timeoutMs < 1) {
  fail("--max and --timeout must be positive integers.");
}

const origin = base.origin;
const queue = [base];
const checked = new Set();
const failures = [];
let passed = 0;

const normalize = (input) => {
  const url = new URL(input);
  url.hash = "";
  url.search = "";
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\\/+$/, "");
  return url.href;
};

const isIgnoredPath = (pathname) =>
  /\\/(api|auth|login|logout)(\\/|$)/i.test(pathname);

const decodeBasicEntities = (value) =>
  value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

async function fetchSameOrigin(startUrl) {
  let requestUrl = startUrl;
  for (let redirects = 0; redirects <= 5; redirects += 1) {
    const response = await fetch(requestUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": "ORVANIA-Self-Test/1.0" },
    });
    const location = response.headers.get("location");
    const isRedirect = [301, 302, 303, 307, 308].includes(response.status);

    if (!isRedirect || !location) return response;
    const nextUrl = new URL(location, requestUrl);
    if (nextUrl.origin !== origin) {
      throw new Error("Unexpected redirect outside local site: " + nextUrl.origin);
    }
    if (redirects === 5) throw new Error("Too many redirects (maximum 5).");
    requestUrl = nextUrl.href;
  }
  throw new Error("Too many redirects (maximum 5).");
}

console.log("\\nORVANIA WEBSITE SELF-TEST");
console.log("Target: " + origin);
console.log("Mode: read-only; localhost and same-origin GET requests only\\n");

while (queue.length && checked.size < maxUrls) {
  const current = queue.shift();
  const target = normalize(current);
  if (checked.has(target)) continue;
  checked.add(target);

  try {
    const response = await fetchSameOrigin(target);
    const finalUrl = new URL(response.url);
    if (finalUrl.origin !== origin) {
      throw new Error("Unexpected redirect outside local site: " + finalUrl.origin);
    }
    if (!response.ok) {
      throw new Error("HTTP " + response.status + " " + response.statusText);
    }

    passed += 1;
    console.log("[PASS] HTTP " + response.status + " " + target);

    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) continue;

    const html = await response.text();
    const references = html.matchAll(/\\b(?:href|src|poster)\\s*=\\s*["']([^"']+)["']/gi);

    for (const match of references) {
      const raw = decodeBasicEntities(match[1].trim());
      if (!raw || raw.startsWith("#") || /^(mailto:|tel:|javascript:|data:|blob:|https?:|\\/\\/)/i.test(raw)) {
        continue;
      }

      try {
        const child = new URL(raw, current);
        if (child.origin !== origin || isIgnoredPath(child.pathname)) continue;
        if (child.pathname.endsWith("/") && child.pathname !== "/") continue;
        child.search = "";
        child.hash = "";
        if (!checked.has(normalize(child))) queue.push(child);
      } catch {
        failures.push("Invalid local reference " + raw + " on " + target);
        console.error("[FAIL] Invalid local reference " + raw + " on " + target);
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    failures.push(target + " :: " + message);
    console.error("[FAIL] " + target + " :: " + message);
  }
}

console.log("\\nChecked: " + checked.size + " | Passed: " + passed + " | Failed: " + failures.length);
if (queue.length) console.warn("NOTE: stopped at --max " + maxUrls + "; some links remain unchecked.");
if (failures.length) {
  console.error("RESULT: FAIL");
  process.exitCode = 1;
} else {
  console.log("RESULT: PASS (within checked scope)");
}
console.log("Note: basic HTTP/link check only; not a security audit or full browser test.");
