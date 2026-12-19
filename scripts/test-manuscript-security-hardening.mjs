import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const authorAccounts = await readFile(
  new URL('../supabase/migrations/20261215_author_accounts_foundation.sql', import.meta.url),
  'utf8'
);
assert.match(
  authorAccounts,
  /security definer[\s\S]*?set search_path\s*=\s*''/i,
  'The SECURITY DEFINER account-manager function must pin an empty search_path'
);
assert.match(authorAccounts, /public\.admin_users/i, 'Admin table reference must be schema-qualified');
assert.match(authorAccounts, /auth\.uid\(\)/i, 'Auth identity reference must remain explicit');

const manuscriptStorage = await readFile(
  new URL('../supabase/migrations/20261215_manuscript_storage_foundation.sql', import.meta.url),
  'utf8'
);
assert.match(
  manuscriptStorage,
  /function public\.set_manuscript_project_updated_at\(\)[\s\S]*?set search_path\s*=\s*''/i,
  'The trigger function must pin an empty search_path'
);
assert.doesNotMatch(
  manuscriptStorage,
  /create policy\s+["']Authors can add own manuscript versions["']/i,
  'Browser Authors must not have a manuscript_versions INSERT policy'
);
assert.match(
  manuscriptStorage,
  /drop policy if exists\s+["']Authors can add own manuscript versions["']\s+on\s+public\.manuscript_versions/i,
  'The migration must remove the legacy browser INSERT policy if it was previously installed'
);
assert.doesNotMatch(
  manuscriptStorage,
  /grant\s+insert(?:\s*\([^)]*\))?\s+on\s+table\s+public\.manuscript_versions\s+to\s+authenticated/i,
  'Browser roles must not receive manuscript_versions INSERT privileges'
);
assert.match(
  manuscriptStorage,
  /grant select on table public\.manuscript_versions to authenticated/i,
  'Authors must retain SELECT access subject to row-level security'
);

console.log('Author manuscript security hardening contract passed.');
