import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { assertStorageAccessDenied } from './assert-storage-access-denied.mjs';

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'ORVANIA_DISPOSABLE_SUPABASE',
  'AUTHOR_A_EMAIL',
  'AUTHOR_A_PASSWORD',
  'AUTHOR_B_EMAIL',
  'AUTHOR_B_PASSWORD',
  'EDITOR_EMAIL',
  'EDITOR_PASSWORD',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'ORVANIA_LEGACY_OBJECT_PATH',
];
for (const name of required) {
  if (!process.env[name]) throw new Error('Missing required environment variable: ' + name);
}
if (process.env.SUPABASE_ANON_KEY.startsWith('sb_secret_')) {
  throw new Error('Refusing secret API key: use only a Supabase publishable or legacy anon key.');
}
if (process.env.SUPABASE_ANON_KEY.startsWith('sb_publishable_')) {
  // Supabase publishable keys are explicitly intended for untrusted client use.
} else {
  const keyParts = process.env.SUPABASE_ANON_KEY.split('.');
  if (keyParts.length !== 3) {
    throw new Error('Unrecognized API key format: use only a Supabase publishable or legacy anon key.');
  }
  let claims;
  try {
    claims = JSON.parse(Buffer.from(keyParts[1], 'base64url').toString('utf8'));
  } catch {
    throw new Error('Could not inspect API key role; refusing to continue.');
  }
  if (claims.role !== 'anon') {
    throw new Error('Refusing API key with role "' + String(claims.role) + '": only the anon role is allowed.');
  }
}

if (process.env.ORVANIA_DISPOSABLE_SUPABASE !== 'true') {
  throw new Error('Refusing to run: set ORVANIA_DISPOSABLE_SUPABASE=true only for a disposable test project.');
}

const url = new URL(process.env.SUPABASE_URL);
const projectRef = url.hostname.split('.')[0];
if (!url.hostname.endsWith('.supabase.co') || projectRef === 'oorbdbpjfzypqhvjimfy') {
  throw new Error('Refusing non-disposable or unrecognized Supabase project URL.');
}
const identityEmails = [process.env.AUTHOR_A_EMAIL, process.env.AUTHOR_B_EMAIL, process.env.EDITOR_EMAIL, process.env.ADMIN_EMAIL]
  .map((email) => email.toLowerCase());
assert.equal(new Set(identityEmails).size, 4, 'Author A, Author B, Editor and Admin must be separate test accounts.');

const anon = createClient(url.origin, process.env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const authorA = createClient(url.origin, process.env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const authorB = createClient(url.origin, process.env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const editor = createClient(url.origin, process.env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const admin = createClient(url.origin, process.env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function signIn(client, email, password, label) {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error, label + ' sign-in failed');
  assert.ok(data.user?.id, label + ' did not return an authenticated user');
  return data.user.id;
}
async function assertStaffRole(client, userId, expectedRole) {
  const { data, error } = await client.from('admin_users')
    .select('role').eq('user_id', userId).single();
  assert.ifError(error, expectedRole + ' staff grant lookup failed');
  assert.equal(data.role, expectedRole, 'Staff identity has the wrong role');
}
function assertRlsDeleteDenied(result, label) {
  if (result.error) {
    const status = Number(result.error.status ?? result.error.statusCode);
    assert.ok(result.error.code === '42501' || [401, 403].includes(status),
      label + ' returned an unexpected error instead of an RLS denial');
    return;
  }
  assert.deepEqual(result.data, [], label + ' unexpectedly deleted a protected row');
}
async function activeAuthorId(client, userId, label) {
  const { data, error } = await client.from('author_accounts')
    .select('author_id,account_status').eq('auth_user_id', userId).maybeSingle();
  assert.ifError(error, label + ' account mapping lookup failed');
  assert.ok(data, label + ' has no author_accounts mapping');
  assert.equal(data.account_status, 'active', label + ' mapping is not active');
  return data.author_id;
}
async function expectStorageUploadDenied(client, label) {
  const objectName = 'integration-test/' + randomUUID() + '/original.txt';
  const { data, error } = await client.storage.from('orvania-manuscripts')
    .upload(objectName, new Blob(['ORVANIA disposable integration test']), {
      contentType: 'text/plain',
      upsert: false,
    });
  assertStorageAccessDenied(error, label + ' legacy-bucket upload', [400, 403]);
  assert.equal(data, null, label + ' upload should not return an object');
}

const userA = await signIn(authorA, process.env.AUTHOR_A_EMAIL, process.env.AUTHOR_A_PASSWORD, 'Author A');
const userB = await signIn(authorB, process.env.AUTHOR_B_EMAIL, process.env.AUTHOR_B_PASSWORD, 'Author B');
const userEditor = await signIn(editor, process.env.EDITOR_EMAIL, process.env.EDITOR_PASSWORD, 'Editor');
const userAdmin = await signIn(admin, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'Admin');
assert.equal(new Set([userA, userB, userEditor, userAdmin]).size, 4,
  'Author A, Author B, Editor and Admin must resolve to four separate Auth users.');
await assertStaffRole(editor, userEditor, 'editor');
await assertStaffRole(admin, userAdmin, 'admin');
const authorIdA = await activeAuthorId(authorA, userA, 'Author A');
const authorIdB = await activeAuthorId(authorB, userB, 'Author B');
assert.notEqual(authorIdA, authorIdB, 'Test accounts must map to different author profiles');

// Create private draft catalogue rows through Admin, then test real PostgREST
// visibility for both authors (including guessed cross-owner row IDs).
let privateBookAId;
let privateBookBId;
try {
  const { data: privateBookA, error: privateBookAError } = await admin.from('books')
    .insert({ title: 'ORVANIA PRIVATE A ' + randomUUID(), author_id: authorIdA, status: 'draft' })
    .select('id').single();
  assert.ifError(privateBookAError, 'Admin could not create Author A private test book');
  privateBookAId = privateBookA.id;
  const { data: privateBookB, error: privateBookBError } = await admin.from('books')
    .insert({ title: 'ORVANIA PRIVATE B ' + randomUUID(), author_id: authorIdB, status: 'draft' })
    .select('id').single();
  assert.ifError(privateBookBError, 'Admin could not create Author B private test book');
  privateBookBId = privateBookB.id;

  const { data: booksSeenByA, error: booksSeenByAError } = await authorA.from('books')
    .select('id').in('id', [privateBookAId, privateBookBId]);
  assert.ifError(booksSeenByAError, 'Author A private book query failed');
  assert.deepEqual(booksSeenByA.map((row) => row.id), [privateBookAId],
    'Author A must see only Author A private book, not Author B book');

  const { data: booksSeenByB, error: booksSeenByBError } = await authorB.from('books')
    .select('id').in('id', [privateBookAId, privateBookBId]);
  assert.ifError(booksSeenByBError, 'Author B private book query failed');
  assert.deepEqual(booksSeenByB.map((row) => row.id), [privateBookBId],
    'Author B must see only Author B private book, not Author A book');

  const { data: guessedBookB, error: guessedBookBError } = await authorA.from('books')
    .select('id').eq('id', privateBookBId).maybeSingle();
  assert.ifError(guessedBookBError, 'Author A guessed-ID book query failed');
  assert.equal(guessedBookB, null, 'Author A can access Author B private book by guessed ID');
} finally {
  if (privateBookAId) await admin.from('books').delete().eq('id', privateBookAId);
  if (privateBookBId) await admin.from('books').delete().eq('id', privateBookBId);
}

// The Editor role must not enumerate or provision author mappings; Admin can manage them.
const { data: editorMappings, error: editorMappingsError } = await editor.from('author_accounts')
  .select('auth_user_id');
assert.ifError(editorMappingsError, 'Editor mapping query failed unexpectedly');
assert.deepEqual(editorMappings, [], 'Editor can enumerate private author mappings');
const { data: adminMappings, error: adminMappingsError } = await admin.from('author_accounts')
  .select('auth_user_id');
assert.ifError(adminMappingsError, 'Admin mapping query failed');
assert.ok(adminMappings.length >= 2, 'Admin cannot view all synthetic author mappings');
const { error: editorProvisionError } = await editor.from('author_accounts').insert({
  auth_user_id: userEditor,
  author_id: authorIdA,
  account_status: 'active',
});
assert.ok(editorProvisionError, 'Editor unexpectedly provisioned an author mapping');
assert.ok(editorProvisionError.code === '42501' || [401, 403].includes(Number(editorProvisionError.status ?? editorProvisionError.statusCode)),
  'Editor mapping insert failed for a reason other than an authorization denial');
const { data: editorMappingAfter, error: editorMappingAfterError } = await admin.from('author_accounts')
  .select('id').eq('auth_user_id', userEditor).maybeSingle();
assert.ifError(editorMappingAfterError, 'Admin could not verify Editor mapping state');
assert.equal(editorMappingAfter, null, 'Editor mapping was created despite the denial test');

// An author must not be able to reassign their identity mapping to another
// author profile or change their own account status. RLS should affect zero rows.
for (const [field, attemptedValue] of [
  ['author_id', authorIdB],
  ['account_status', 'suspended'],
]) {
  const { data: changed, error: changeError } = await authorA.from('author_accounts')
    .update({ [field]: attemptedValue })
    .eq('auth_user_id', userA)
    .select('auth_user_id');
  assert.ifError(changeError, 'Author A mapping self-update request failed unexpectedly');
  assert.deepEqual(changed, [], 'Author A unexpectedly changed own ' + field);
}
const { data: unchangedMapping, error: unchangedError } = await authorA.from('author_accounts')
  .select('author_id,account_status').eq('auth_user_id', userA).single();
assert.ifError(unchangedError, 'Author A mapping could not be re-read after denied self-update');
assert.equal(unchangedMapping.author_id, authorIdA, 'Author A mapping author_id was modified');
assert.equal(unchangedMapping.account_status, 'active', 'Author A account_status was modified');

// Author A creates a project; the database, not the browser, generates its UUID.
const marker = 'ORVANIA LIVE ISOLATION ' + randomUUID();
const { data: created, error: createError } = await authorA.from('manuscript_projects')
  .insert({ author_id: authorIdA, title: marker })
  .select('id,title,author_id')
  .single();
assert.ifError(createError, 'Author A could not create an owned manuscript project');
assert.ok(created?.id, 'Project UUID was not generated by the database');
assert.equal(created.author_id, authorIdA);

// Author A can read its own project.
const { data: own, error: ownError } = await authorA.from('manuscript_projects')
  .select('id').eq('id', created.id).maybeSingle();
assert.ifError(ownError, 'Author A own-project read failed');
assert.equal(own?.id, created.id, 'Author A cannot read its own project');

// Author B and anonymous clients cannot see Author A's project.
const { data: cross, error: crossError } = await authorB.from('manuscript_projects')
  .select('id').eq('id', created.id).maybeSingle();
assert.ifError(crossError, 'Author B cross-owner query returned an unexpected API error');
assert.equal(cross, null, 'Author B can see Author A project');
const { data: anonymous, error: anonymousError } = await anon.from('manuscript_projects')
  .select('id').eq('id', created.id).maybeSingle();
assert.ok(anonymousError || anonymous === null, 'Anonymous client can see an author project');

// Author B cannot create a project under Author A's author profile.
const { error: crossInsertError } = await authorB.from('manuscript_projects')
  .insert({ author_id: authorIdA, title: 'FORBIDDEN cross-owner project ' + randomUUID() });
assert.ok(crossInsertError, 'Author B unexpectedly created a project under Author A');

// Browser Authors must never manufacture manuscript-version metadata.
// Version rows are created only by a trusted quarantine/scan service after
// validating the actual object; the current client upload workflow is disabled.
for (const [client, ownerUserId, ownerProjectId, label] of [
  [authorA, userA, created.id, 'Author A'],
  [authorB, userB, created.id, 'Author B cross-owner'],
]) {
  const { data: attemptedRows, error: versionInsertError } = await client
    .from('manuscript_versions')
    .insert({
      id: randomUUID(),
      project_id: ownerProjectId,
      version_number: 1,
      storage_path: ownerUserId + '/' + ownerProjectId + '/' + randomUUID() + '/original.txt',
      original_filename: 'forged-test.txt',
      media_type: 'text/plain',
      byte_size: 32,
      uploaded_by: ownerUserId,
    })
    .select('id');
  assert.ok(versionInsertError, label + ' unexpectedly inserted manuscript version metadata');
  assert.ok(
    versionInsertError.code === '42501' || [401, 403].includes(Number(versionInsertError.status ?? versionInsertError.statusCode)),
    label + ' metadata insert was rejected for an unexpected reason',
  );
  assert.deepEqual(attemptedRows, null, label + ' metadata insert must not return rows');
}
const { data: ownVersionRows, error: ownVersionReadError } = await authorA
  .from('manuscript_versions').select('id').eq('project_id', created.id);
assert.ifError(ownVersionReadError, 'Author A own version metadata read failed');
assert.deepEqual(ownVersionRows, [], 'Author A should see no version rows before trusted processing');
const { data: crossVersionRows, error: crossVersionReadError } = await authorB
  .from('manuscript_versions').select('id').eq('project_id', created.id);
assert.ifError(crossVersionReadError, 'Author B cross-owner version metadata read failed');
assert.deepEqual(crossVersionRows, [], 'Author B must not see Author A version metadata');

// The old direct browser Storage path must remain blocked for both roles.
await expectStorageUploadDenied(authorA, 'Authenticated author');
await expectStorageUploadDenied(anon, 'Anonymous client');

// This object must be seeded through trusted SQL before running the test.
// Requiring a known existing object prevents a missing-object 404 from being
// mistaken for successful legacy-bucket access denial.
for (const [client, label] of [[authorA, 'Authenticated author'], [anon, 'Anonymous client']]) {
  const { data, error } = await client.storage.from('orvania-manuscripts')
    .download(process.env.ORVANIA_LEGACY_OBJECT_PATH);
  assertStorageAccessDenied(error, label + ' legacy-object download', [400, 403, 404]);
  assert.equal(data, null, label + ' download should not return an object');
}

// Exercise Editor's intended catalogue update access while proving that DELETE remains Admin-only.
let qaAuthorId;
let qaBookId;
try {
  const { data: qaAuthor, error: qaAuthorError } = await admin.from('authors')
    .insert({ name: 'ORVANIA QA DELETE ' + randomUUID(), bio: null, is_public: false })
    .select('id').single();
  assert.ifError(qaAuthorError, 'Admin could not create temporary QA author');
  qaAuthorId = qaAuthor.id;
  const { data: qaBook, error: qaBookError } = await admin.from('books')
    .insert({ title: 'ORVANIA QA DELETE ' + randomUUID(), author_id: qaAuthorId, status: 'draft' })
    .select('id').single();
  assert.ifError(qaBookError, 'Admin could not create temporary QA book');
  qaBookId = qaBook.id;

  const { data: editorAuthorUpdate, error: editorAuthorUpdateError } = await editor.from('authors')
    .update({ bio: 'Editor update allowed in disposable test' }).eq('id', qaAuthorId).select('id');
  assert.ifError(editorAuthorUpdateError, 'Editor author UPDATE failed');
  assert.deepEqual(editorAuthorUpdate, [{ id: qaAuthorId }], 'Editor author UPDATE was not applied');
  const { data: editorBookUpdate, error: editorBookUpdateError } = await editor.from('books')
    .update({ genre: 'Editor update allowed in disposable test' }).eq('id', qaBookId).select('id');
  assert.ifError(editorBookUpdateError, 'Editor book UPDATE failed');
  assert.deepEqual(editorBookUpdate, [{ id: qaBookId }], 'Editor book UPDATE was not applied');

  const editorBookDelete = await editor.from('books').delete().eq('id', qaBookId).select('id');
  assertRlsDeleteDenied(editorBookDelete, 'Editor DELETE on Books');
  const editorAuthorDelete = await editor.from('authors').delete().eq('id', qaAuthorId).select('id');
  assertRlsDeleteDenied(editorAuthorDelete, 'Editor DELETE on Authors');

  const { data: bookStillExists, error: bookStillExistsError } = await admin.from('books')
    .select('id').eq('id', qaBookId).maybeSingle();
  assert.ifError(bookStillExistsError, 'Admin could not verify the Editor DELETE result for Books');
  assert.equal(bookStillExists?.id, qaBookId, 'Editor deleted a protected Book row');
  const { data: authorStillExists, error: authorStillExistsError } = await admin.from('authors')
    .select('id').eq('id', qaAuthorId).maybeSingle();
  assert.ifError(authorStillExistsError, 'Admin could not verify the Editor DELETE result for Authors');
  assert.equal(authorStillExists?.id, qaAuthorId, 'Editor deleted a protected Author row');

  const { data: adminBookDelete, error: adminBookDeleteError } = await admin.from('books')
    .delete().eq('id', qaBookId).select('id');
  assert.ifError(adminBookDeleteError, 'Admin DELETE on Books failed');
  assert.deepEqual(adminBookDelete, [{ id: qaBookId }], 'Admin could not delete its temporary QA Book');
  qaBookId = null;
  const { data: adminAuthorDelete, error: adminAuthorDeleteError } = await admin.from('authors')
    .delete().eq('id', qaAuthorId).select('id');
  assert.ifError(adminAuthorDeleteError, 'Admin DELETE on Authors failed');
  assert.deepEqual(adminAuthorDelete, [{ id: qaAuthorId }], 'Admin could not delete its temporary QA Author');
  qaAuthorId = null;
} finally {
  if (qaBookId) await admin.from('books').delete().eq('id', qaBookId);
  if (qaAuthorId) await admin.from('authors').delete().eq('id', qaAuthorId);
}

console.log('Live disposable Supabase checks passed: Author A/B isolation, anonymous denial, Editor mapping and DELETE denial, Editor catalogue UPDATE, Admin mapping access and DELETE, and legacy Storage upload denial.');
console.log('A test project row was intentionally retained for audit: ' + created.id);
