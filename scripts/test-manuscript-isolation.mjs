import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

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

const versionId = randomUUID();
const objectPath = userA + '/' + project.id + '/' + versionId + '/original.txt';
const payload = Buffer.from('ORVANIA disposable manuscript storage isolation test.\n');
const { error: uploadError } = await authorA.storage
  .from('orvania-manuscripts')
  .upload(objectPath, payload, { contentType: 'text/plain', upsert: false });
assert.ifError(uploadError, 'Author A upload to own project failed');
report('author A can upload a permitted test object to own project');

// Storage reads must remain blocked until the matching immutable version row exists.
const { data: preMetadataDownload, error: preMetadataDownloadError } = await authorA.storage
  .from('orvania-manuscripts')
  .download(objectPath);
assert.ok(preMetadataDownloadError || !preMetadataDownload, 'An object without version metadata must not be downloadable');
report('object download is blocked until matching version metadata exists');

const { data: version, error: versionError } = await authorA
  .from('manuscript_versions')
  .insert({
    id: versionId,
    project_id: project.id,
    version_number: 1,
    storage_path: objectPath,
    original_filename: 'isolation-test.txt',
    media_type: 'text/plain',
    byte_size: payload.byteLength,
    uploaded_by: userA
  })
  .select('id')
  .single();
assert.ifError(versionError, 'Author A version metadata insert failed');
assert.equal(version.id, versionId);
report('author A can append version metadata for own project');

const { data: ownDownload, error: ownDownloadError } = await authorA.storage
  .from('orvania-manuscripts')
  .download(objectPath);
assert.ifError(ownDownloadError, 'Author A should download their own versioned object');
assert.ok(ownDownload, 'Author A own versioned object should be available');
report('author A can download own object after version metadata is recorded');

const { error: versionUpdateError } = await authorA
  .from('manuscript_versions')
  .update({ original_filename: 'changed.txt' })
  .eq('id', versionId);
assert.ok(versionUpdateError, 'Author A must not update an existing version');
const { error: versionDeleteError } = await authorA
  .from('manuscript_versions')
  .delete()
  .eq('id', versionId);
assert.ok(versionDeleteError, 'Author A must not delete an existing version');
report('manuscript version metadata is append-only for authors');

const { data: foreignDownload, error: foreignDownloadError } = await authorB.storage
  .from('orvania-manuscripts')
  .download(objectPath);
assert.ok(foreignDownloadError || !foreignDownload, 'Author B must not download author A object');
report('author B cannot download author A object');

const { data: anonymousDownload, error: anonymousDownloadError } = await anonymous.storage
  .from('orvania-manuscripts')
  .download(objectPath);
assert.ok(anonymousDownloadError || !anonymousDownload, 'Anonymous users must not download private manuscript objects');
report('anonymous users cannot download private manuscript objects');

const forgedVersionId = randomUUID();
const forgedPath = userB + '/' + project.id + '/' + forgedVersionId + '/original.txt';
const { error: foreignUploadError } = await authorB.storage
  .from('orvania-manuscripts')
  .upload(forgedPath, payload, { contentType: 'text/plain', upsert: false });
assert.ok(foreignUploadError, 'Author B must not upload into author A project');
report('author B cannot upload into author A project');

const { data: foreignVersions, error: foreignVersionsError } = await authorB
  .from('manuscript_versions').select('id').eq('project_id', project.id);
assert.ifError(foreignVersionsError);
assert.equal(foreignVersions.length, 0, 'Author B must not read author A version metadata');
report('author B cannot read author A version metadata');

console.log('\nIsolation checks passed. Test project and object are intentionally retained for audit in this disposable environment.');
console.log('Remove this disposable Supabase project after reviewing its test results.');
