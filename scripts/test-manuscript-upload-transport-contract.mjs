import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const decision = await readFile(
  new URL('../docs/ORVANIA-MANUSCRIPT-UPLOAD-TRANSPORT-DECISION.md', import.meta.url),
  'utf8'
);
const apiContract = await readFile(
  new URL('../docs/ORVANIA-MANUSCRIPT-UPLOAD-API-CONTRACT.md', import.meta.url),
  'utf8'
);

assert.match(decision, /signed upload URLs?[\s\S]*?2 hours/i,
  'Decision must record the documented two-hour signed-upload lifetime');
assert.match(decision, /cannot revoke (?:a )?single signed upload URL/i,
  'Decision must record the lack of individual signed-upload revocation');
assert.match(decision, /policy checks? (?:are|happen) (?:only )?when the URL is created/i,
  'Decision must record that signed-upload policy checks happen at issuance');
assert.match(decision, /S3[\s\S]*?SigV4[\s\S]*?expiry/i,
  'Decision must gate S3 SigV4 presigning on verified expiry semantics');
assert.match(decision, /dedicated upload gateway/i,
  'Decision must retain a separately hosted gateway as a fallback');
assert.match(decision, /6 MB/i,
  'Decision must distinguish standard and resumable upload guidance');
assert.match(decision, /256 ?MB/i,
  'Decision must record the Edge Function memory ceiling');
assert.match(decision, /2 seconds/i,
  'Decision must record the Edge Function CPU ceiling');
assert.match(decision, /global file size limit/i,
  'Decision must record that bucket limits cannot override the global limit');
assert.match(apiContract, /No upload capability may be issued until the selected transport passes the transport-specific verification gate/i,
  'API contract must prohibit issuing capabilities before transport verification');
assert.match(apiContract, /A database session expiry does not revoke a previously issued Storage token/i,
  'API contract must distinguish database expiry from Storage token revocation');
assert.match(apiContract, /`extension` \(allowlisted for quarantine upload: docx, odt, txt only/i,
  'The upload contract must match the quarantine bucket TXT/DOCX/ODT allowlist');
assert.doesNotMatch(apiContract, /`extension` \(allowlisted for quarantine upload:[^)]*(?:pdf|rtf)/i,
  'Legacy PDF/RTF metadata support must not enable those formats for quarantine upload');

console.log('Manuscript upload transport security contract passed.');
