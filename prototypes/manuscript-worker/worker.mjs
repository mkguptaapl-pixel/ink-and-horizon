import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const MAX_BYTES = 50 * 1024 * 1024;
const SCAN_TIMEOUT_MS = 60_000;
const ALLOWED_EXTENSIONS = new Set(['.txt', '.docx', '.odt']);
const ROOT = path.resolve(process.env.QUARANTINE_DIR || '/quarantine');

function fail(message) {
  console.error(JSON.stringify({ outcome: 'rejected', reason: message }));
  process.exitCode = 1;
}

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function validateUtf8Text(file) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for await (const chunk of createReadStream(file)) {
    if (chunk.includes(0)) throw new Error('NUL byte detected; refusing binary content with a .txt extension');
    decoder.decode(chunk, { stream: true });
  }
  decoder.decode();
}

function runClamScan(file) {
  return new Promise((resolve, reject) => {
    const child = spawn('clamscan', ['--no-summary', '--infected', '--max-filesize=50M', '--max-scansize=100M', '--max-files=1000', '--max-recursion=10', '--max-scantime=55', '--', file], {
      shell: false,
      stdio: ['ignore', 'ignore', 'pipe']
    });
    let stderr = '';
    let settled = false;
    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      finish(new Error('Scanner timed out; failing closed'));
    }, SCAN_TIMEOUT_MS);
    function finish(error, verdict) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(verdict);
    }
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(0, 2048); });
    child.on('error', error => finish(error));
    child.on('close', code => {
      if (code === 0) finish(null, 'clean');
      else if (code === 1) finish(null, 'infected');
      else finish(new Error('Scanner failed with exit code ' + code + ': ' + stderr));
    });
  });
}

async function main() {
  const supplied = process.argv[2];
  if (!supplied) throw new Error('Usage: node worker.mjs <quarantined-file>');
  const file = path.resolve(supplied);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    throw new Error('Input must be located inside QUARANTINE_DIR');
  }
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('Only regular files are accepted');
  const [realRoot, realFile] = await Promise.all([realpath(ROOT), realpath(file)]);
  if (realFile !== realRoot && !realFile.startsWith(realRoot + path.sep)) {
    throw new Error('Resolved input escapes the real quarantine directory');
  }
  if (info.size < 1 || info.size > MAX_BYTES) throw new Error('File size is outside the 1 byte–50 MiB pilot limit');
  if (!ALLOWED_EXTENSIONS.has(path.extname(file).toLowerCase())) {
    throw new Error('Prototype accepts .txt, .docx and .odt files only');
  }

  if (path.extname(file).toLowerCase() === '.txt') await validateUtf8Text(file);
  const sourceHashBeforeScan = await sha256(file);
  const verdict = await runClamScan(file);
  if (verdict !== 'clean') {
    console.log(JSON.stringify({ outcome: 'rejected', reason: 'malware_detected' }));
    process.exitCode = 2;
    return;
  }
  const sourceHashAfterScan = await sha256(file);
  if (sourceHashAfterScan !== sourceHashBeforeScan) {
    throw new Error('Input changed during scanning; refusing a clean result');
  }
  console.log(JSON.stringify({
    outcome: 'scan_clean_prototype_only',
    sha256: sourceHashBeforeScan,
    bytes: info.size,
    scanner: 'ClamAV clamscan',
    note: 'No promotion, database state change, parsing, or author download is performed by this prototype.'
  }));
}

main().catch(error => fail(error.message));
