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
assert.match(apiContract, /`extension` \(allowlisted: docx, odt, txt\)/i,
  'The upload contract must match the quarantine bucket TXT/DOCX/ODT allowlist');
assert.doesNotMatch(apiContract, /`extension` \(allowlisted:[^)]*(?:pdf|rtf)/i,
  'Legacy PDF/RTF metadata support must not enable those formats for quarantine upload');


assert.match(decision, /Session Token[\s\S]*?user JWT[\s\S]*?RLS/i,
  'Decision must document the user-JWT S3 session-token mode and RLS scope');
assert.match(decision, /accessKeyId[\s\S]*?project_ref[\s\S]*?secretAccessKey[\s\S]*?anonKey[\s\S]*?sessionToken[\s\S]*?valid(?: user)? JWT/i,
  'Decision must record the documented S3 session-token credential tuple');
assert.match(decision, /publishableKey[\s\S]*?not yet supported/i,
  'Decision must record the current publishable-key limitation');
assert.match(decision, /project-wide Storage access[\\s\\S]*?bypass(?:es)? RLS/i,
  'Decision must explicitly reject project-wide generated S3 keys for author-facing uploads');
assert.match(apiContract, /user-JWT[\\s\\S]*?Session Token[\\s\\S]*?RLS/i,
  'API contract must require user-JWT session-token authentication for the S3 feasibility candidate');
assert.match(apiContract, /must not use generated S3 access keys/i,
  'API contract must prohibit generated project-wide S3 keys for author upload capabilities');

console.log('Manuscript upload transport security contract passed.');
