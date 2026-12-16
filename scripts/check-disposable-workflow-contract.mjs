import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/supabase-disposable-live.yml', 'utf8');

assert.match(workflow, /workflow_dispatch:/, 'Live validation must be manually dispatched');
assert.match(workflow, /confirm_disposable_project:/, 'Explicit disposable-project confirmation input is required');
assert.match(workflow, /I_CONFIRM_DISPOSABLE_ONLY/, 'Confirmation must use the exact disposable-only acknowledgement');
assert.match(workflow, /if:\s*github\.ref\s*==\s*'refs\/heads\/main'/, 'Live validation must run only from main');
assert.match(workflow, /environment:\s*orvania-disposable-supabase/, 'Live validation must use its dedicated protected environment');
assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/, 'Workflow permissions must remain read-only');
assert.match(workflow, /ORVANIA_DISPOSABLE_SUPABASE:\s*"true"/, 'Harness disposable-project safety flag must be enabled');
assert.match(workflow, /ORVANIA_TEST_SUPABASE_ANON_KEY/, 'Only the dedicated anon/publishable key secret may be supplied');
assert.doesNotMatch(workflow, /SERVICE_ROLE|service_role|sb_secret_|ORVANIA_PROD|PRODUCTION_SUPABASE/i,
  'Workflow must not reference privileged or production credentials');
assert.doesNotMatch(workflow, /supabase db push|supabase migration up|supabase migration repair|DROP DATABASE|TRUNCATE/i,
  'Live validation workflow must not apply migrations or perform destructive database operations');

const expectedSecrets = [
  'ORVANIA_TEST_SUPABASE_URL',
  'ORVANIA_TEST_SUPABASE_ANON_KEY',
  'ORVANIA_TEST_AUTHOR_A_EMAIL',
  'ORVANIA_TEST_AUTHOR_A_PASSWORD',
  'ORVANIA_TEST_AUTHOR_B_EMAIL',
  'ORVANIA_TEST_AUTHOR_B_PASSWORD',
  'ORVANIA_TEST_EDITOR_EMAIL',
  'ORVANIA_TEST_EDITOR_PASSWORD',
  'ORVANIA_TEST_ADMIN_EMAIL',
  'ORVANIA_TEST_ADMIN_PASSWORD',
  'ORVANIA_TEST_LEGACY_OBJECT_PATH',
];
for (const name of expectedSecrets) {
  assert.ok(workflow.includes(name), 'Missing expected disposable environment secret: ' + name);
}

console.log('Disposable Supabase workflow contract checks passed.');
