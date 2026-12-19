export type RuntimeProof = {
  timestamp: number;
  nonce: string;
  tokenHash: string;
};

const TOKEN_PATTERN = /^orv_rt_[a-f0-9]{64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX_PATTERN = /^[a-f0-9]{64}$/;

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export async function sha256Hex(value: Uint8Array | string): Promise<string> {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  const digest = await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(token: string, canonical: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(new TextEncoder().encode(token)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, toArrayBuffer(new TextEncoder().encode(canonical)));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeHexEqual(left: string, right: string): boolean {
  if (!HEX_PATTERN.test(left) || !HEX_PATTERN.test(right) || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function canonicalRequest(timestamp: number, nonce: string, method: string, path: string, bodyHash: string): string {
  return [String(timestamp), nonce, method.toUpperCase(), path, bodyHash].join("\n");
}

export async function signRuntimeRequest(
  token: string,
  method: string,
  path: string,
  body: Uint8Array,
  timestamp: number,
  nonce: string,
): Promise<{ timestamp: number; nonce: string; signature: string }> {
  if (!TOKEN_PATTERN.test(token) || !UUID_PATTERN.test(nonce) || !Number.isSafeInteger(timestamp)) {
    throw new Error("invalid-runtime-proof");
  }
  const bodyHash = await sha256Hex(body);
  const canonical = canonicalRequest(timestamp, nonce, method, path, bodyHash);
  return { timestamp, nonce, signature: await hmacSha256Hex(token, canonical) };
}

export async function verifyRuntimeRequest(
  request: Request,
  token: string,
  body: Uint8Array,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<RuntimeProof> {
  if (!TOKEN_PATTERN.test(token)) throw new Error("invalid-runtime-token");
  const timestampText = request.headers.get("x-orvania-timestamp") ?? "";
  const nonce = request.headers.get("x-orvania-nonce") ?? "";
  const signature = request.headers.get("x-orvania-signature") ?? "";
  if (!/^\d{10}$/.test(timestampText) || !UUID_PATTERN.test(nonce) || !HEX_PATTERN.test(signature)) {
    throw new Error("invalid-runtime-proof");
  }
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > 60) {
    throw new Error("stale-runtime-proof");
  }
  const path = new URL(request.url).pathname;
  const bodyHash = await sha256Hex(body);
  const canonical = canonicalRequest(timestamp, nonce, request.method, path, bodyHash);
  const expected = await hmacSha256Hex(token, canonical);
  if (!constantTimeHexEqual(signature, expected)) throw new Error("invalid-runtime-signature");
  return { timestamp, nonce, tokenHash: await sha256Hex(token) };
}
