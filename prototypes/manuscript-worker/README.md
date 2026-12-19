# ORVANIA local manuscript scanner prototype

**Prototype only. Not production-ready.**

This first worker spike handles local `.txt`, `.docx` and `.odt` fixtures. It demonstrates a narrow validation boundary and ClamAV invocation. TXT receives strict UTF-8/NUL validation; DOCX/ODT bytes are passed to ClamAV and must pass the separate parser's structural checks before extraction. It does not connect to Supabase, consume pgmq jobs, promote objects, parse documents, update workflow state, or issue downloads.

## Safety properties

- Input must resolve inside the configured quarantine directory.
- Symlinks and non-regular files are rejected.
- Files must be 1 byte–50 MiB and use an allowlisted `.txt`, `.docx` or `.odt` extension.
- TXT receives strict UTF-8/NUL validation; DOCX/ODT package validation belongs to the separate parser.
- ClamAV archive scanning has explicit file-count, recursion, scan-size, file-size and scan-time limits.
- ClamAV is invoked without a shell; scanner errors/timeouts are not treated as clean.
- A clean verdict emits a SHA-256 digest, but does not mark any manuscript version ready.

## Run locally with Docker

From this directory:

```sh
docker build -t orvania-manuscript-scanner:local .
mkdir -p quarantine
printf 'ORVANIA local scanner test\n' > quarantine/sample.txt
docker run --rm --network none \
  -e QUARANTINE_DIR=/quarantine \
  -v "$PWD/quarantine:/quarantine:ro" \
  orvania-manuscript-scanner:local /quarantine/sample.txt
```

The image includes ClamAV tools, but **the virus database must be provisioned and updated through an approved process before a meaningful scan**. This prototype does not download definitions at build time. If definitions are missing or stale, ClamAV returns an error and the prototype fails closed.

### Definition-maintenance boundary

Treat definition updates as a separate trusted maintenance operation, never as part of manuscript processing:

1. Use a dedicated updater container/job with outbound access restricted to approved ClamAV update infrastructure. Do not mount manuscript/quarantine data, application credentials, or the Docker socket into it.
2. Persist the resulting database in a dedicated volume and record the update time and ClamAV/definition versions.
3. Run the scanner container with `--network none` and mount only that database volume read-only at `/var/lib/clamav`; keep the manuscript fixture mount read-only as shown above.
4. Before scanning, verify the database exists and is within the organisation's approved freshness window. Missing, unreadable, corrupt, or stale definitions must fail closed; never interpret scanner errors as a clean verdict.
5. This runbook is a design boundary, not a verified updater implementation. Validate it with the exact pinned image/package and Docker Desktop/Linux runtime before use.

For a local EICAR test, obtain the standard harmless antivirus test string only from the official EICAR site, save it as a disposable `.txt` fixture, and confirm the scanner reports it as infected. Never use real malware samples.

## Limitations and next gates

1. Add a pinned ClamAV image/package version and managed definition update strategy.
2. Add hard wall-clock, CPU, memory and scratch-disk limits at the container runtime.
3. Add an isolated, network-disabled parser process and archive/decompression limits.
4. Add a durable queue adapter and idempotent job ledger.
5. Add server-only Supabase upload sessions, quarantine/clean bucket separation and ready-only download authorization.
6. Add integration tests on a disposable Supabase project, including two-author isolation.
7. Perform security review before any real manuscript is accepted.

Do not mount the Docker socket, host directories other than the disposable fixture directory, credentials, or production data into this container.


### Automated container smoke test

From the repository root, run `bash scripts/test-manuscript-containers.sh`. This builds both prototype images, runs the parser with no network and restrictive container settings, proves the scanner fails closed with no database, then starts a separate temporary ClamAV definition updater container with network access and a dedicated writable database directory. The scanner itself remains network-disabled and mounts that database read-only. The script scans only the standard harmless EICAR antivirus test string (never live malware) and expects the scanner's malware-detected result. Temporary fixtures and database files are removed on exit.

The definition updater is a CI smoke-test mechanism, not a production definition-management service. Production use still requires an approved update source, freshness monitoring, signature/version auditing, pinned image/package versions, and operational alerting.