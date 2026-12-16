import assert from 'node:assert/strict';

/**
 * Require an HTTP response that represents an authorization denial.
 * Transport failures (no status) and server errors must never count as
 * successful security checks.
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
