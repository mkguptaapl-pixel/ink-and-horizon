import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream, lstat } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.txt']);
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

function runClamScan(file) {
  return new Promise((resolve, reject) => {
    const child = spawn('clamscan', ['--no-summary', '--infected', '--', file], {
      shell: false,
      stdio: ['ignore', 'ignore', 'pipe']
    });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { stderr += chunk.slice(0, 2048); });
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) resolve('clean');
      else if (code === 1) resolve('infected');
      else reject(new Error('Scanner failed with exit code ' + code + ': ' + stderr));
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
  if (info.size < 1 || info.size > MAX_BYTES) throw new Error('File size is outside the 1 byte–50 MiB pilot limit');
  if (!ALLOWED_EXTENSIONS.has(path.extname(file).toLowerCase())) {
    throw new Error('Prototype currently accepts plain .txt files only');
  }

  // This is a deliberately narrow prototype: TXT must be valid UTF-8 without NUL bytes.
  let prefix = Buffer.alloc(4096);
  const handle = await import('node:fs/promises').then(fs => fs.open(file, 'r'));
  try {
    const { bytesRead } = await handle.read(prefix, 0, prefix.length, 0);
    prefix = prefix.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
  if (prefix.includes(0)) throw new Error('NUL byte detected; refusing binary content with a .txt extension');
  new TextDecoder('utf-8', { fatal: true }).decode(prefix);

  const verdict = await runClamScan(file);
  if (verdict !== 'clean') {
    console.log(JSON.stringify({ outcome: 'rejected', reason: 'malware_detected' }));
    process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    outcome: 'scan_clean_prototype_only',
    sha256: await sha256(file),
    bytes: info.size,
    scanner: 'ClamAV clamscan',
    note: 'No promotion, database state change, parsing, or author download is performed by this prototype.'
  }));
}

main().catch(error => fail(error.message));
