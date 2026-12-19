import assert from 'node:assert/strict';

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'ORVANIA_TEST_ADMIN_EMAIL',
  'ORVANIA_TEST_ADMIN_PASSWORD',
  'ORVANIA_TEST_EDITOR_EMAIL',
  'ORVANIA_TEST_EDITOR_PASSWORD',
  'ORVANIA_TEST_AUTHOR_A_EMAIL',
  'ORVANIA_TEST_AUTHOR_A_PASSWORD',
  'ORVANIA_TEST_AUTHOR_B_EMAIL',
  'ORVANIA_TEST_AUTHOR_B_PASSWORD',
  'ORVANIA_TEST_SUSPENDED_EMAIL',
  'ORVANIA_TEST_SUSPENDED_PASSWORD'
];
for (const key of required) {
  assert.ok(process.env[key], `Missing required environment variable: ${key}`);
}

const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, '');
const anonKey = process.env.SUPABASE_ANON_KEY;

async function signIn(label, email, password) {
  const response = await fetch(
    new URL('/auth/v1/token?grant_type=password', baseUrl),
    {
      method: 'POST',
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ email, password })
    }
  );
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Auth sign-in failed for ${label} (HTTP ${response.status}): ${body}`);
  }
  const data = JSON.parse(body);
  assert.ok(data.access_token, `Auth sign-in for ${label} returned no access token`);
  return data.access_token;
}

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

function assertOwnOrPublished(rows, authorId, actor) {
  assert.ok(rows.length > 0, `${actor} fixture must have at least one book`);
  assert.ok(rows.every(row => row.author_id === authorId || row.status === 'published'),
    `${actor} can see another author's private book`);
  assert.ok(rows.some(row => row.author_id === authorId),
    `${actor} cannot see their own book`);
}

async function main() {
  await expectNoTableAccess();

  // Obtain short-lived JWTs at runtime; never store JWTs as long-lived GitHub secrets.
  const [adminToken, editorToken, authorAToken, authorBToken, suspendedToken] = await Promise.all([
    signIn('Admin', process.env.ORVANIA_TEST_ADMIN_EMAIL, process.env.ORVANIA_TEST_ADMIN_PASSWORD),
    signIn('Editor', process.env.ORVANIA_TEST_EDITOR_EMAIL, process.env.ORVANIA_TEST_EDITOR_PASSWORD),
    signIn('Author A', process.env.ORVANIA_TEST_AUTHOR_A_EMAIL, process.env.ORVANIA_TEST_AUTHOR_A_PASSWORD),
    signIn('Author B', process.env.ORVANIA_TEST_AUTHOR_B_EMAIL, process.env.ORVANIA_TEST_AUTHOR_B_PASSWORD),
    signIn('Suspended Author', process.env.ORVANIA_TEST_SUSPENDED_EMAIL, process.env.ORVANIA_TEST_SUSPENDED_PASSWORD)
  ]);
  const tokens = {
    admin: adminToken,
    editor: editorToken,
    authorA: authorAToken,
    authorB: authorBToken,
    suspended: suspendedToken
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
  assertOwnOrPublished(booksA, mappingA[0].author_id, 'Author A');
  assertOwnOrPublished(booksB, mappingB[0].author_id, 'Author B');
  assert.ok(booksA.some(row => row.status === 'draft'), 'Author A fixture needs an own draft book');
  assert.ok(booksB.some(row => row.status === 'draft'), 'Author B fixture needs an own draft book');
  assert.ok(editorBooks.some(row => row.status === 'draft'),
    'Editor must retain staff access to private book records');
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
