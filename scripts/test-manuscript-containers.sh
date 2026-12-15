#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FIXTURES="$TMP/quarantine"
mkdir -p "$FIXTURES"
printf 'Synthetic ORVANIA container smoke fixture.\\n' > "$FIXTURES/sample.txt"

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

printf '%s\\n' "$PARSER_OUTPUT"
printf '%s' "$PARSER_OUTPUT" | grep -q '"outcome": "extracted_prototype_only"'

# The scanner image is deliberately built without virus definitions. Its
# runtime smoke test must fail closed, never report a clean verdict.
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
printf '%s\\n' "$SCANNER_OUTPUT"
if [ "$SCANNER_STATUS" -eq 0 ]; then
  echo "Scanner unexpectedly succeeded without provisioned virus definitions." >&2
  exit 1
fi
printf '%s' "$SCANNER_OUTPUT" | grep -q '"outcome":"rejected"'
if printf '%s' "$SCANNER_OUTPUT" | grep -q 'scan_clean_prototype_only'; then
  echo "Scanner emitted a clean verdict without definitions." >&2
  exit 1
fi

echo "Container smoke tests passed: parser extracted fixture; scanner failed closed without definitions."
