import test from "node:test";
import assert from "node:assert/strict";
import { createWorkerGateway } from "../prototypes/worker-gateway/worker-gateway.mjs";

const scannerToken = "test-scanner-token";
const parserToken = "test-parser-token";
const revokedToken = "test-revoked-token";
const identities = new Map([
  [scannerToken, "worker.scanner01"],
  [parserToken, "worker.parser001"],
  [revokedToken, "worker.revoked01"],
]);

let now;
let registry;
let store;
let issued;
let gateway;
let leaseLookups;

function setup() {
  now = 1_800_000_000_000;
  leaseLookups = 0;
  registry = new Map([
    ["worker.scanner01", { active: true, capabilities: ["scan_validate"] }],
    ["worker.parser001", { active: true, capabilities: ["extract"] }],
    ["worker.revoked01", { active: false, capabilities: ["scan_validate"] }],
  ]);
  store = new Map();
  issued = [];
  const authenticate = async (request) => {
    const token = request?.headers?.authorization?.replace(/^Bearer /, "");
    const principalId = identities.get(token);
    if (!principalId) throw new Error("Invalid test credential");
    return { principalId };
  };
  const jobs = {
    async claim({ principalId, jobType, now: at, leaseDurationMs }) {
      const jobId = `job-${jobType}-0001`;
      if (store.has(jobId)) return null;
      const lease = {
        jobId, projectId: "project-0001", versionId: "version-0001",
        jobType, ownerPrincipalId: principalId, attemptCount: 1,
        leaseGeneration: 1, leaseExpiresAt: at + leaseDurationMs, status: "leased",
      };
      store.set(jobId, lease);
      return lease;
    },
    async getLease(jobId) { leaseLookups += 1; return store.get(jobId) ?? null; },
    async renew({ jobId, principalId, leaseGeneration, now: at, leaseDurationMs }) {
      const lease = store.get(jobId);
      if (!lease || lease.ownerPrincipalId !== principalId ||
          lease.leaseGeneration !== leaseGeneration || lease.leaseExpiresAt <= at) {
        throw new Error("stale lease");
      }
      lease.leaseExpiresAt = at + leaseDurationMs;
      return lease.leaseExpiresAt;
    },
    async complete({ jobId, principalId, leaseGeneration, now: at }) {
      const lease = store.get(jobId);
      if (!lease || lease.ownerPrincipalId !== principalId ||
          lease.leaseGeneration !== leaseGeneration || lease.leaseExpiresAt <= at) {
        throw new Error("stale lease");
      }
      lease.status = "succeeded";
      return true;
    },
    async fail({ jobId, principalId, leaseGeneration, now: at, errorCode }) {
      const lease = store.get(jobId);
      if (!lease || lease.ownerPrincipalId !== principalId ||
          lease.leaseGeneration !== leaseGeneration || lease.leaseExpiresAt <= at) {
        throw new Error("stale lease");
      }
      lease.status = "retryable";
      lease.errorCode = errorCode;
      return "retryable";
    },
    async getObjectBinding(jobId) {
      const lease = store.get(jobId);
      if (!lease) return null;
      const map = {
        scan_validate: { operation: "read_quarantine", bucket: "quarantine", objectKey: "opaque/job-0001/source.bin" },
        extract: { operation: "read_clean_original", bucket: "clean", objectKey: "opaque/job-0002/original.docx" },
        ai_review: { operation: "read_extracted_text", bucket: "derived", objectKey: "opaque/job-0003/extracted.txt" },
      };
      return map[lease.jobType];
    },
  };
  gateway = createWorkerGateway({
    authenticate,
    registry: { async get(id) { return registry.get(id) ?? null; } },
    jobs,
    clock: () => now,
    async issueObjectCapability(value) {
      issued.push(value);
      return { token: "opaque-test-capability", expiresAt: value.expiresAt };
    },
  });
}

const request = (token, body = {}) => ({
  headers: { authorization: `Bearer ${token}` },
  body,
});
const leaseRef = (lease) => ({ jobId: lease.jobId, leaseGeneration: lease.leaseGeneration });


test("unauthenticated lease requests are rejected before any job lookup", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  const before = leaseLookups;
  const invalid = request("not-a-valid-worker-token");
  await assert.rejects(
    gateway.complete(invalid, leaseRef(lease)),
    error => error.code === "WORKER_ACCESS_DENIED" && error.message === "Worker access denied",
  );
  await assert.rejects(
    gateway.complete(invalid, { jobId: "missing-job-0001", leaseGeneration: 1 }),
    error => error.code === "WORKER_ACCESS_DENIED" && error.message === "Worker access denied",
  );
  assert.equal(leaseLookups, before, "unauthenticated requests must not query whether a job exists");
});

test("scanner can claim only its assigned scan capability", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  assert.equal(lease.jobType, "scan_validate");
  await assert.rejects(gateway.claim(request(scannerToken), "extract"), /Worker access denied/g);
});

test("caller-supplied worker_id cannot impersonate another identity", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken, { worker_id: "worker.parser001" }), "scan_validate");
  assert.equal(store.get(lease.jobId).ownerPrincipalId, "worker.scanner01");
});

test("revoked worker cannot claim", async () => {
  setup();
  await assert.rejects(gateway.claim(request(revokedToken), "scan_validate"), /Worker access denied/);
});

test("wrong worker cannot renew or complete another worker lease", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  await assert.rejects(gateway.renew(request(parserToken), leaseRef(lease)), /Worker access denied/);
  await assert.rejects(gateway.complete(request(parserToken), leaseRef(lease)), /Worker access denied/);
});

test("stale fencing generation is rejected", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  const row = store.get(lease.jobId);
  row.leaseGeneration = 2;
  await assert.rejects(gateway.complete(request(scannerToken), leaseRef(lease)), /stale, expired, or owned/);
});

test("expired lease cannot renew, complete, fail or obtain file capability", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  now = lease.leaseExpiresAt;
  await assert.rejects(gateway.renew(request(scannerToken), leaseRef(lease)), /stale, expired, or owned/);
  await assert.rejects(gateway.complete(request(scannerToken), leaseRef(lease)), /stale, expired, or owned/);
  await assert.rejects(gateway.fail(request(scannerToken), leaseRef(lease), "scanner_timeout"), /stale, expired, or owned/);
  await assert.rejects(gateway.issueReadCapability(request(scannerToken), leaseRef(lease)), /stale, expired, or owned/);
});

test("object capability is exact, operation-limited and ignores caller paths", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  const capability = await gateway.issueReadCapability(
    request(scannerToken, { bucket: "other", objectKey: "arbitrary/path" }),
    leaseRef(lease),
  );
  assert.equal(capability.token, "opaque-test-capability");
  assert.equal(issued[0].bucket, "quarantine");
  assert.equal(issued[0].objectKey, "opaque/job-0001/source.bin");
  assert.equal(issued[0].operation, "read_quarantine");
});

test("capability lifetime is bounded", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  await assert.rejects(
    gateway.issueReadCapability(request(scannerToken), leaseRef(lease), 3600),
    /outside the permitted range/,
  );
});

test("complete changes lease status and prevents subsequent operations", async () => {
  setup();
  const lease = await gateway.claim(request(scannerToken), "scan_validate");
  assert.equal(await gateway.complete(request(scannerToken), leaseRef(lease)), true);
  await assert.rejects(gateway.renew(request(scannerToken), leaseRef(lease)), /stale, expired, or owned/);
});
