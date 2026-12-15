import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const setup = await read('../tests/supabase-migration-chain/setup.sql');
const run = await read('../tests/supabase-migration-chain/run.sql');
const migrationFiles = await readdir(new URL('../supabase/migrations/', import.meta.url));
const legacyStorageMigration = migrationFiles.find((name) => /^\\d{8,14}_disable_legacy_manuscript_client_storage\\.sql$/.test(name));
assert.ok(legacyStorageMigration, 'Legacy manuscript Storage lockdown migration is missing');
const migration = await read('../supabase/migrations/' + legacyStorageMigration);

function assertBalancedDollarQuotes(source, label) {
  const tags = source.match(/\$[A-Za-z_][A-Za-z0-9_]*\$|\$\$/g) ?? [];
  const counts = new Map();
  for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  for (const [tag, count] of counts) {
    assert.equal(count % 2, 0, `${label}: unbalanced PostgreSQL dollar quote ${tag}`);
  }
}
assertBalancedDollarQuotes(setup, 'setup.sql');
assertBalancedDollarQuotes(run, 'run.sql');
assert.match(run, /do \$block\$[\s\S]*?end \$block\$;/i);
assert.match(setup, /create policy "Fixture broad storage access"[\s\S]*?using \(true\) with check \(true\)/i);
assert.match(setup, /values \('orvania-manuscripts','orvania-manuscripts',true/i);
assert.match(setup, /grant select, insert on storage\.objects to anon, authenticated/i);
assert.match(migration, /update storage\.buckets[\s\S]*?set public = false[\s\S]*?where id = 'orvania-manuscripts'/i);
assert.match(migration, /as restrictive[\s\S]*?for all[\s\S]*?to anon, authenticated/i);
assert.match(migration, /using \(bucket_id <> 'orvania-manuscripts'\)[\s\S]*?with check \(bucket_id <> 'orvania-manuscripts'\)/i);
assert.doesNotMatch(migration, /delete\s+from\s+storage\.objects|drop\s+bucket/i);
assert.match(run, /set role anon/i);
assert.match(run, /set role authenticated/i);
assert.match(run, /Anonymous client can read/i);
assert.match(run, /Anonymous client can upload/i);
assert.match(run, /Author A can see Author B private book/i);
assert.match(run, /Author B can see Author A project/i);
assert.match(run, /Suspended author can see projects/i);
assert.match(run, /Editor can enumerate author mappings/i);
assert.match(run, /Admin cannot view all author mappings/i);

console.log('Supabase migration fixture static contract checks passed.');
