import test from "node:test";
import assert from "node:assert/strict";
import { createManuscriptControlPlane } from "../prototypes/manuscript-processing/control-plane.mjs";

const request = (userId = "user-00000001") => ({ verifiedTestUser: userId });
const id = (value) => value.padEnd(8, "0");
function setup(overrides = {}) {
  let now = 1_800_000_000_000;
  const calls = { upload: [], download: [], finalized: [] };
  const projects = new Map();
  const sessions = new Map();
  const versions = new Map();
  const repository = {
    async createProject(input) {
      const row = { id: "project-0001", ...input };
      projects.set(row.id, row);
      return row;
    },
    async getOwnedProject({ authorId, projectId }) {
      const row = projects.get(projectId);
      return row?.authorId === authorId ? row : null;
    },
    async createUploadSession(input) {
      const row = { id: "session-0001", ...input };
      sessions.set(row.id, row);
      return row;
    },
    async getOwnedUploadSession({ authorId, sessionId }) {
      const row = sessions.get(sessionId);
      return row?.authorId === authorId ? row : null;
    },
    async markUploadAuthorizationFailed() {},
    async finalizeAndEnqueueScan(input) {
      calls.finalized.push(input);
      const session = sessions.get(input.sessionId);
      if (session.state !== input.expectedState) return { status: "already_finalized", versionId: session.versionId };
      session.state = "quarantined";
      session.versionId = "version-0001";
      versions.set(session.versionId, { processingStatus: "quarantined", updatedAt: now });
      return { status: "quarantined", versionId: session.versionId };
    },
    async getOwnedVersionStatus({ authorId, versionId }) {
      return authorId === "author-0001" ? versions.get(versionId) ?? null : null;
    },
    async getReadyArtifact() { return null; },
    ...overrides.repository,
  };
  const control = createManuscriptControlPlane({
    verifyUser: async (req) => req.verifiedTestUser ? { userId: req.verifiedTestUser } : null,
    resolveActiveAuthor: async (userId) => ({ "user-00000001": "author-0001", "user-00000002": "author-0002" })[userId] ?? null,
    repository,
    storage: {
      async inspectObject() { return { exists: true, byteSize: 128, mediaType: "text/plain" }; },
      ...overrides.storage,
    },
    uploadAuthorizer: {
      async issue(value) {
        calls.upload.push(value);
        return { uploadUrl: "https://test.invalid/one-time-upload", expiresAt: value.expiresAt - 1000 };
      },
    },
    createOpaqueId: () => "opaque-unique-identifier-0001",
    downloadAuthorizer: {
      async issue(value) {
        calls.download.push(value);
        return { downloadUrl: "https://test.invalid/one-time-download", expiresAt: value.expiresAt };
      },
    },
    clock: () => now,
  });
  return { control, calls, projects, sessions, versions, setNow(value) { now = value; } };
}

test("project creation derives author identity from verified user", async () => {
  const { control, projects } = setup();
  const result = await control.createProject(request(), { title: "My Book", language: "English", genre: "Fiction" });
  assert.equal(result.status, "draft");
  assert.equal(projects.get(result.projectId).authorId, "author-0001");
  await assert.rejects(control.createProject(request("user-unknown"), { title: "Other", language: "English", genre: "Fiction" }));
});

test("upload session is bound to quarantine and rejects unsupported format", async () => {
  const { control, calls } = setup();
  const project = await control.createProject(request(), { title: "My Book", language: "English", genre: "Fiction" });
  const session = await control.createUploadSession(request(), project.projectId, {
    filename: "draft.txt", mediaType: "text/plain", byteSize: 128,
  });
  assert.equal(session.sessionId, "session-0001");
  assert.equal(calls.upload[0].bucket, "orvania-manuscript-quarantine");
  assert.equal(calls.upload[0].upsert, false);
  await assert.rejects(control.createUploadSession(request(), project.projectId, {
    filename: "draft.pdf", mediaType: "application/pdf", byteSize: 128,
  }), /Unsupported manuscript format/);
});

test("finalize verifies actual storage metadata and atomically delegates scan enqueue", async () => {
  const { control, calls } = setup();
  const project = await control.createProject(request(), { title: "My Book", language: "English", genre: "Fiction" });
  await control.createUploadSession(request(), project.projectId, { filename: "draft.txt", mediaType: "text/plain", byteSize: 128 });
  const result = await control.finalizeUpload(request(), "session-0001");
  assert.equal(result.status, "quarantined");
  assert.equal(calls.finalized.length, 1);
  assert.equal(calls.finalized[0].idempotencyKey, "finalize:session-0001");
});

test("finalize rejects mismatched actual object size", async () => {
  const { control } = setup({ storage: { async inspectObject() { return { exists: true, byteSize: 999, mediaType: "text/plain" }; } } });
  const project = await control.createProject(request(), { title: "My Book", language: "English", genre: "Fiction" });
  await control.createUploadSession(request(), project.projectId, { filename: "draft.txt", mediaType: "text/plain", byteSize: 128 });
  await assert.rejects(control.finalizeUpload(request(), "session-0001"), /missing or does not match/);
});

test("another author cannot finalize or inspect another author's session", async () => {
  const { control } = setup();
  const project = await control.createProject(request(), { title: "My Book", language: "English", genre: "Fiction" });
  await control.createUploadSession(request(), project.projectId, { filename: "draft.txt", mediaType: "text/plain", byteSize: 128 });
  await assert.rejects(control.finalizeUpload(request("user-00000002"), "session-0001"));
});

test("download is denied unless repository returns a ready clean artifact", async () => {
  const { control } = setup();
  await assert.rejects(control.authorizeDownload(request(), "version-0001"), /not available for download/);
});

test("status response exposes only safe status fields", async () => {
  const { control, versions } = setup();
  versions.set("version-0001", { processingStatus: "scanning", updatedAt: 123, storagePath: "secret/path", workerToken: "secret" });
  const status = await control.getVersionStatus(request(), "version-0001");
  assert.deepEqual(status, { versionId: "version-0001", status: "scanning", updatedAt: 123, errorCode: null });
});
