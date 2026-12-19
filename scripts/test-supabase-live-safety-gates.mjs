import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertStorageAccessDenied } from './assert-storage-access-denied.mjs';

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
assert.match(production.stderr, /Refusing: live integration tests are allowed only on ORVANIA-IP-TEST/);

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
 
// Storage checks must distinguish an authorization denial from transport,
// server, missing-status and unexpected-success outcomes.
assert.equal(assertStorageAccessDenied({ statusCode: '400' }, 'Upload policy denial', [400, 403]), 400);
assert.equal(assertStorageAccessDenied({ status: 403 }, 'Upload forbidden', [400, 403]), 403);
assert.throws(
  () => assertStorageAccessDenied({ statusCode: '404' }, 'Missing legacy object', [400, 403]),
  /expected access-denial HTTP status/
);
assert.throws(
  () => assertStorageAccessDenied({ message: 'fetch failed' }, 'Network failure', [400, 403, 404]),
  /no HTTP status/
);
assert.throws(
  () => assertStorageAccessDenied({ status: 500 }, 'Server failure', [400, 403, 404]),
  /expected access-denial HTTP status/
);
assert.throws(
  () => assertStorageAccessDenied(null, 'Unexpected success', [400, 403]),
  /unexpectedly succeeded/
);


const workflow = await readFile(
  new URL('../.github/workflows/supabase-live-integration.yml', import.meta.url),
  'utf8'
);
assert.match(
  workflow,
  /environment:\\s*orvania-disposable-supabase/,
  'Hosted live validation must require the protected disposable Supabase GitHub Environment'
);
for (const secretName of [
  'ORVANIA_TEST_SUPABASE_URL',
  'ORVANIA_TEST_SUPABASE_ANON_KEY',
  'ORVANIA_TEST_AUTHOR_A_EMAIL',
  'ORVANIA_TEST_AUTHOR_A_PASSWORD',
  'ORVANIA_TEST_AUTHOR_B_EMAIL',
  'ORVANIA_TEST_AUTHOR_B_PASSWORD',
  'ORVANIA_TEST_LEGACY_OBJECT_PATH',
]) {
  assert.ok(
    workflow.includes('secrets.' + secretName),
    'Hosted live validation must read environment-scoped ' + secretName
  );
}
assert.doesNotMatch(
  workflow,
  /secrets\\.(?:SUPABASE_URL|SUPABASE_ANON_KEY|AUTHOR_A_EMAIL|AUTHOR_A_PASSWORD|AUTHOR_B_EMAIL|AUTHOR_B_PASSWORD)\\b/,
  'Hosted live validation must not fall back to repository-wide generic secrets'
);

console.log('Live Supabase safety gates passed: production project, missing opt-in, transport failures, unexpected success, and non-policy HTTP errors are rejected.');
