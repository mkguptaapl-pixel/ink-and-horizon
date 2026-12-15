# ORVANIA local scanner-to-parser harness

**Prototype only. No Supabase, queue, storage promotion, workflow-state update, download or AI review.**

This local harness runs the scanner worker followed by the isolated parser as separate child processes. It accepts only a regular file under QUARANTINE_DIR, requires a clean scanner prototype result, validates SHA-256 and byte count, then requires the parser to return the same source hash and byte count.

It prints only a sanitized summary. Extracted manuscript text is never printed by the harness.

## Prerequisites

- Node.js 24 or compatible.
- Python 3.12 or compatible.
- ClamAV clamscan installed on the local Linux environment.
- Current ClamAV definitions provisioned through the separately documented trusted maintenance process.
- The parser and scanner prototype files present in the repository.

On Windows, use a disposable Linux/Docker development environment for ClamAV. Do not point this harness at production manuscripts or real author uploads.

## Run

From repository root, set QUARANTINE_DIR to a disposable fixture folder containing the file. Ensure clamscan is on PATH.

```sh
QUARANTINE_DIR=/absolute/path/to/quarantine node scripts/run-manuscript-pipeline-local.mjs /absolute/path/to/quarantine/sample.txt
```

On PowerShell:

```powershell
$env:QUARANTINE_DIR = "C:\orvania-fixtures\quarantine"
node scripts/run-manuscript-pipeline-local.mjs "C:\orvania-fixtures\quarantine\sample.txt"
```

The parser executable defaults to python3 on Linux/macOS and python on Windows. Set PYTHON_EXECUTABLE if your environment uses another executable name.

## Automated tests

Run:

```sh
npm run test:manuscript-pipeline
```

CI tests use a deterministic fake clamscan executable to verify clean, infected and scanner-error control flow. These tests validate orchestration behavior only; they do not prove malware detection efficacy or ClamAV database health.

## Important limitations

- Scanner and parser are local prototypes, not a durable worker service.
- The harness does not itself create immutable snapshots; run only against disposable read-only fixtures. The scanner computes SHA-256 before and after scanning and rejects if the source changed during the scan; the harness then requires the parser hash to match.
- It does not validate server authorization, author ownership, signed upload URLs, RLS, Storage policy, durable queue semantics, retry leases, audit persistence or production download controls.
- No file is promoted or marked ready. A clean prototype result is not a production clean verdict.
