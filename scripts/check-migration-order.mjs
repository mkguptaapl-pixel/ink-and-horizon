import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const migrationsDir = new URL('../supabase/migrations/', import.meta.url);
const migrationNames = (await readdir(migrationsDir))
  .filter((name) => name.endsWith('.sql'))
  .sort();

assert.ok(migrationNames.length > 0, 'No SQL migrations were found');
for (const name of migrationNames) {
  assert.match(name, /^\d{14}_[a-z0-9_-]+\.sql$/, 'Migration filename must begin with a numeric version: ' + name);
}

const authorAccountsMigration = await readFile(
  new URL('../supabase/migrations/20261215000000_author_accounts_foundation.sql', import.meta.url),
  'utf8'
);
assert.match(
  authorAccountsMigration,
  /create or replace function public\.is_orvania_account_manager\(\)[\s\S]*?security definer[\s\S]*?set search_path = ''[\s\S]*?public\.admin_users[\s\S]*?auth\.uid\(\)/i,
  'Security-definer account manager must use an empty search_path and schema-qualified objects'
);

const manuscriptStorageMigration = await readFile(
  new URL('../supabase/migrations/20261215000100_manuscript_storage_foundation.sql', import.meta.url),
  'utf8'
);
assert.match(
  manuscriptStorageMigration,
  /create or replace function public\\.set_manuscript_project_updated_at\\(\\)[\\s\\S]*?language plpgsql[\\s\\S]*?set search_path = ''/i,
  'Manuscript trigger function must use an empty search_path'
);

const versions = migrationNames.map((name) => name.split('_', 1)[0]);
assert.equal(new Set(versions).size, versions.length, 'Migration version prefixes must be unique');

const quarantine = '20261216000100_quarantine_first_metadata_draft.sql';
const crossRow = '20261216000200_manuscript_cross_row_integrity_draft.sql';
assert.ok(migrationNames.includes(quarantine), 'Quarantine metadata migration is missing');
assert.ok(migrationNames.includes(crossRow), 'Cross-row integrity migration is missing');
assert.ok(
  migrationNames.indexOf(quarantine) < migrationNames.indexOf(crossRow),
  'Quarantine metadata must be deployed before cross-row integrity constraints'
);

const setup = await readFile(new URL('../tests/supabase-migration-chain/setup.sql', import.meta.url), 'utf8');
const includePrefix = '\\ir ../../supabase/migrations/';
const fixtureMigrations = setup
  .split('\n')
  .filter((line) => line.startsWith(includePrefix))
  .map((line) => line.slice(includePrefix.length).trim());
assert.deepEqual(
  fixtureMigrations,
  migrationNames,
  'The SQL fixture must apply every migration in the same filename order used by the migration runner'
);

console.log('Supabase migration filenames and dependency order checks passed.');
