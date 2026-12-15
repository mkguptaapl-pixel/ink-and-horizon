import { randomUUID } from 'node:crypto';

const OPERATIONS = new Set(['scan', 'extract', 'review']);
const TERMINAL = new Set(['succeeded', 'rejected', 'dead_letter']);

function requiredString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(label + ' is required');
  }
  return value.trim();
}

function publicJob(job) {
  const { leaseToken, authorId, ...safe } = job;
  return structuredClone(safe);
}

/**
 * In-memory prototype only. It is deliberately not a durable queue and must
 * never be used for production manuscripts or as a security boundary.
 */
export class ManuscriptJobLedger {
  #jobs = new Map();
  #idempotency = new Map();
  #clock;
  #maxJobsPerAuthor;
  #defaultMaxAttempts;
  #defaultLeaseMs;

  constructor({
    clock = () => Date.now(),
    maxJobsPerAuthor = 10,
    defaultMaxAttempts = 3,
    defaultLeaseMs = 30_000
  } = {}) {
    this.#clock = clock;
    this.#maxJobsPerAuthor = maxJobsPerAuthor;
    this.#defaultMaxAttempts = defaultMaxAttempts;
    this.#defaultLeaseMs = defaultLeaseMs;
  }

  enqueue({ operation, authorId, versionId, sourceSha256, idempotencyKey, maxAttempts }) {
    if (!OPERATIONS.has(operation)) throw new TypeError('Unsupported job operation');
    authorId = requiredString(authorId, 'Server-derived authorId');
    versionId = requiredString(versionId, 'versionId');
    idempotencyKey = requiredString(idempotencyKey, 'idempotencyKey');
    if (sourceSha256 !== undefined && !/^[a-f0-9]{64}$/.test(sourceSha256)) {
      throw new TypeError('sourceSha256 must be a lowercase SHA-256 digest');
    }
    const existingId = this.#idempotency.get(operation + ':' + authorId + ':' + idempotencyKey);
    if (existingId) return { created: false, job: publicJob(this.#jobs.get(existingId)), message: { job_id: existingId, schema_version: 1 } };

    const authorJobs = [...this.#jobs.values()].filter(job =>
      job.authorId === authorId && !TERMINAL.has(job.status)
    ).length;
    if (authorJobs >= this.#maxJobsPerAuthor) throw new Error('Author queued-job quota exceeded');

    const attempts = maxAttempts ?? this.#defaultMaxAttempts;
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 10) {
      throw new TypeError('maxAttempts must be an integer between 1 and 10');
    }

    const id = randomUUID();
    const job = {
      id, operation, authorId, versionId, sourceSha256: sourceSha256 ?? null,
      idempotencyKey, status: 'queued', attempts: 0, maxAttempts: attempts,
      availableAt: this.#clock(), createdAt: this.#clock(),
      startedAt: null, completedAt: null, leaseExpiresAt: null,
      workerId: null, leaseToken: null, lastErrorCode: null, result: null
    };
    this.#jobs.set(id, job);
    this.#idempotency.set(operation + ':' + authorId + ':' + idempotencyKey, id);
    // Queue envelope intentionally contains no author, file, path, or credential data.
    return { created: true, job: publicJob(job), message: { job_id: id, schema_version: 1 } };
  }

  claim({ workerId, leaseMs = this.#defaultLeaseMs }) {
    workerId = requiredString(workerId, 'workerId');
    if (!Number.isInteger(leaseMs) || leaseMs < 1_000 || leaseMs > 15 * 60_000) {
      throw new TypeError('leaseMs must be between 1000 and 900000 milliseconds');
    }
    const now = this.#clock();
    const job = [...this.#jobs.values()]
      .filter(item => ['queued', 'retry_wait'].includes(item.status) && item.availableAt <= now)
      .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))[0];
    if (!job) return null;
    job.status = 'running';
    job.attempts += 1;
    job.startedAt = now;
    job.workerId = workerId;
    job.leaseToken = randomUUID();
    job.leaseExpiresAt = now + leaseMs;
    return { job: publicJob(job), leaseToken: job.leaseToken };
  }

  heartbeat({ jobId, leaseToken, leaseMs = this.#defaultLeaseMs }) {
    const job = this.#requireCurrentLease(jobId, leaseToken);
    if (!Number.isInteger(leaseMs) || leaseMs < 1_000 || leaseMs > 15 * 60_000) {
      throw new TypeError('leaseMs must be between 1000 and 900000 milliseconds');
    }
    job.leaseExpiresAt = this.#clock() + leaseMs;
    return publicJob(job);
  }

  complete({ jobId, leaseToken, result }) {
    const job = this.#requireCurrentLease(jobId, leaseToken);
    job.status = 'succeeded';
    job.result = result === undefined ? null : structuredClone(result);
    job.completedAt = this.#clock();
    this.#clearLease(job);
    return publicJob(job);
  }

  fail({ jobId, leaseToken, errorCode, retryable = true, retryDelayMs = 0 }) {
    const job = this.#requireCurrentLease(jobId, leaseToken);
    job.lastErrorCode = requiredString(errorCode, 'errorCode').slice(0, 80);
    if (!retryable) {
      job.status = 'rejected';
      job.completedAt = this.#clock();
    } else if (job.attempts >= job.maxAttempts) {
      job.status = 'dead_letter';
      job.completedAt = this.#clock();
    } else {
      if (!Number.isInteger(retryDelayMs) || retryDelayMs < 0 || retryDelayMs > 24 * 60 * 60_000) {
        throw new TypeError('retryDelayMs must be between 0 and 86400000 milliseconds');
      }
      job.status = 'retry_wait';
      job.availableAt = this.#clock() + retryDelayMs;
    }
    this.#clearLease(job);
    return publicJob(job);
  }

  reclaimExpired() {
    const now = this.#clock();
    const reclaimed = [];
    for (const job of this.#jobs.values()) {
      if (job.status !== 'running' || job.leaseExpiresAt > now) continue;
      job.lastErrorCode = 'worker_lease_expired';
      if (job.attempts >= job.maxAttempts) {
        job.status = 'dead_letter';
        job.completedAt = now;
      } else {
        job.status = 'retry_wait';
        job.availableAt = now;
      }
      this.#clearLease(job);
      reclaimed.push(publicJob(job));
    }
    return reclaimed;
  }

  get(jobId) {
    const job = this.#jobs.get(requiredString(jobId, 'jobId'));
    return job ? publicJob(job) : null;
  }

  #requireCurrentLease(jobId, leaseToken) {
    const job = this.#jobs.get(requiredString(jobId, 'jobId'));
    if (!job || job.status !== 'running' || !leaseToken || job.leaseToken !== leaseToken) {
      throw new Error('Worker lease is invalid or stale');
    }
    if (job.leaseExpiresAt <= this.#clock()) {
      throw new Error('Worker lease has expired');
    }
    return job;
  }

  #clearLease(job) {
    job.leaseToken = null;
    job.leaseExpiresAt = null;
    job.workerId = null;
  }
}
