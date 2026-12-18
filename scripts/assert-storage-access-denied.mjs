import assert from 'node:assert/strict';

/**
 * Require an HTTP response that represents an authorization denial.
 * Transport failures (no status) and server errors must never count as
 * successful security checks. Include safe Storage error details so a
 * rejected request can be diagnosed without weakening accepted statuses.
 */
export function assertStorageAccessDenied(error, label, allowedStatuses) {
  assert.ok(error, label + ' unexpectedly succeeded; access should be denied');
  const rawStatus = error.statusCode ?? error.status;
  const status = Number(rawStatus);
  const details = [
    error.name ? 'name=' + String(error.name) : null,
    error.message ? 'message=' + String(error.message) : null,
    error.error ? 'error=' + String(error.error) : null,
  ].filter(Boolean).join('; ');
  assert.ok(
    Number.isInteger(status) && allowedStatuses.includes(status),
    label + ' did not return an expected access-denial HTTP status (received: ' +
      (rawStatus === undefined ? 'no HTTP status' : String(rawStatus)) +
      (details ? '; ' + details : '') + ')'
  );
  return status;
}
