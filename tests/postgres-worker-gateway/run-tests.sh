#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:=127.0.0.1}"
: "${PGPORT:=5432}"
: "${PGDATABASE:=postgres}"
: "${PGUSER:=postgres}"
: "${PGPASSWORD:?PGPASSWORD must be set for disposable CI database}"

export PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD
psql -v ON_ERROR_STOP=1 -f tests/postgres-worker-gateway/setup.sql

worker_psql() {
  local role="$1"; shift
  PGPASSWORD='orvania-test-only' psql -X -v ON_ERROR_STOP=1 -h "$PGHOST" -p "$PGPORT" -U "$role" -d "$PGDATABASE" "$@"
}

# Two independent logins race for a single queued job. Exactly one can lease it.
worker_psql orvania_test_scanner_a -Atc "select job_id || ':' || lease_generation from orvania_worker_test.claim_next('scan_validate', 60)" > /tmp/orvania-claim-a.txt &
pid_a=$!
worker_psql orvania_test_scanner_b -Atc "select job_id || ':' || lease_generation from orvania_worker_test.claim_next('scan_validate', 60)" > /tmp/orvania-claim-b.txt &
pid_b=$!
wait "$pid_a"
wait "$pid_b"
claims="$(cat /tmp/orvania-claim-a.txt /tmp/orvania-claim-b.txt | sed '/^$/d' | wc -l | tr -d ' ')"
test "$claims" = "1"

if [ -s /tmp/orvania-claim-a.txt ]; then
  first_role="orvania_test_scanner_a"
  other_role="orvania_test_scanner_b"
  claim="$(cat /tmp/orvania-claim-a.txt)"
else
  first_role="orvania_test_scanner_b"
  other_role="orvania_test_scanner_a"
  claim="$(cat /tmp/orvania-claim-b.txt)"
fi
job_id="${claim%%:*}"
generation="${claim##*:}"

# Direct table access is denied to worker logins.
if worker_psql "$first_role" -Atc "select count(*) from orvania_worker_test.jobs" >/dev/null 2>&1; then
  echo "FAIL: worker unexpectedly read the job table" >&2
  exit 1
fi

# The other scanner cannot complete a lease it does not own.
if worker_psql "$other_role" -Atc "select orvania_worker_test.complete_job('$job_id', $generation)" >/dev/null 2>&1; then
  echo "FAIL: non-owner completed another worker's lease" >&2
  exit 1
fi

# Force expiry, reclaim with the other worker and verify fencing generation increases.
psql -v ON_ERROR_STOP=1 -c "update orvania_worker_test.jobs set lease_expires_at = clock_timestamp() - interval '1 second' where id = '$job_id'"
reclaimed="$(worker_psql "$other_role" -Atc "select job_id || ':' || lease_generation from orvania_worker_test.claim_next('scan_validate', 60)")"
new_generation="${reclaimed##*:}"
test "$new_generation" -gt "$generation"

if worker_psql "$first_role" -Atc "select orvania_worker_test.complete_job('$job_id', $generation)" >/dev/null 2>&1; then
  echo "FAIL: stale fencing generation completed reclaimed job" >&2
  exit 1
fi

# Parser cannot claim scanner work.
if worker_psql orvania_test_parser -Atc "select * from orvania_worker_test.claim_next('scan_validate', 60)" >/dev/null 2>&1; then
  echo "FAIL: parser claimed scanner job" >&2
  exit 1
fi

# Give scanner A a separate active lease, then revoke it. Revocation must
# invalidate claim, heartbeat and completion, not only future claim requests.
psql -v ON_ERROR_STOP=1 -c "insert into orvania_worker_test.jobs(id, job_type, status, max_attempts) values ('10000000-0000-4000-8000-000000000002', 'scan_validate', 'queued', 3)"
revocation_claim="$(worker_psql orvania_test_scanner_a -Atc "select job_id || ':' || lease_generation from orvania_worker_test.claim_next('scan_validate', 60)")"
revocation_job_id="${revocation_claim%%:*}"
revocation_generation="${revocation_claim##*:}"
test -n "$revocation_job_id"

psql -v ON_ERROR_STOP=1 -c "update orvania_worker_test.worker_principals set active = false where login_role = 'orvania_test_scanner_a'"
if worker_psql orvania_test_scanner_a -Atc "select * from orvania_worker_test.claim_next('scan_validate', 60)" >/dev/null 2>&1; then
  echo "FAIL: revoked worker claimed a job" >&2
  exit 1
fi
if worker_psql orvania_test_scanner_a -Atc "select orvania_worker_test.renew_lease('$revocation_job_id', $revocation_generation, 60)" >/dev/null 2>&1; then
  echo "FAIL: revoked worker renewed an existing lease" >&2
  exit 1
fi
if worker_psql orvania_test_scanner_a -Atc "select orvania_worker_test.complete_job('$revocation_job_id', $revocation_generation)" >/dev/null 2>&1; then
  echo "FAIL: revoked worker completed an existing lease" >&2
  exit 1
fi

echo "PostgreSQL worker identity integration tests passed."
