import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, truncateSync, symlinkSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import process from 'node:process';

const worker = path.resolve('prototypes/manuscript-worker/worker.mjs');

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'orvania-quarantine-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function run(root, input, options = {}) {
  const result = spawnSync(process.execPath, [worker, input], {
    encoding: 'utf8',
    env: { ...process.env, QUARANTINE_DIR: root, ...(options.env || {}) },
    timeout: 5000
  });
  return result;
}

function rejected(result, phrase) {
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /"outcome":"rejected"/);
  if (phrase) assert.match(result.stderr, new RegExp(phrase));
}

test('rejects paths outside quarantine', t => {
  const root = fixture(t);
  const outside = path.join(path.dirname(root), 'outside-orvania.txt');
  writeFileSync(outside, 'safe text');
  t.after(() => rmSync(outside, { force: true }));
  rejected(run(root, outside), 'inside QUARANTINE_DIR');
});

test('rejects a directory instead of a regular file', t => {
  const root = fixture(t);
  rejected(run(root, root), 'regular files');
});

test('rejects a symlinked file', t => {
  const root = fixture(t);
  const target = path.join(root, 'target.txt');
  const link = path.join(root, 'link.txt');
  writeFileSync(target, 'safe text');
  symlinkSync(target, link);
  rejected(run(root, link), 'regular files');
});

test('rejects a parent symlink that resolves outside quarantine', t => {
  const root = fixture(t);
  const outsideDir = mkdtempSync(path.join(tmpdir(), 'orvania-outside-'));
  t.after(() => rmSync(outsideDir, { recursive: true, force: true }));
  const outsideFile = path.join(outsideDir, 'payload.txt');
  writeFileSync(outsideFile, 'safe text');
  const linkedDir = path.join(root, 'linked');
  symlinkSync(outsideDir, linkedDir, process.platform === 'win32' ? 'junction' : 'dir');
  rejected(run(root, path.join(linkedDir, 'payload.txt')), 'real quarantine directory');
});

test('rejects unsupported extensions', t => {
  const root = fixture(t);
  const file = path.join(root, 'payload.pdf');
  writeFileSync(file, 'not a PDF');
  rejected(run(root, file), 'accepts .txt, .docx and .odt');
});

test('rejects empty files', t => {
  const root = fixture(t);
  const file = path.join(root, 'empty.txt');
  writeFileSync(file, '');
  rejected(run(root, file), 'size is outside');
});

test('rejects files above the 50 MiB pilot limit', t => {
  const root = fixture(t);
  const file = path.join(root, 'oversized.txt');
  writeFileSync(file, '');
  truncateSync(file, 50 * 1024 * 1024 + 1);
  rejected(run(root, file), 'size is outside');
});

test('rejects NUL bytes in text files', t => {
  const root = fixture(t);
  const file = path.join(root, 'binary.txt');
  writeFileSync(file, Buffer.from([0x61, 0x00, 0x62]));
  rejected(run(root, file), 'NUL byte detected');
});

test('rejects invalid UTF-8', t => {
  const root = fixture(t);
  const file = path.join(root, 'invalid.txt');
  writeFileSync(file, Buffer.from([0xc3, 0x28]));
  rejected(run(root, file), 'encoded data');
});

test('fails closed when the malware scanner executable is unavailable', t => {
  const root = fixture(t);
  const file = path.join(root, 'valid.txt');
  writeFileSync(file, 'ordinary UTF-8 manuscript text');
  const result = run(root, file, { env: { PATH: '' } });
  rejected(result);
  assert.doesNotMatch(result.stdout, /scan_clean_prototype_only/);
});

test('bounds scanner diagnostic output when clamscan emits excessive stderr', t => {
  const root = fixture(t);
  const bin = mkdtempSync(path.join(tmpdir(), 'orvania-noisy-clam-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  const fakeClam = path.join(bin, 'clamscan');
  writeFileSync(fakeClam, '#!/bin/sh\nyes X | head -c 200000 >&2\nexit 2\n', 'utf8');
  chmodSync(fakeClam, 0o755);
  const file = path.join(root, 'valid.txt');
  writeFileSync(file, 'ordinary UTF-8 manuscript text');
  const result = run(root, file, { env: { PATH: bin + path.delimiter + (process.env.PATH || '') } });
  rejected(result);
  assert.ok(result.stderr.length < 1800, 'scanner diagnostics must remain bounded; observed ' + result.stderr.length + ' characters');
  assert.doesNotMatch(result.stdout, /scan_clean_prototype_only/);
});

test('accepts DOCX and ODT extensions for malware scanning', t => {
  const root = fixture(t);
  const bin = mkdtempSync(path.join(tmpdir(), 'orvania-fake-clam-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  const fakeClam = path.join(bin, 'clamscan');
  writeFileSync(fakeClam, '#!/bin/sh\nexit 0\n', 'utf8');
  chmodSync(fakeClam, 0o755);
  for (const extension of ['docx', 'odt']) {
    const file = path.join(root, 'fixture.' + extension);
    writeFileSync(file, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x01]));
    const result = run(root, file, { env: { PATH: bin + path.delimiter + (process.env.PATH || '') } });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /scan_clean_prototype_only/);
  }
});
