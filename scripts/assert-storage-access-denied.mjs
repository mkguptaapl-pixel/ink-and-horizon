import assert from 'node:assert/strict';

/**
 * Require a real HTTP response consistent with an access-denial outcome.
 * A missing status (DNS, TLS, timeout, connection reset) or a server error
 * must never be counted as a successful security denial.
 */
export function assertStorageAccessDenied(error, label, allowedStatuses) {
  assert.ok(error, label + ' unexpectedly succeeded; access should be denied');
  const rawStatus = error.statusCode ?? error.status;
  const status = Number(rawStatus);
  assert.ok(
    Number.isInteger(status) && allowedStatuses.includes(status),
    label + ' did not return an expected access-denial HTTP status (received: ' +
      (rawStatus === undefined ? 'no HTTP status' : String(rawStatus)) + ')'
  );
  return status;
}
