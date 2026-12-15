# ORVANIA isolated manuscript parser prototype

**Prototype only. Not production-ready.** This is a separate parser image from the ClamAV scanner. It has no Supabase credentials, no network requirement, no database connection, no storage promotion, and no ability to mark a manuscript version ready.

## Enabled formats

- TXT: strict UTF-8; NUL bytes rejected.
- DOCX: ZIP package structure checked; external relationships and macro payloads rejected; document XML text extracted.
- ODT: ZIP package structure and exact ODT mimetype checked; content XML text extracted.
- PDF and RTF: deliberately rejected until separate parser choices, sandbox limits, and security tests are reviewed.

## Defensive limits in this prototype

- 50 MiB compressed input maximum.
- 1,000 ZIP entries maximum.
- 25 MiB per expanded ZIP member; 100 MiB total expanded content.
- Compression ratio limited to 100:1.
- Encrypted members, duplicate names, traversal paths, symlinks, XML DOCTYPE/ENTITY declarations and external DOCX relationships rejected.
- Extracted output capped at 1,000,000 characters.
- Parser emits bounded JSON to stdout and never writes extracted content to persistent storage.

These are initial pilot limits, not a substitute for operating-system/container CPU, memory, process-count, disk and wall-clock limits. Python XML parser behavior must be validated against the exact pinned runtime. Run this container without network, with a read-only quarantine mount and bounded memory/CPU/PIDs/tmpfs.

## Local Docker smoke test

From this directory:

```sh
docker build -t orvania-manuscript-parser:local .
mkdir -p quarantine
printf 'ORVANIA parser test\n' > quarantine/sample.txt
docker run --rm --network none --memory=256m --cpus=1 --pids-limit=32 \
  -e QUARANTINE_DIR=/quarantine \
  -v "$PWD/quarantine:/quarantine:ro" \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  orvania-manuscript-parser:local /quarantine/sample.txt
```

Do not mount production data, secrets, the Docker socket, or unrelated host paths.

## Test

CI runs the parser regression suite alongside the scanner and website checks. The suite includes TXT/DOCX/ODT fixtures and rejection cases for unsafe package content.

From repository root:

```sh
python3 -m unittest tests/test_manuscript_parser.py
```

The parser output is an untrusted intermediate artifact. A future trusted orchestrator must independently bind it to a scanned immutable source version, enforce owner authorization and consent, audit the operation, and only then make a separately approved review result available. This prototype does none of those things.
