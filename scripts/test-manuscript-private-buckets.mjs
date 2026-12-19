import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(
  new URL('../supabase/migrations/20261219_manuscript_private_buckets_draft.sql', import.meta.url),
  'utf8'
);

for (const bucket of ['orvania-manuscript-quarantine', 'orvania-manuscripts-clean']) {
  assert.match(migration, new RegExp("['\\"]" + bucket + "['\\"]"), bucket + ' must be created');
}
assert.match(
  migration,
  /insert\s+into\s+storage\.buckets[\s\S]*?on\s+conflict[\s\S]*?public\s*=\s*false/i,
  'Both dedicated buckets must be forced private, including pre-existing rows'
);
assert.match(
  migration,
  /file_size_limit[\s\S]*?values[\s\S]*?false,\s*52428800/i,
  'Dedicated buckets must enforce the 50 MiB pilot limit in their inserted configuration'
);
assert.match(
  migration,
  /create\s+policy[\s\S]*?as\s+restrictive[\s\S]*?for\s+all\s+to\s+anon\s*,\s*authenticated[\s\S]*?using\s*\([\s\S]*?bucket_id\s+not\s+in[\s\S]*?orvania-manuscript-quarantine[\s\S]*?orvania-manuscripts-clean[\s\S]*?\)[\s\S]*?with\s+check\s*\(/i,
  'A restrictive policy must deny browser access even when broad permissive policies exist'
);
assert.match(
  migration,
  /comment\s+on\s+policy/i,
  'The restrictive policy intent must be documented in the schema'
);

console.log('Private manuscript quarantine/clean bucket contract passed.');
