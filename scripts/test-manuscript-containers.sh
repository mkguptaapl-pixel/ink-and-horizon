#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FIXTURES="$TMP/quarantine"
CLAMAV_DB="$TMP/clamav-db"
mkdir -p "$FIXTURES" "$CLAMAV_DB"
chmod 777 "$CLAMAV_DB"
printf 'DatabaseMirror database.clamav.net\nDatabaseDirectory /var/lib/clamav\nChecks 1\nForeground yes\n' > "$TMP/freshclam.conf"
printf 'Synthetic ORVANIA container smoke fixture.\n' > "$FIXTURES/sample.txt"

SCANNER_IMAGE="orvania-manuscript-scanner:ci"
PARSER_IMAGE="orvania-manuscript-parser:ci"

docker build --pull -t "$SCANNER_IMAGE" "$ROOT/prototypes/manuscript-worker"
docker build --pull -t "$PARSER_IMAGE" "$ROOT/prototypes/manuscript-parser"

PARSER_OUTPUT="$(docker run --rm --network none --read-only \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory=256m --cpus=1 --pids-limit=32 \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  -e QUARANTINE_DIR=/quarantine \
  -v "$FIXTURES:/quarantine:ro" \
  "$PARSER_IMAGE" /quarantine/sample.txt)"

printf '%s\n' "$PARSER_OUTPUT"
printf '%s' "$PARSER_OUTPUT" | grep -q '"outcome": "extracted_prototype_only"'

# First prove that a scanner without definitions cannot return a clean verdict.
set +e
SCANNER_OUTPUT="$(docker run --rm --network none --read-only \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory=256m --cpus=1 --pids-limit=32 \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  -e QUARANTINE_DIR=/quarantine \
  -v "$FIXTURES:/quarantine:ro" \
  "$SCANNER_IMAGE" /quarantine/sample.txt 2>&1)"
SCANNER_STATUS=$?
set -e
printf '%s\n' "$SCANNER_OUTPUT"
if [ "$SCANNER_STATUS" -eq 0 ]; then
  echo "Scanner unexpectedly succeeded without provisioned virus definitions." >&2
  exit 1
fi
printf '%s' "$SCANNER_OUTPUT" | grep -q '"outcome":"rejected"'
if printf '%s' "$SCANNER_OUTPUT" | grep -q 'scan_clean_prototype_only'; then
  echo "Scanner emitted a clean verdict without definitions." >&2
  exit 1
fi

# Definition maintenance is a separate, network-enabled container operation.
# Only the temporary ClamAV database directory is writable by this updater.
docker run --rm --network bridge --read-only \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory=256m --cpus=1 --pids-limit=32 \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  -v "$CLAMAV_DB:/var/lib/clamav:rw" \
  -v "$TMP/freshclam.conf:/tmp/freshclam.conf:ro" \
  --entrypoint freshclam "$SCANNER_IMAGE" \
  --config-file=/tmp/freshclam.conf --datadir=/var/lib/clamav --user=node --stdout --verbose

# EICAR is the standard harmless antivirus test file, not live malware.
printf '%s' 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*' > "$FIXTURES/eicar.txt"
set +e
EICAR_OUTPUT="$(docker run --rm --network none --read-only \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory=256m --cpus=1 --pids-limit=32 \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  -e QUARANTINE_DIR=/quarantine \
  -v "$FIXTURES:/quarantine:ro" \
  -v "$CLAMAV_DB:/var/lib/clamav:ro" \
  "$SCANNER_IMAGE" /quarantine/eicar.txt 2>&1)"
EICAR_STATUS=$?
set -e
printf '%s\n' "$EICAR_OUTPUT"
if [ "$EICAR_STATUS" -ne 2 ]; then
  echo "Expected scanner exit code 2 for the harmless EICAR test file; got $EICAR_STATUS." >&2
  exit 1
fi
printf '%s' "$EICAR_OUTPUT" | grep -q '"reason":"malware_detected"'

echo "Container smoke tests passed: parser extracted fixture; scanner failed closed without definitions and detected the harmless EICAR test file with freshly updated definitions."
