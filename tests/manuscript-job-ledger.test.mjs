import assert from 'node:assert/strict';
import test from 'node:test';
import { ManuscriptJobLedger } from '../scripts/manuscript-job-ledger.mjs';

function setup(options = {}) {
  let now = 1_000_000;
  const ledger = new ManuscriptJobLedger({ clock: () => now, ...options });
  return { ledger, advance: ms => { now += ms; } };
}

function enqueue(ledger, overrides = {}) {
  return ledger.enqueue({
    operation: 'scan',
    authorId: 'server-author-A',
    versionId: 'version-001',
    sourceSha256: 'a'.repeat(64),
    idempotencyKey: 'scan:version-001:' + 'a'.repeat(64),
    ...overrides
  });
}

test('duplicate delivery is idempotent and queue envelope contains only opaque job ID', () => {
  const { ledger } = setup();
  const first = enqueue(ledger);
  const second = enqueue(ledger);
  assert.equal(first.created, true);
  assert.equal(second.created, false);
  assert.equal(second.job.id, first.job.id);
  assert.deepEqual(Object.keys(first.message).sort(), ['job_id', 'schema_version']);
  assert.equal(JSON.stringify(first.message).includes('server-author-A'), false);
  assert.equal('leaseToken' in first.job, false);
  assert.equal('authorId' in first.job, false);
});


test('idempotency keys are scoped to each author', () => {
  const { ledger } = setup();
  const authorA = enqueue(ledger);
  const authorB = enqueue(ledger, { authorId: 'server-author-B' });
  assert.notEqual(authorA.job.id, authorB.job.id);
  assert.equal(authorB.created, true);
});

test('only one worker can claim a queued job', () => {
  const { ledger } = setup();
  const queued = enqueue(ledger);
  const first = ledger.claim({ workerId: 'scanner-1' });
  const second = ledger.claim({ workerId: 'scanner-2' });
  assert.equal(first.job.id, queued.job.id);
  assert.equal(second, null);
});

test('valid lease completes a job and removes worker lease data', () => {
  const { ledger } = setup();
  enqueue(ledger);
  const claim = ledger.claim({ workerId: 'scanner-1' });
  const done = ledger.complete({ jobId: claim.job.id, leaseToken: claim.leaseToken, result: { verdict: 'clean-prototype' } });
  assert.equal(done.status, 'succeeded');
  assert.equal(done.result.verdict, 'clean-prototype');
  assert.equal(done.workerId, null);
  assert.equal('leaseToken' in done, false);
});

test('expired lease is reclaimed and stale worker cannot commit', () => {
  const { ledger, advance } = setup();
  enqueue(ledger);
  const oldClaim = ledger.claim({ workerId: 'scanner-old', leaseMs: 1_000 });
  advance(1_001);
  const reclaimed = ledger.reclaimExpired();
  assert.equal(reclaimed[0].status, 'retry_wait');
  assert.throws(() => ledger.complete({ jobId: oldClaim.job.id, leaseToken: oldClaim.leaseToken }), /stale|expired/);
  const newClaim = ledger.claim({ workerId: 'scanner-new' });
  assert.notEqual(newClaim.leaseToken, oldClaim.leaseToken);
  assert.equal(ledger.complete({ jobId: newClaim.job.id, leaseToken: newClaim.leaseToken }).status, 'succeeded');
});

test('retryable failures are bounded and exhausted jobs enter dead letter', () => {
  const { ledger } = setup();
  enqueue(ledger, { maxAttempts: 2 });
  let claim = ledger.claim({ workerId: 'worker-1' });
  assert.equal(ledger.fail({ jobId: claim.job.id, leaseToken: claim.leaseToken, errorCode: 'temporary_error' }).status, 'retry_wait');
  claim = ledger.claim({ workerId: 'worker-2' });
  assert.equal(ledger.fail({ jobId: claim.job.id, leaseToken: claim.leaseToken, errorCode: 'temporary_error' }).status, 'dead_letter');
  assert.equal(ledger.claim({ workerId: 'worker-3' }), null);
});

test('permanent rejection is terminal and not retried', () => {
  const { ledger } = setup();
  enqueue(ledger);
  const claim = ledger.claim({ workerId: 'parser-1' });
  const rejected = ledger.fail({ jobId: claim.job.id, leaseToken: claim.leaseToken, errorCode: 'unsafe_archive', retryable: false });
  assert.equal(rejected.status, 'rejected');
  assert.equal(ledger.claim({ workerId: 'parser-2' }), null);
});

test('author queued-job quota is enforced and terminal jobs release quota', () => {
  const { ledger } = setup({ maxJobsPerAuthor: 1 });
  enqueue(ledger);
  assert.throws(() => enqueue(ledger, { operation: 'extract', idempotencyKey: 'extract:version-001' }), /quota/);
  const claim = ledger.claim({ workerId: 'scanner-1' });
  ledger.complete({ jobId: claim.job.id, leaseToken: claim.leaseToken });
  assert.equal(enqueue(ledger, { operation: 'extract', idempotencyKey: 'extract:version-001' }).created, true);
});

test('invalid digest and client-controlled missing author mapping are rejected', () => {
  const { ledger } = setup();
  assert.throws(() => enqueue(ledger, { sourceSha256: 'bad' }), /SHA-256/);
  assert.throws(() => ledger.enqueue({ operation: 'scan', versionId: 'v', idempotencyKey: 'x' }), /authorId/);
});
