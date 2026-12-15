import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const migrationsDir = new URL('../supabase/migrations/', import.meta.url);
const migrationNames = (await readdir(migrationsDir))
  .filter((name) => name.endsWith('.sql'))
  .sort();

assert.ok(migrationNames.length > 0, 'No SQL migrations were found');
for (const name of migrationNames) {
  assert.match(name, /^\d{8,14}_[a-z0-9_-]+\.sql$/, 'Migration filename must begin with a numeric version: ' + name);
}

const versions = migrationNames.map((name) => name.split('_', 1)[0]);
assert.equal(new Set(versions).size, versions.length, 'Migration version prefixes must be unique');

// Mixed-width versions where the shorter version is a prefix of a longer version
// can sort differently as full filenames versus extracted version strings in
// some migration tooling. Keep the existing short legacy versions, but prevent
// adding a longer same-date version beside one until the legacy version is safely
// normalized in a separately reviewed migration-history change.
for (let i = 0; i < versions.length; i += 1) {
  for (let j = i + 1; j < versions.length; j += 1) {
    const left = versions[i];
    const right = versions[j];
    const mixedWidthPrefix =
      left.length !== right.length &&
      (left.startsWith(right) || right.startsWith(left));
    assert.equal(
      mixedWidthPrefix,
      false,
      `Ambiguous mixed-width migration versions: ${left} and ${right}. Do not add a longer timestamp sharing a legacy version prefix.`
    );
  }
}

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
