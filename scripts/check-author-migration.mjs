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

for (const name of ['is_orvania_admin', 'is_orvania_account_manager', 'is_active_orvania_author']) {
  const body = functionBody(name);
  assert.ok(body.toLowerCase().includes('security definer'), `${name} must be SECURITY DEFINER`);
  assert.ok(body.includes("set search_path = ''"), `${name} must use an empty search_path`);
  assert.ok(body.includes('as $$') && body.includes('$$;'), `${name} must use paired dollar quotes`);
}

const activeAuthor = functionBody('is_active_orvania_author');
assert.ok(activeAuthor.includes('select exists') && activeAuthor.includes('public.author_accounts') && activeAuthor.includes("account_status = 'active'"), 'Active-author helper must check the active mapping');
assert.ok(sql.includes('alter table public.author_accounts enable row level security'));
assert.ok(sql.includes('revoke all on table public.author_accounts from public, anon, authenticated'));
assert.ok(sql.includes('grant select, insert, update, delete on table public.author_accounts to authenticated'));
assert.ok(sql.includes('grant execute on function public.is_active_orvania_author() to anon, authenticated'));
assert.ok(sql.includes("role = 'admin'"), 'Account manager must be admin-only');

const publicPolicyStart = sql.indexOf('create policy "Public can read published books"');
const authorPolicyStart = sql.indexOf('create policy "Authors can read own books"');
assert.ok(publicPolicyStart >= 0 && authorPolicyStart > publicPolicyStart, 'Expected public and author book policies');
const publicPolicy = sql.slice(publicPolicyStart, authorPolicyStart);
assert.ok(publicPolicy.includes('not public.is_active_orvania_author()'));
assert.ok(!publicPolicy.includes('from public.author_accounts'), 'Public policy must not query private mapping table directly');

console.log('Author migration static security checks passed.');
