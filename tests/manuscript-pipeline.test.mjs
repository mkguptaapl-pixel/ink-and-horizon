import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const rootRepo = process.cwd();
const runner = path.join(rootRepo, 'scripts/run-manuscript-pipeline-local.mjs');

function createFixture(t, verdict = 'clean') {
  const base = mkdtempSync(path.join(tmpdir(), 'orvania-pipeline-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const quarantine = path.join(base, 'quarantine');
  const bin = path.join(base, 'bin');
  const file = path.join(quarantine, 'fixture.txt');
  const clamscan = path.join(bin, 'clamscan');
  requireMkdir(quarantine);
  requireMkdir(bin);
  writeFileSync(file, 'Synthetic ORVANIA pipeline fixture', 'utf8');
  const exitCode = verdict === 'clean' ? 0 : verdict === 'infected' ? 1 : 2;
  writeFileSync(clamscan, '#!/bin/sh\nexit ' + exitCode + '\n', 'utf8');
  chmodSync(clamscan, 0o755);
  const env = {
    ...process.env,
    QUARANTINE_DIR: quarantine,
    PATH: bin + path.delimiter + (process.env.PATH || '')
  };
  return { base, quarantine, file, env };
}


function fakeParser(fixture, payload, exitCode = 0) {
  const executable = path.join(fixture.base, 'fake-parser');
  const script = [
    '#!/bin/sh',
    "printf '%s\\n' '" + JSON.stringify(payload) + "'",
    'exit ' + exitCode,
    ''
  ].join('\\n');
  writeFileSync(executable, script, 'utf8');
  chmodSync(executable, 0o755);
  fixture.env.PYTHON_EXECUTABLE = executable;
}

function requireMkdir(directory) {
  mkdirSync(directory, { recursive: true });
}

function run(fixture, input = fixture.file) {
  return spawnSync(process.execPath, [runner, input], {
    encoding: 'utf8',
    env: fixture.env,
    timeout: 10_000
  });
}

test('scanner and parser chain succeeds for a clean TXT fixture', t => {
  const fixture = createFixture(t, 'clean');
  const result = run(fixture);
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.outcome, 'local_pipeline_validated_prototype_only');
  assert.equal(payload.format, 'txt');
  assert.equal(payload.bytes, Buffer.byteLength('Synthetic ORVANIA pipeline fixture'));
  assert.equal(typeof payload.sha256, 'string');
  assert.equal(payload.sha256.length, 64);
  assert.doesNotMatch(result.stdout, /Synthetic ORVANIA pipeline fixture/);
});

test('infected verdict stops before parsing', t => {
  const fixture = createFixture(t, 'infected');
  const result = run(fixture);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /pipeline_stopped/);
  assert.match(result.stderr, /Scanner did not produce a clean/);
});

test('scanner error fails closed', t => {
  const fixture = createFixture(t, 'error');
  const result = run(fixture);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /pipeline_stopped/);
});


test('parser rejection stops the local pipeline', t => {
  const fixture = createFixture(t, 'clean');
  fakeParser(fixture, { outcome: 'rejected', reason: 'unsafe_package' }, 1);
  const result = run(fixture);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Parser did not complete; pipeline stopped/);
});

test('scanner/parser source digest mismatch stops the local pipeline', t => {
  const fixture = createFixture(t, 'clean');
  fakeParser(fixture, {
    outcome: 'extracted_prototype_only',
    format: 'txt',
    sha256: '0'.repeat(64),
    bytes: Buffer.byteLength('Synthetic ORVANIA pipeline fixture'),
    characters: 0
  });
  const result = run(fixture);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Scanner\/parser source hash or byte count mismatch/);
});

test('outside-quarantine file is rejected before scanner execution', t => {
  const fixture = createFixture(t, 'clean');
  const outside = path.join(fixture.base, 'outside.txt');
  writeFileSync(outside, 'outside');
  const result = run(fixture, outside);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /inside QUARANTINE_DIR/);
});
