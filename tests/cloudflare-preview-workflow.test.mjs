import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/cloudflare-pages-preview.yml'), 'utf8');

test('Cloudflare preview deployment is manual only and requires mode-specific confirmation from main', () => {
  const triggers = workflow.slice(0, workflow.indexOf('\npermissions:'));
  assert.match(triggers, /workflow_dispatch:/);
  assert.doesNotMatch(triggers, /^\s+(push|pull_request):/m);
  assert.match(workflow, /options:\s*\n\s+- prepare\s*\n\s+- deploy/);
  assert.match(workflow, /options:\s*\n\s+- private\s*\n\s+- public/);
  assert.match(workflow, /refs\/heads\/main/);
  assert.match(workflow, /PREPARE_PREVIEW/);
  assert.match(workflow, /DEPLOY_PRIVATE_PREVIEW/);
  assert.match(workflow, /DEPLOY_PUBLIC_PREVIEW/);
});

test('build job checks fixed preview source and has no Cloudflare secrets', () => {
  const build = workflow.slice(workflow.indexOf('\n  build:'), workflow.indexOf('\n  deploy:'));
  assert.match(build, /ref: preview\/orvania-cloudflare-pages/);
  assert.match(build, /persist-credentials: false/);
  assert.match(build, /node --test tests\/static-preview-build\.test\.mjs/);
  assert.match(build, /node scripts\/build-preview\.mjs/);
  assert.match(build, /actions\/upload-artifact@/);
  assert.doesNotMatch(build, /secrets\.CLOUDFLARE_/);
});

test('prepare mode creates or verifies the Direct Upload project but never deploys content', () => {
  const prepare = workflow.slice(workflow.indexOf('\n  prepare:'), workflow.indexOf('\n  build:'));
  assert.match(prepare, /actions\\/setup-node@/);
  assert.match(prepare, /node-version: 24/);
  assert.match(prepare, /pages project create/);
  assert.match(prepare, /production-branch "\$PRODUCTION_BRANCH"/);
  assert.match(prepare, /production branch must be main/);
  assert.doesNotMatch(prepare, /pages deploy/);
});

test('deploy mode uses only the tested artifact and a protected environment', () => {
  const deploy = workflow.slice(workflow.indexOf('\n  deploy:'));
  assert.match(deploy, /name: orvania-preview/);
  assert.match(deploy, /actions\\/setup-node@/);
  assert.match(deploy, /node-version: 24/);
  assert.match(deploy, /actions\/download-artifact@/);
  assert.doesNotMatch(deploy, /actions\/checkout@/);
  assert.match(deploy, /CLOUDFLARE_API_TOKEN/);
  assert.match(deploy, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(deploy, /cloudflare\/wrangler-action@953926a2e2182532811c01a25e53647d93bf07c0/);
  assert.match(deploy, /wranglerVersion: "4\.175\.0"/);
  assert.match(deploy, /pages deploy dist-preview --project-name=orvania-preview --branch=preview/);
  assert.doesNotMatch(deploy, /--branch=main/);
  assert.match(deploy, /ACCESS_MODE/);
  assert.match(deploy, /Anyone with the URL may view it/);
});

function checkShellBlock(stepName) {
  const step = workflow.indexOf('      - name: ' + stepName);
  assert.notEqual(step, -1);
  const runMarker = '        run: |\n';
  const start = workflow.indexOf(runMarker, step);
  assert.notEqual(start, -1);
  const bodyStart = start + runMarker.length;
  const boundaries = [
    workflow.indexOf('\n      - name:', bodyStart),
    workflow.indexOf('\n  prepare:', bodyStart),
    workflow.indexOf('\n  build:', bodyStart),
    workflow.indexOf('\n  deploy:', bodyStart)
  ].filter(index => index !== -1);
  const end = Math.min(...boundaries);
  assert.ok(Number.isFinite(end));
  const script = workflow.slice(bodyStart, end)
    .split('\n')
    .map(line => line.startsWith('          ') ? line.slice(10) : line)
    .join('\n');
  execFileSync('bash', ['-n'], { input: script, encoding: 'utf8' });
}

test('Cloudflare project preparation and deploy preflight shell blocks pass bash syntax validation', () => {
  checkShellBlock('Verify or create the isolated Direct Upload project (no content deployment)');
  checkShellBlock('Verify the prepared Direct Upload project and preview-only boundaries');
});
