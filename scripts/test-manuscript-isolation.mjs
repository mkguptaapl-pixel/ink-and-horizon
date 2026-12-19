import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { assertStorageAccessDenied } from './assert-storage-access-denied.mjs';

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'AUTHOR_A_EMAIL',
  'AUTHOR_A_PASSWORD',
  'AUTHOR_B_EMAIL',
  'AUTHOR_B_PASSWORD'
];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error('Missing required environment variables:', missing.join(', '));
  process.exit(2);
}
if (process.env.ALLOW_DISPOSABLE_SUPABASE_TESTS !== 'true') {
  console.error('Refusing to run. Set ALLOW_DISPOSABLE_SUPABASE_TESTS=true only for a disposable, non-production Supabase project.');
  process.exit(2);
}

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const makeClient = () => createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});
const authorA = makeClient();
const authorB = makeClient();
const anonymous = makeClient();

async function signIn(client, email, password, label) {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error, label + ' sign-in failed');
  assert.ok(data.user?.id, label + ' user id missing');
  return data.user.id;
}
async function readAuthorMapping(client, userId, label) {
  const { data, error } = await client
    .from('author_accounts')
    .select('author_id,account_status')
    .eq('auth_user_id', userId)
    .maybeSingle();
  assert.ifError(error, label + ' author mapping lookup failed');
  assert.equal(data?.account_status, 'active', label + ' account must be active');
  assert.ok(data?.author_id, label + ' author mapping missing');
  return data.author_id;
}
function report(name) {
  console.log('PASS:', name);
}

const userA = await signIn(authorA, process.env.AUTHOR_A_EMAIL, process.env.AUTHOR_A_PASSWORD, 'Author A');
const userB = await signIn(authorB, process.env.AUTHOR_B_EMAIL, process.env.AUTHOR_B_PASSWORD, 'Author B');
assert.notEqual(userA, userB, 'The test requires two different Supabase users');
const authorIdA = await readAuthorMapping(authorA, userA, 'Author A');
const authorIdB = await readAuthorMapping(authorB, userB, 'Author B');
assert.notEqual(authorIdA, authorIdB, 'The test requires two different author profiles');
report('two distinct active author mappings');

const marker = randomUUID();
const { data: project, error: createError } = await authorA
  .from('manuscript_projects')
  .insert({ author_id: authorIdA, title: 'Isolation test ' + marker, language: 'English', genre: 'Test' })
  .select('id,author_id,title')
  .single();
assert.ifError(createError, 'Author A project creation failed');
assert.equal(project.author_id, authorIdA);
report('author A can create a project under their own mapping');

const { data: ownRows, error: ownReadError } = await authorA
  .from('manuscript_projects').select('id').eq('id', project.id);
assert.ifError(ownReadError);
assert.equal(ownRows.length, 1, 'Author A should read their own project');
report('author A can read their own project');

const { error: descriptiveUpdateError } = await authorA
  .from('manuscript_projects')
  .update({ genre: 'Updated test genre' })
  .eq('id', project.id);
assert.ifError(descriptiveUpdateError, 'Author A descriptive project update failed');
const { error: statusUpdateError } = await authorA
  .from('manuscript_projects')
  .update({ status: 'submitted' })
  .eq('id', project.id);
assert.ok(statusUpdateError, 'Author A must not change workflow status directly');
report('author A can edit descriptive fields but cannot change workflow status');
const { error: ownershipUpdateError } = await authorA
  .from('manuscript_projects')
  .update({ author_id: authorIdB })
  .eq('id', project.id);
assert.ok(ownershipUpdateError, 'Author A must not change project ownership');
report('project ownership cannot be reassigned by an author');

const { data: foreignRows, error: foreignReadError } = await authorB
  .from('manuscript_projects').select('id').eq('id', project.id);
assert.ifError(foreignReadError);
assert.equal(foreignRows.length, 0, 'Author B must not read author A project');
report('author B cannot read author A project');

const { data: anonymousProjects, error: anonymousReadError } = await anonymous
  .from('manuscript_projects').select('id').eq('id', project.id);
assert.ok(anonymousReadError || anonymousProjects?.length === 0, 'Anonymous users must not read private projects');
report('anonymous users cannot read private manuscript projects');

const { data: forgedProject, error: forgedError } = await authorB
  .from('manuscript_projects')
  .insert({ author_id: authorIdA, title: 'Forged ownership ' + marker, language: 'English' })
  .select('id');
assert.ok(forgedError || !forgedProject?.length, 'Author B must not create a project under author A mapping');
report('author B cannot create a project under author A mapping');

// Browser Authors must not manufacture manuscript-version metadata.
const versionId = randomUUID();
const versionPayload = {
  id: versionId,
  project_id: project.id,
  version_number: 1,
  storage_path: userA + '/' + project.id + '/' + versionId + '/original.txt',
  original_filename: 'forged-test.txt',
  media_type: 'text/plain',
  byte_size: 32,
  uploaded_by: userA
};
for (const [client, uploaderId, label] of [
  [authorA, userA, 'Author A'],
  [authorB, userB, 'Author B cross-author']
]) {
  const { data: attemptedRows, error: versionInsertError } = await client
    .from('manuscript_versions')
    .insert({ ...versionPayload, id: randomUUID(), uploaded_by: uploaderId })
    .select('id');
  assert.ok(versionInsertError, label + ' must not create manuscript version metadata');
  assert.ok(
    versionInsertError.code === '42501' ||
      [401, 403].includes(Number(versionInsertError.status ?? versionInsertError.statusCode)),
    label + ' metadata insert was rejected for an unexpected reason'
  );
  assert.equal(attemptedRows, null, label + ' metadata insert must not return rows');
}
report('browser authors cannot create manuscript version metadata');

const { data: ownVersions, error: ownVersionsError } = await authorA
  .from('manuscript_versions').select('id').eq('project_id', project.id);
assert.ifError(ownVersionsError);
assert.deepEqual(ownVersions, [], 'No version rows should exist before trusted quarantine processing');
report('author A can query own version metadata without creating rows');

async function expectStorageUploadDenied(client, label) {
  const objectName = 'integration-test/' + randomUUID() + '/original.txt';
  const { data, error } = await client.storage.from('orvania-manuscripts')
    .upload(objectName, new Blob(['ORVANIA disposable integration test'], { type: 'text/plain' }), {
      contentType: 'text/plain',
      upsert: false
    });
  assertStorageAccessDenied(error, label + ' legacy-bucket upload', [400, 403]);
  assert.equal(data, null, label + ' upload should not return an object');
}
await expectStorageUploadDenied(authorA, 'Authenticated author');
await expectStorageUploadDenied(anonymous, 'Anonymous client');
report('legacy browser Storage uploads are blocked');

const { data: foreignVersions, error: foreignVersionsError } = await authorB
  .from('manuscript_versions').select('id').eq('project_id', project.id);
assert.ifError(foreignVersionsError);
assert.equal(foreignVersions.length, 0, 'Author B must not read author A version metadata');
report('author B cannot read author A version metadata');

console.log('\nIsolation checks passed. The synthetic test project is intentionally retained for audit in this disposable environment.');
console.log('Remove this disposable Supabase project after reviewing its test results.');
