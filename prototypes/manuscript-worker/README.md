# ORVANIA local manuscript scanner prototype

**Prototype only. Not production-ready.**

This first worker spike intentionally handles only local `.txt` fixtures. It demonstrates a narrow validation boundary and ClamAV invocation. It does not connect to Supabase, consume pgmq jobs, promote objects, parse documents, update workflow state, or issue downloads.

## Safety properties

- Input must resolve inside the configured quarantine directory.
- Symlinks and non-regular files are rejected.
- Files must be 1 byte–50 MiB and use the `.txt` extension.
- A NUL-byte check and strict UTF-8 decoding reject obvious binary/extension mismatch.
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
