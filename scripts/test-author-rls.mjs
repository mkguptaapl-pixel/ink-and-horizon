import assert from 'node:assert/strict';

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'ORVANIA_JWT_ADMIN',
  'ORVANIA_JWT_EDITOR',
  'ORVANIA_JWT_AUTHOR_A',
  'ORVANIA_JWT_AUTHOR_B',
  'ORVANIA_JWT_SUSPENDED'
];
for (const key of required) {
  assert.ok(process.env[key], `Missing required environment variable: ${key}`);
}

const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, '');
const anonKey = process.env.SUPABASE_ANON_KEY;

async function getRows(table, token, select) {
  const url = new URL(`/rest/v1/${table}`, baseUrl);
  url.searchParams.set('select', select);
  const response = await fetch(url, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    }
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`GET ${table} failed (${response.status}): ${body}`);
  }
  return JSON.parse(body);
}

async function expectNoTableAccess() {
  const url = new URL('/rest/v1/author_accounts', baseUrl);
  url.searchParams.set('select', 'auth_user_id');
  const response = await fetch(url, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
  });
  assert.ok([401, 403].includes(response.status),
    `Anonymous role unexpectedly accessed author_accounts (HTTP ${response.status})`);
}

function assertOwnOnly(rows, authorId, actor) {
  assert.ok(rows.length > 0, `${actor} fixture must have at least one book`);
  assert.ok(rows.every(row => row.author_id === authorId),
    `${actor} can see another author's book`);
}

async function main() {
  await expectNoTableAccess();

  const tokens = {
    admin: process.env.ORVANIA_JWT_ADMIN,
    editor: process.env.ORVANIA_JWT_EDITOR,
    authorA: process.env.ORVANIA_JWT_AUTHOR_A,
    authorB: process.env.ORVANIA_JWT_AUTHOR_B,
    suspended: process.env.ORVANIA_JWT_SUSPENDED
  };

  const [adminMappings, editorMappings, mappingA, mappingB, suspendedMapping] = await Promise.all([
    getRows('author_accounts', tokens.admin, 'auth_user_id,author_id,account_status'),
    getRows('author_accounts', tokens.editor, 'auth_user_id,author_id,account_status'),
    getRows('author_accounts', tokens.authorA, 'auth_user_id,author_id,account_status'),
    getRows('author_accounts', tokens.authorB, 'auth_user_id,author_id,account_status'),
    getRows('author_accounts', tokens.suspended, 'auth_user_id,author_id,account_status')
  ]);

  assert.ok(adminMappings.length >= 3, 'Admin fixture must see both active authors and the suspended author mapping');
  assert.equal(editorMappings.length, 0, 'Editor must not enumerate author account mappings');
  assert.equal(mappingA.length, 1, 'Author A must see exactly one mapping');
  assert.equal(mappingB.length, 1, 'Author B must see exactly one mapping');
  assert.equal(suspendedMapping.length, 1, 'Suspended author must see only their own mapping');
  assert.equal(mappingA[0].account_status, 'active');
  assert.equal(mappingB[0].account_status, 'active');
  assert.equal(suspendedMapping[0].account_status, 'suspended');
  assert.notEqual(mappingA[0].author_id, mappingB[0].author_id);

  const [anonBooks, booksA, booksB, editorBooks, adminBooks, suspendedBooks] = await Promise.all([
    getRows('books', anonKey, 'id,author_id,status'),
    getRows('books', tokens.authorA, 'id,author_id,status'),
    getRows('books', tokens.authorB, 'id,author_id,status'),
    getRows('books', tokens.editor, 'id,author_id,status'),
    getRows('books', tokens.admin, 'id,author_id,status'),
    getRows('books', tokens.suspended, 'id,author_id,status')
  ]);

  assert.ok(anonBooks.length > 0, 'Anonymous fixture must include published catalogue books');
  assert.ok(anonBooks.every(row => row.status === 'published'), 'Anonymous role must see published books only');
  assertOwnOnly(booksA, mappingA[0].author_id, 'Author A');
  assertOwnOnly(booksB, mappingB[0].author_id, 'Author B');
  assert.ok(booksA.some(row => row.status === 'draft'), 'Author A fixture needs an own draft book');
  assert.ok(booksB.some(row => row.status === 'draft'), 'Author B fixture needs an own draft book');
  assert.ok(editorBooks.length >= booksA.length + booksB.length,
    'Editor must retain catalogue-wide book visibility');
  assert.deepEqual(
    editorBooks.map(row => row.id).sort(),
    adminBooks.map(row => row.id).sort(),
    'Editor and Admin should see the same catalogue rows'
  );
  assert.ok(suspendedBooks.every(row => row.status === 'published'),
    'Suspended author must not retain author-workspace draft access');
  assert.deepEqual(
    suspendedBooks.map(row => row.id).sort(),
    anonBooks.map(row => row.id).sort(),
    'Suspended author should retain only the same public catalogue as an anonymous visitor'
  );

  console.log('Live Supabase read-only RLS checks passed for anon, admin, editor, Author A, Author B and suspended author.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
