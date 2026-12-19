# ORVANIA Manuscript Processing Threat Model and Test Matrix

**Status:** Planning artifact. Tests listed here are not yet executed.

## Assets
- Original manuscript bytes and immutable version history.
- Author identity mapping and project ownership.
- Extracted text, AI findings, and suggested revisions.
- Upload-session tokens, signed URLs, scanner verdicts and checksums.
- Processing infrastructure, queues, audit logs and service credentials.

## Trust boundaries
1. Browser and author-controlled files are untrusted.
2. Supabase Auth identifies a session; the active `author_accounts` mapping authorizes a profile.
3. API/control plane validates ownership and issues narrowly scoped upload sessions.
4. Quarantine storage holds untrusted bytes and is not readable by authors or AI workers outside the scanning path.
5. Scanner and parser workers process hostile input in isolated environments.
6. Clean storage and derived artifacts are accessible only through owner-checked server authorization.
7. AI provider is a separate data processor; manuscript submission requires explicit author consent and bounded use.

## Threat register

| Threat | Example | Required control | Evidence |
|---|---|---|---|
| Cross-author disclosure | Author B guesses Author A project/version/object ID | RLS plus server-side ownership checks and private storage policies | Two-author negative integration tests |
| Public object exposure | Bucket or signed URL made public/long-lived | Private buckets, short expiry, no public policy | Storage policy audit and URL expiry test |
| Malware upload | Executable or malicious document renamed .pdf | Magic-byte/structure validation and malware scan | Malware test corpus; quarantine/reject evidence |
| Parser exploit | Crafted PDF/OOXML triggers parser vulnerability | Isolated parser, no network, patched dependencies, resource caps | Sandbox escape and resource-limit tests |
| Archive bomb | DOCX/ODT expands to excessive bytes/files | ZIP entry, ratio, depth and expanded-size limits | Archive-bomb fixtures |
| Macro/external content | DOCM or external OOXML relationship | Reject unsupported formats, inspect package relationships | Format rejection tests |
| State forgery | Client writes `ready` or scanner verdict | Column privileges/RLS; server-only transition endpoint | Negative SQL/API tests |
| Insecure download | Uploaded but unscanned object is downloadable | Require trusted `ready` state and owner check | Pre-ready download denial |
| Resource exhaustion | Many large uploads or repeated AI jobs | Per-author quotas, queue limits, bounded retries and timeouts | Load and quota tests |
| AI prompt injection | Manuscript text asks model to expose secrets or invoke tools | Treat text as untrusted content; no tools; fixed review instructions | Adversarial manuscript test |
| AI data leakage | Manuscript sent externally without informed consent | Explicit consent, minimization, provider/data retention review | Consent and data-flow evidence |
| Silent rewrite | AI output replaces original | Immutable original; author accepts changes to create new version | Version-history acceptance test |
| Audit tampering | Author edits scan result or deletes evidence | Append-only server-generated events; restricted service identity | Role/permission tests |
| Secret compromise | Service-role key shipped in browser bundle | Server-side secret store, key rotation, least privilege | Static secret scan and deployment review |

## Required security test matrix

| Actor | Project metadata | Quarantine upload | Quarantine read | Clean download | Processing state |
|---|---|---|---|---|---|
| Anonymous | Deny | Deny | Deny | Deny | Deny |
| Author A | Own only | Own active session only | Deny | Own ready version only | Read safe status only |
| Author B | Own only | Own active session only | Deny | Own ready version only | Read safe status only |
| Editor | No access by default | Deny | Deny | Deny | No state mutation |
| Admin | Explicit business need only | No direct file access by default | No direct file access by default | Audited, purpose-limited access | No manual clean verdict |
| Processing service | Minimum required metadata | Read exact quarantine object | Exact session object only | Write clean object | Trusted transitions |
| Scanner/parser worker | Minimum required metadata | Read exact assigned object | No broad listing | No public download | Emit signed result only |

Admin access should be a separate, explicit operational capability with audit logging and purpose limitation; do not grant it implicitly through broad Storage policies.

## Test corpus requirements

- Known-good PDF, DOCX, ODT, RTF and UTF-8 TXT samples.
- Extension/MIME/signature mismatch for every allowed format.
- Empty file, truncated file, malformed document and encrypted/password-protected document.
- Oversized file, too many pages, excessive embedded objects and deeply nested archive.
- ZIP bomb and high compression-ratio fixture.
- DOCX/ODT containing macros, scripts, external relationships or embedded executables.
- Standard antivirus test signature in a harmless test fixture.
- Parser timeout, worker crash, queue retry and duplicate finalization.
- AI prompt-injection content embedded in manuscript text.
- Cross-author ID/path guessing and expired/replayed upload-session token.

## Acceptance criteria

- No unscanned/quarantined/rejected version can be downloaded or parsed by AI.
- A scanner timeout or unavailable scanner fails closed.
- Only trusted backend identities can set SHA-256, scan verdict, processing state and clean artifact path.
- Author A cannot enumerate or access Author B projects, versions, objects, extracted text, findings or signed URLs.
- Original upload bytes remain immutable; AI suggestions never overwrite them.
- All state transitions, downloads, AI jobs and author decisions are auditable.
- Resource use is bounded and failures are observable.
- No production rollout until tests are executed in a disposable environment and owner approval is recorded.
