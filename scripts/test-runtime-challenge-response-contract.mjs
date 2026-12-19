import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const shared = readFileSync("supabase/functions/_shared/runtime-auth.ts", "utf8");
const migration = readFileSync("supabase/migrations/20261219000800_runtime_nonce_protection.sql", "utf8");
for (const marker of [
  "x-orvania-timestamp", "x-orvania-nonce", "x-orvania-signature",
  "crypto.subtle.sign", "HMAC", "SHA-256", "verifyRuntimeRequest",
  "new URL(request.url).pathname", "bodyHash",
]) assert.ok(shared.includes(marker), `Signed runtime authentication is missing: ${marker}`);

for (const marker of [
  "agent_office_runtime_nonces", "agent_office_consume_runtime_nonce",
  "service_role", "expires_at", "revoked_at", "interval '2 minutes'",
]) assert.ok(migration.includes(marker), `Runtime nonce migration is missing: ${marker}`);

for (const path of [
  "supabase/functions/agent-runtime/index.ts",
  "supabase/functions/agent-tool-authorize/index.ts",
  "supabase/functions/agent-drafts/index.ts",
]) {
  const source = readFileSync(path, "utf8");
  assert.ok(source.includes("verifyRuntimeRequest"), `${path} must verify signed requests.`);
  assert.ok(source.includes("agent_office_consume_runtime_nonce"), `${path} must consume a one-use nonce.`);
}
console.log("PASS: Runtime challenge/response anti-replay contract.");
