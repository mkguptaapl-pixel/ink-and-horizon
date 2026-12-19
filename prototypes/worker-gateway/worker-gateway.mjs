/**
 * ORVANIA worker gateway policy prototype.
 *
 * This module is an adapter-driven policy layer, NOT a production authenticator,
 * HTTP server, Supabase integration, or secret store. The authenticate adapter
 * MUST derive principalId from a verified transport/database identity; never
 * from request JSON, query parameters, or a caller-supplied worker_id.
 */

const JOB_CAPABILITY = Object.freeze({
  scan_validate: "scan_validate",
  extract: "extract",
  ai_review: "ai_review",
});

const READ_OPERATION = Object.freeze({
  scan_validate: "read_quarantine",
  extract: "read_clean_original",
  ai_review: "read_extracted_text",
});

const SAFE_ID = /^[A-Za-z0-9._:-]{8,160}$/;
const MIN_LEASE_MS = 15_000;
const MAX_LEASE_MS = 300_000;
const MIN_CAPABILITY_TTL_SECONDS = 10;
const MAX_CAPABILITY_TTL_SECONDS = 120;

function deny(message = "Worker access denied") {
  const error = new Error(message);
  error.code = "WORKER_ACCESS_DENIED";
  throw error;
}

function assertAdapter(value, name) {
  if (typeof value !== "function") throw new TypeError(`${name} adapter is required`);
}

export function createWorkerGateway({
  authenticate,
  registry,
  jobs,
  issueObjectCapability,
  clock = () => Date.now(),
}) {
  assertAdapter(authenticate, "authenticate");
  if (!registry || typeof registry.get !== "function") throw new TypeError("registry.get adapter is required");
  for (const method of ["claim", "getLease", "renew", "complete", "fail", "getObjectBinding"]) {
    if (typeof jobs?.[method] !== "function") throw new TypeError(`jobs.${method} adapter is required`);
  }
  assertAdapter(issueObjectCapability, "issueObjectCapability");
  assertAdapter(clock, "clock");

  async function principalFor(request, requiredJobType = null) {
    // Trust is delegated to the transport adapter. Caller-supplied identity fields
    // are deliberately never read by this module.
    let identity;
    try {
      identity = await authenticate(request);
    } catch {
      deny("Worker access denied");
    }
    const principalId = identity?.principalId;
    if (typeof principalId !== "string" || !SAFE_ID.test(principalId)) deny("Worker access denied");
    let principal;
    try {
      principal = await registry.get(principalId);
    } catch {
      deny("Worker access denied");
    }
    if (!principal || principal.active !== true) deny("Worker access denied");
    if (requiredJobType && !principal.capabilities?.includes(JOB_CAPABILITY[requiredJobType])) {
      deny("Worker access denied");
    }
    return { principalId, principal };
  }

  function validateJobType(jobType) {
    if (!Object.hasOwn(JOB_CAPABILITY, jobType)) deny("Unsupported job type");
  }

  async function currentLease(request, leaseInput) {
    if (!leaseInput || typeof leaseInput.jobId !== "string" ||
        !Number.isSafeInteger(leaseInput.leaseGeneration) || leaseInput.leaseGeneration < 1) {
      deny("Invalid lease reference");
    }
    // Authenticate before consulting job metadata so invalid credentials cannot
    // distinguish an existing lease from a guessed or missing job identifier.
    const { principalId, principal } = await principalFor(request);
    const stored = await jobs.getLease(leaseInput.jobId);
    if (!stored) deny("Worker access denied");
    validateJobType(stored.jobType);
    if (!principal.capabilities?.includes(JOB_CAPABILITY[stored.jobType])) {
      deny("Worker access denied");
    }
    const now = clock();
    if (stored.ownerPrincipalId !== principalId ||
        stored.leaseGeneration !== leaseInput.leaseGeneration ||
        !Number.isFinite(stored.leaseExpiresAt) ||
        stored.leaseExpiresAt <= now ||
        stored.status !== "leased") {
      deny("Lease is stale, expired, or owned by another worker");
    }
    return { principalId, lease: stored, now };
  }

  return Object.freeze({
    async claim(request, jobType, leaseDurationMs = 90_000) {
      validateJobType(jobType);
      if (!Number.isInteger(leaseDurationMs) ||
          leaseDurationMs < MIN_LEASE_MS || leaseDurationMs > MAX_LEASE_MS) {
        deny("Lease duration is outside the permitted range");
      }
      const { principalId } = await principalFor(request, jobType);
      const lease = await jobs.claim({ principalId, jobType, now: clock(), leaseDurationMs });
      if (!lease) return null;
      if (lease.ownerPrincipalId !== principalId ||
          lease.jobType !== jobType ||
          !Number.isSafeInteger(lease.leaseGeneration) ||
          lease.leaseGeneration < 1) {
        deny("Job store returned an invalid lease");
      }
      return Object.freeze({
        jobId: lease.jobId,
        projectId: lease.projectId,
        versionId: lease.versionId,
        jobType: lease.jobType,
        attemptCount: lease.attemptCount,
        leaseGeneration: lease.leaseGeneration,
        leaseExpiresAt: lease.leaseExpiresAt,
      });
    },

    async renew(request, leaseInput, leaseDurationMs = 90_000) {
      if (!Number.isInteger(leaseDurationMs) ||
          leaseDurationMs < MIN_LEASE_MS || leaseDurationMs > MAX_LEASE_MS) {
        deny("Lease duration is outside the permitted range");
      }
      const { principalId, lease, now } = await currentLease(request, leaseInput);
      return jobs.renew({
        jobId: lease.jobId,
        principalId,
        leaseGeneration: lease.leaseGeneration,
        now,
        leaseDurationMs,
      });
    },

    async complete(request, leaseInput, resultCode = "completed") {
      if (typeof resultCode !== "string" || !/^[a-z0-9_:-]{1,80}$/.test(resultCode)) {
        deny("Invalid result code");
      }
      const { principalId, lease, now } = await currentLease(request, leaseInput);
      return jobs.complete({
        jobId: lease.jobId,
        principalId,
        leaseGeneration: lease.leaseGeneration,
        now,
        resultCode,
      });
    },

    async fail(request, leaseInput, errorCode, retryDelaySeconds = 60) {
      if (typeof errorCode !== "string" || !/^[a-z0-9_:-]{1,80}$/.test(errorCode) ||
          !Number.isInteger(retryDelaySeconds) || retryDelaySeconds < 1 ||
          retryDelaySeconds > 86_400) {
        deny("Invalid failure metadata");
      }
      const { principalId, lease, now } = await currentLease(request, leaseInput);
      return jobs.fail({
        jobId: lease.jobId,
        principalId,
        leaseGeneration: lease.leaseGeneration,
        now,
        errorCode,
        retryDelaySeconds,
      });
    },

    async issueReadCapability(request, leaseInput, ttlSeconds = 60) {
      if (!Number.isInteger(ttlSeconds) ||
          ttlSeconds < MIN_CAPABILITY_TTL_SECONDS ||
          ttlSeconds > MAX_CAPABILITY_TTL_SECONDS) {
        deny("Object capability lifetime is outside the permitted range");
      }
      const { principalId, lease, now } = await currentLease(request, leaseInput);
      const operation = READ_OPERATION[lease.jobType];
      const binding = await jobs.getObjectBinding(lease.jobId);
      if (!binding || binding.operation !== operation ||
          typeof binding.bucket !== "string" || typeof binding.objectKey !== "string" ||
          !binding.bucket || !binding.objectKey || binding.objectKey.startsWith("/") ||
          binding.objectKey.split("/").includes("..")) {
        deny("No valid single-object binding exists for this job");
      }
      // Object path comes only from trusted job metadata, never from request input.
      return issueObjectCapability({
        principalId,
        jobId: lease.jobId,
        leaseGeneration: lease.leaseGeneration,
        bucket: binding.bucket,
        objectKey: binding.objectKey,
        operation,
        expiresAt: now + ttlSeconds * 1000,
      });
    },
  });
}

export const WORKER_CAPABILITIES = Object.freeze({
  scanner: Object.freeze(["scan_validate"]),
  parser: Object.freeze(["extract"]),
  ai: Object.freeze(["ai_review"]),
});
