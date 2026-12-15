import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./test-supabase-live-integration.mjs', import.meta.url));
const common = {
  SUPABASE_ANON_KEY: 'header.' + Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url') + '.signature',
  AUTHOR_A_EMAIL: 'author-a@example.invalid',
  AUTHOR_A_PASSWORD: 'not-a-real-password',
  AUTHOR_B_EMAIL: 'author-b@example.invalid',
  AUTHOR_B_PASSWORD: 'not-a-real-password',
  ORVANIA_LEGACY_OBJECT_PATH: 'fixtures/legacy-object.txt',
};

function run(env) {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, ...common, ...env },
    timeout: 10_000,
  });
}

// Production project reference must be rejected before any Auth or Storage request.
const production = run({
  ORVANIA_DISPOSABLE_SUPABASE: 'true',
  SUPABASE_URL: 'https://oorbdbpjfzypqhvjimfy.supabase.co',
});
assert.notEqual(production.status, 0, 'Production project URL was not rejected');
assert.match(production.stderr, /Refusing non-disposable or unrecognized Supabase project URL/);

// Service-role JWTs must be rejected before any network activity.
const serviceRolePayload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url');
const serviceRole = run({
  ORVANIA_DISPOSABLE_SUPABASE: 'true',
  SUPABASE_URL: 'https://synthetic-project.supabase.co',
  SUPABASE_ANON_KEY: 'header.' + serviceRolePayload + '.signature',
});
assert.notEqual(serviceRole.status, 0, 'Service-role JWT was not rejected');
assert.match(serviceRole.stderr, /only the anon role is allowed/);

const secretPrefix = run({
  ORVANIA_DISPOSABLE_SUPABASE: 'true',
  SUPABASE_URL: 'https://synthetic-project.supabase.co',
  SUPABASE_ANON_KEY: 'sb_secret_not-a-real-key',
});
assert.notEqual(secretPrefix.status, 0, 'Supabase secret key prefix was not rejected');
assert.match(secretPrefix.stderr, /Refusing secret API key/);

// Missing explicit disposable opt-in must also stop before network activity.
const noOptIn = run({
  ORVANIA_DISPOSABLE_SUPABASE: 'false',
  SUPABASE_URL: 'https://synthetic-project.supabase.co',
});
assert.notEqual(noOptIn.status, 0, 'Harness ran without disposable-environment opt-in');
assert.match(noOptIn.stderr, /set ORVANIA_DISPOSABLE_SUPABASE=true/);

console.log('Live Supabase safety gates passed: production project reference and missing disposable opt-in are rejected before network access.');
