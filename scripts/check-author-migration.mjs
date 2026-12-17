import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const path = new URL('../supabase/migrations/20261217100000_author_accounts_foundation.sql', import.meta.url);
const sql = await readFile(path, 'utf8');

function functionBody(name) {
  const start = sql.indexOf(`create or replace function public.${name}()`);
  assert.notEqual(start, -1, `Missing function: ${name}`);
  const end = sql.indexOf('revoke all on function public.' + name, start);
  assert.notEqual(end, -1, `Missing revoke block for: ${name}`);
  return sql.slice(start, end);
}

function policyBody(name, nextMarker) {
  const start = sql.indexOf(`create policy "${name}"`);
  assert.notEqual(start, -1, `Missing policy: ${name}`);
  const end = sql.indexOf(nextMarker, start);
  return sql.slice(start, end < 0 ? sql.length : end);
}

for (const name of ['is_orvania_admin', 'is_orvania_account_manager', 'is_active_orvania_author']) {
  const body = functionBody(name);
  assert.ok(body.toLowerCase().includes('security definer'), `${name} must be SECURITY DEFINER`);
  assert.ok(body.includes("set search_path = ''"), `${name} must use an empty search_path`);
  assert.ok(body.includes('as $$') && body.includes('$$;'), `${name} must use paired dollar quotes`);
}

const admin = functionBody('is_orvania_admin');
assert.ok(admin.includes("role in ('admin', 'editor')"), 'Catalogue admin helper must preserve admin/editor roles');

const manager = functionBody('is_orvania_account_manager');
assert.ok(manager.includes("role = 'admin'"), 'Account manager must be admin-only');
assert.ok(!manager.includes("'editor'"), 'Editors must not manage author mappings');

const activeAuthor = functionBody('is_active_orvania_author');
assert.ok(activeAuthor.includes('select exists') && activeAuthor.includes('public.author_accounts'));
assert.ok(activeAuthor.includes("account_status = 'active'"), 'Active-author helper must check active status');

assert.ok(sql.includes('alter table public.author_accounts enable row level security'));
assert.ok(sql.includes('revoke all on table public.author_accounts from public, anon, authenticated'));
assert.ok(sql.includes('grant select, insert, update, delete on public.author_accounts to authenticated'));
assert.ok(!/grant\s+[^;]*\bon\s+public\.author_accounts\s+to\s+(?:public|anon)/i.test(sql),
  'Anonymous/public roles must not receive author_accounts table privileges');
assert.ok(sql.includes('grant execute on function public.is_active_orvania_author() to anon, authenticated'));

const ownMapping = policyBody(
  'Authors can read own account mapping',
  'drop policy if exists "Admins can insert author account mappings"'
);
assert.ok(ownMapping.includes('auth_user_id = (select auth.uid())'));
assert.ok(ownMapping.includes('public.is_orvania_account_manager()'));

for (const [name, marker] of [
  ['Admins can insert author account mappings', 'drop policy if exists "Admins can update author account mappings"'],
  ['Admins can update author account mappings', 'drop policy if exists "Admins can delete author account mappings"'],
  ['Admins can delete author account mappings', '-- Authors may read only the book rows']
]) {
  const body = policyBody(name, marker);
  assert.ok(body.includes('public.is_orvania_account_manager()'), `${name} must be admin-manager gated`);
}

const publicPolicy = policyBody(
  'Public can read published books',
  'drop policy if exists "Authors can read own books"'
);
assert.ok(publicPolicy.includes("status = 'published'"));
assert.ok(publicPolicy.includes('not public.is_active_orvania_author()'));
assert.ok(publicPolicy.includes('public.is_orvania_admin()'));
assert.ok(!publicPolicy.includes('from public.author_accounts'),
  'Public policy must not query private mapping table directly');

const authorBooks = policyBody(
  'Authors can read own books',
  '-- Do not rely on project-wide default privileges'
);
assert.ok(authorBooks.includes('auth_user_id = (select auth.uid())'));
assert.ok(authorBooks.includes('aa.author_id = books.author_id'));
assert.ok(authorBooks.includes("aa.account_status = 'active'"));
assert.ok(!/create policy[^;]*on public\.books\s+for\s+(?:insert|update|delete)/is.test(sql),
  'Migration must not grant authors book write policies');

console.log('Author migration static security checks passed.');
