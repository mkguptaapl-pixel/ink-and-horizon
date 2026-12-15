import { spawnSync } from 'node:child_process';
import { lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.env.QUARANTINE_DIR || '/quarantine');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKER = path.resolve(HERE, '../prototypes/manuscript-worker/worker.mjs');
const PARSER = path.resolve(HERE, '../prototypes/manuscript-parser/parser.py');
const MAX_OUTPUT = 8 * 1024 * 1024;

function parseJsonLine(output, label) {
  try {
    return JSON.parse(output.trim());
  } catch {
    throw new Error(label + ' did not return valid JSON');
  }
}

function run(command, args, env, label) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    env,
    timeout: 120_000,
    maxBuffer: MAX_OUTPUT,
    windowsHide: true
  });
  if (result.error) throw new Error(label + ' could not complete: ' + result.error.message);
  if (result.signal) throw new Error(label + ' was terminated: ' + result.signal);
  return result;
}

async function validateInput(raw) {
  if (!raw) throw new Error('Usage: node scripts/run-manuscript-pipeline-local.mjs <quarantined-file>');
  const root = await realpath(ROOT);
  const supplied = path.resolve(raw);
  const info = await lstat(supplied);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('Only regular files are accepted');
  const file = await realpath(supplied);
  if (file === root || !file.startsWith(root + path.sep)) throw new Error('Input must resolve inside QUARANTINE_DIR');
  let current = supplied;
  while (current !== ROOT && current !== path.dirname(current)) {
    if (current !== supplied && (await lstat(current)).isSymbolicLink()) {
      throw new Error('Symlink path components are not accepted');
    }
    current = path.dirname(current);
  }
  return { file, bytes: info.size };
}

async function main() {
  const { file, bytes } = await validateInput(process.argv[2]);
  const env = { ...process.env, QUARANTINE_DIR: ROOT };
  const scanRun = run(process.execPath, [WORKER, file], env, 'Scanner');
  const scan = parseJsonLine(scanRun.stdout, 'Scanner');
  if (scanRun.status !== 0 || scan.outcome !== 'scan_clean_prototype_only') {
    throw new Error('Scanner did not produce a clean prototype verdict; pipeline stopped');
  }
  if (scan.bytes !== bytes || !/^[a-f0-9]{64}$/.test(scan.sha256 || '')) {
    throw new Error('Scanner byte count or SHA-256 validation failed');
  }

  const python = process.env.PYTHON_EXECUTABLE || (process.platform === 'win32' ? 'python' : 'python3');
  const parseRun = run(python, [PARSER, file], env, 'Parser');
  const parsed = parseJsonLine(parseRun.stdout, 'Parser');
  if (parseRun.status !== 0 || parsed.outcome !== 'extracted_prototype_only') {
    throw new Error('Parser did not complete; pipeline stopped');
  }
  if (parsed.bytes !== bytes || parsed.sha256 !== scan.sha256) {
    throw new Error('Scanner/parser source hash or byte count mismatch');
  }
  if (!['txt', 'docx', 'odt'].includes(parsed.format) || !Number.isInteger(parsed.characters) || parsed.characters < 0) {
    throw new Error('Parser returned an unsupported or malformed result');
  }

  // Never print extracted manuscript text or any storage/session credentials.
  console.log(JSON.stringify({
    outcome: 'local_pipeline_validated_prototype_only',
    sha256: scan.sha256,
    bytes,
    format: parsed.format,
    characters: parsed.characters,
    note: 'No database, queue, storage promotion, workflow state, author download, or AI review was changed.'
  }));
}

main().catch(error => {
  console.error(JSON.stringify({ outcome: 'pipeline_stopped', reason: error.message }));
  process.exitCode = 1;
});
