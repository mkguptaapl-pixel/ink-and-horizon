import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/cloudflare-pages-preview.yml'), 'utf8');

test('Cloudflare preview deployment is manual only and requires explicit confirmation from main', () => {
  const triggers = workflow.slice(0, workflow.indexOf('\npermissions:'));
  assert.match(triggers, /workflow_dispatch:/);
  assert.doesNotMatch(triggers, /^\s+(push|pull_request):/m);
  assert.match(workflow, /CONFIRM:\s*\$\{\{\s*inputs\.confirm\s*\}\}/);
  assert.match(workflow, /refs\/heads\/main/);
  assert.match(workflow, /DEPLOY_PREVIEW/);
});

test('build job checks and builds the fixed isolated preview branch without Cloudflare secrets', () => {
  const build = workflow.slice(workflow.indexOf('\n  build:'), workflow.indexOf('\n  deploy:'));
  assert.match(build, /ref: preview\/orvania-cloudflare-pages/);
  assert.match(build, /persist-credentials: false/);
  assert.match(build, /node --test tests\/static-preview-build\.test\.mjs/);
  assert.match(build, /node scripts\/build-preview\.mjs/);
  assert.match(build, /actions\/upload-artifact@/);
  assert.doesNotMatch(build, /secrets\.CLOUDFLARE_/);
});

test('deploy job uses only the tested artifact and a protected environment', () => {
  const deploy = workflow.slice(workflow.indexOf('\n  deploy:'));
  assert.match(deploy, /name: orvania-preview/);
  assert.match(deploy, /actions\/download-artifact@/);
  assert.doesNotMatch(deploy, /actions\/checkout@/);
  assert.match(deploy, /CLOUDFLARE_API_TOKEN/);
  assert.match(deploy, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(deploy, /cloudflare\/wrangler-action@953926a2e2182532811c01a25e53647d93bf07c0/);
  assert.match(deploy, /wranglerVersion: "4\.175\.0"/);
  assert.match(deploy, /pages deploy dist-preview --project-name=orvania-preview --branch=preview/);
  assert.doesNotMatch(deploy, /--branch=main/);
});

test('Cloudflare project preflight shell block passes bash syntax validation', () => {
  const step = workflow.indexOf('      - name: Verify or create the isolated Direct Upload project');
  assert.notEqual(step, -1);
  const runMarker = '        run: |\\n';
  const start = workflow.indexOf(runMarker, step);
  assert.notEqual(start, -1);
  const bodyStart = start + runMarker.length;
  const end = workflow.indexOf('\\n      - name:', bodyStart);
  assert.notEqual(end, -1);
  const script = workflow.slice(bodyStart, end)
    .split('\\n')
    .map(line => line.startsWith('          ') ? line.slice(10) : line)
    .join('\\n');
  execFileSync('bash', ['-n'], { input: script, encoding: 'utf8' });
});
