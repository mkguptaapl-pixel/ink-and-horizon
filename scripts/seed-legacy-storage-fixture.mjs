import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const required = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'ORVANIA_DISPOSABLE_SUPABASE',
  'ORVANIA_LEGACY_OBJECT_PATH',
];
for (const name of required) {
  if (!process.env[name]) throw new Error('Missing required environment variable: ' + name);
}

if (process.env.ORVANIA_DISPOSABLE_SUPABASE !== 'true') {
  throw new Error('Refusing to run: set ORVANIA_DISPOSABLE_SUPABASE=true only for a disposable test project.');
}

const url = new URL(process.env.SUPABASE_URL);
const projectRef = url.hostname.split('.')[0];
if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co') ||
    projectRef !== 'amxedgyomoyylifblzxv') {
  throw new Error('Refusing: fixture seeding is allowed only on ORVANIA-IP-TEST (amxedgyomoyylifblzxv).');
}

const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (key.startsWith('sb_secret_')) {
  // Current Supabase secret API keys are accepted only by this trusted local seeding helper.
} else {
  const parts = key.split('.');
  if (parts.length !== 3) {
    throw new Error('Use a Supabase secret key or legacy service_role JWT in this local-only helper.');
  }
  let claims;
  try {
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    throw new Error('Could not inspect privileged key role; refusing to continue.');
  }
  if (claims.role !== 'service_role') {
    throw new Error('Refusing key without the service_role claim.');
  }
}

const objectPath = process.env.ORVANIA_LEGACY_OBJECT_PATH;
if (!objectPath.startsWith('integration-test/') ||
    objectPath.startsWith('/') ||
    objectPath.includes('\\') ||
    objectPath.split('/').some((part) => part === '..' || part === '.' || part.length === 0) ||
    !objectPath.endsWith('.txt')) {
  throw new Error('Use a simple .txt path under integration-test/; path traversal is not allowed.');
}

const fixture = 'ORVANIA disposable Storage authorization test fixture. No personal or manuscript data.';
const admin = createClient(url.origin, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: uploaded, error: uploadError } = await admin.storage
  .from('orvania-manuscripts')
  .upload(objectPath, new Blob([fixture], { type: 'text/plain' }), {
    contentType: 'text/plain',
    upsert: false,
  });

assert.ifError(uploadError, 'Could not seed the legacy Storage test fixture; existing objects are never overwritten.');
assert.equal(uploaded?.path, objectPath, 'Storage API returned an unexpected object path.');

const { data: downloaded, error: verifyError } = await admin.storage
  .from('orvania-manuscripts')
  .download(objectPath);
assert.ifError(verifyError, 'Privileged verification download failed.');
assert.equal(await downloaded.text(), fixture, 'Stored fixture content did not match the expected harmless test text.');

console.log('Verified real disposable Storage fixture at: ' + objectPath);
console.log('The object was created through the trusted Storage API and was not overwritten or deleted.');
console.log('Remove SUPABASE_SERVICE_ROLE_KEY from this PowerShell session before running the anon-key integration harness.');
