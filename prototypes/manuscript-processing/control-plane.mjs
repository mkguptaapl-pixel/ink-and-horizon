/**
 * ORVANIA manuscript control-plane policy prototype.
 * Adapter-driven reference implementation; not an HTTP server or Supabase SDK integration.
 * All repository mutations that affect ownership/state/job creation must be transactional.
 */

const ALLOWED_FORMATS = Object.freeze({
  "text/plain": "txt",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.oasis.opendocument.text": "odt",
});
const MAX_BYTES = 50 * 1024 * 1024;
const SESSION_TTL_MS = 10 * 60 * 1000;
const SAFE_TITLE = 200;
const SAFE_TEXT = 2000;

function deny(message = "Request cannot be authorized", code = "CONTROL_PLANE_DENIED") {
  const error = new Error(message);
  error.code = code;
  throw error;
}
function requiredAdapter(value, name) {
  if (typeof value !== "function") throw new TypeError(`${name} adapter is required`);
}
function boundedText(value, name, max, optional = false) {
  if (optional && (value === undefined || value === null || value === "")) return null;
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    deny(`Invalid ${name}`, "INVALID_INPUT");
  }
  return value.trim();
}
function safeId(value) {
  return typeof value === "string" && /^[A-Za-z0-9._:-]{8,160}$/.test(value);
}

export function createManuscriptControlPlane({
  verifyUser,
  resolveActiveAuthor,
  repository,
  storage,
  uploadAuthorizer,
  downloadAuthorizer,
  createOpaqueId,
  clock = () => Date.now(),
}) {
  requiredAdapter(verifyUser, "verifyUser");
  requiredAdapter(resolveActiveAuthor, "resolveActiveAuthor");
  requiredAdapter(clock, "clock");
  for (const method of [
    "getOwnedProject", "createProject", "createUploadSession",
    "getOwnedUploadSession", "finalizeAndEnqueueScan", "getOwnedVersionStatus",
    "getReadyArtifact",
  ]) {
    if (typeof repository?.[method] !== "function") throw new TypeError(`repository.${method} adapter is required`);
  }
  requiredAdapter(storage?.inspectObject, "storage.inspectObject");
  requiredAdapter(uploadAuthorizer?.issue, "uploadAuthorizer.issue");
  requiredAdapter(downloadAuthorizer?.issue, "downloadAuthorizer.issue");
  requiredAdapter(createOpaqueId, "createOpaqueId");

  async function ownerFor(request) {
    const verified = await verifyUser(request);
    if (!verified || !safeId(verified.userId)) deny("Unauthenticated");
    const authorId = await resolveActiveAuthor(verified.userId);
    if (!safeId(authorId)) deny("Active author account required");
    return { userId: verified.userId, authorId };
  }

  return Object.freeze({
    async createProject(request, input = {}) {
      const { authorId } = await ownerFor(request);
      const project = await repository.createProject({
        authorId,
        title: boundedText(input.title, "title", SAFE_TITLE),
        language: boundedText(input.language, "language", 40),
        genre: boundedText(input.genre, "genre", 80),
        notes: boundedText(input.notes, "notes", SAFE_TEXT, true),
        initialStatus: "draft",
      });
      if (!project || !safeId(project.id)) deny("Project creation failed");
      return Object.freeze({ projectId: project.id, title: project.title, status: "draft" });
    },

    async createUploadSession(request, projectId, input = {}) {
      const { authorId } = await ownerFor(request);
      if (!safeId(projectId)) deny("Invalid project reference", "INVALID_INPUT");
      const project = await repository.getOwnedProject({ authorId, projectId });
      if (!project) deny();

      const filename = boundedText(input.filename, "filename", 180);
      if (filename.includes("/") || filename.includes("\\") || filename === "." || filename === "..") {
        deny("Invalid filename", "INVALID_INPUT");
      }
      const extension = filename.split(".").pop().toLowerCase();
      const mediaType = input.mediaType;
      if (!Object.hasOwn(ALLOWED_FORMATS, mediaType) || ALLOWED_FORMATS[mediaType] !== extension) {
        deny("Unsupported manuscript format", "INVALID_INPUT");
      }
      if (!Number.isSafeInteger(input.byteSize) || input.byteSize < 1 || input.byteSize > MAX_BYTES) {
        deny("Manuscript size is outside the permitted limit", "INVALID_INPUT");
      }

      const now = clock();
      const opaqueObjectId = createOpaqueId();
      if (!safeId(opaqueObjectId)) deny("Opaque object identifier adapter returned an invalid ID");
      const session = await repository.createUploadSession({
        authorId, projectId, filename, mediaType, declaredByteSize: input.byteSize,
        bucket: "orvania-manuscript-quarantine",
        objectKey: `quarantine/${projectId}/${opaqueObjectId}/source.${extension}`,
        expiresAt: now + SESSION_TTL_MS,
        state: "upload_authorized",
      });
      const objectParts = typeof session?.objectKey === "string" ? session.objectKey.split("/") : [];
      if (!session || !safeId(session.id) || session.authorId !== authorId ||
          session.projectId !== projectId || session.filename !== filename ||
          session.mediaType !== mediaType || session.declaredByteSize !== input.byteSize ||
          !Number.isFinite(session.expiresAt) || session.expiresAt <= now ||
          session.expiresAt > now + SESSION_TTL_MS ||
          session.bucket !== "orvania-manuscript-quarantine" ||
          objectParts.length !== 4 || objectParts[0] !== "quarantine" ||
          objectParts[1] !== projectId || !safeId(objectParts[2]) ||
          objectParts[3] !== `source.${extension}`) {
        deny("Upload session creation failed or returned an inconsistent binding");
      }

      try {
        const capability = await uploadAuthorizer.issue({
          bucket: session.bucket,
          objectKey: session.objectKey,
          expiresAt: session.expiresAt,
          upsert: false,
          maxBytes: MAX_BYTES,
          contentType: mediaType,
        });
        let uploadUrl;
        try { uploadUrl = new URL(capability?.uploadUrl); } catch { deny("Upload authorization adapter returned an invalid URL"); }
        if (uploadUrl.protocol !== "https:" || !Number.isFinite(capability.expiresAt) ||
            capability.expiresAt <= now || capability.expiresAt > session.expiresAt) {
          deny("Upload authorization adapter returned an invalid capability");
        }
        return Object.freeze({
          sessionId: session.id,
          uploadUrl: capability.uploadUrl,
          expiresAt: capability.expiresAt,
          maxBytes: MAX_BYTES,
          allowedMediaType: mediaType,
        });
      } catch (error) {
        await repository.markUploadAuthorizationFailed?.({ sessionId: session.id });
        throw error;
      }
    },

    async finalizeUpload(request, sessionId) {
      const { authorId } = await ownerFor(request);
      if (!safeId(sessionId)) deny("Invalid upload session", "INVALID_INPUT");
      const session = await repository.getOwnedUploadSession({ authorId, sessionId });
      if (!session) deny();
      if (session.state === "finalized" || session.state === "quarantined") {
        return Object.freeze({ versionId: session.versionId, status: "quarantined", alreadyFinalized: true });
      }
      const now = clock();
      if (session.state !== "upload_authorized" || session.expiresAt <= now) {
        deny("Upload session is expired or not finalizable");
      }
      if (session.bucket !== "orvania-manuscript-quarantine" ||
          typeof session.objectKey !== "string" || !session.objectKey.startsWith("quarantine/")) {
        deny("Upload session object binding is invalid");
      }

      // Read actual object metadata from trusted Storage adapter, never from browser claims.
      const object = await storage.inspectObject({ bucket: session.bucket, objectKey: session.objectKey });
      if (!object || object.exists !== true || !Number.isSafeInteger(object.byteSize) ||
          object.byteSize < 1 || object.byteSize > MAX_BYTES ||
          object.byteSize !== session.declaredByteSize) {
        deny("Uploaded object is missing or does not match the authorized size");
      }
      if (object.mediaType !== undefined && object.mediaType !== null &&
          object.mediaType !== session.mediaType) {
        deny("Uploaded object media type does not match the authorized session");
      }

      // This repository operation MUST atomically insert version metadata, enqueue one
      // scan outbox event, append audit, and move the session to quarantined.
      const finalized = await repository.finalizeAndEnqueueScan({
        authorId, sessionId, expectedState: "upload_authorized",
        observedByteSize: object.byteSize,
        observedMediaType: object.mediaType ?? null,
        finalizedAt: now,
        idempotencyKey: `finalize:${sessionId}`,
      });
      if (!finalized || !safeId(finalized.versionId) ||
          !["quarantined", "already_finalized"].includes(finalized.status)) {
        deny("Upload finalization could not be confirmed");
      }
      return Object.freeze({
        versionId: finalized.versionId,
        status: "quarantined",
        alreadyFinalized: finalized.status === "already_finalized",
      });
    },

    async getVersionStatus(request, versionId) {
      const { authorId } = await ownerFor(request);
      if (!safeId(versionId)) deny("Invalid version reference", "INVALID_INPUT");
      const status = await repository.getOwnedVersionStatus({ authorId, versionId });
      if (!status) deny();
      return Object.freeze({
        versionId,
        status: status.processingStatus,
        updatedAt: status.updatedAt,
        errorCode: status.safeErrorCode ?? null,
      });
    },

    async authorizeDownload(request, versionId) {
      const { authorId } = await ownerFor(request);
      if (!safeId(versionId)) deny("Invalid version reference", "INVALID_INPUT");
      const artifact = await repository.getReadyArtifact({ authorId, versionId });
      if (!artifact || artifact.processingStatus !== "ready" ||
          artifact.bucket !== "orvania-manuscript-clean" ||
          typeof artifact.objectKey !== "string" || !artifact.objectKey.startsWith("clean/")) {
        deny("Manuscript is not available for download");
      }
      const requestedExpiry = clock() + 60_000;
      const capability = await downloadAuthorizer.issue({
        bucket: artifact.bucket,
        objectKey: artifact.objectKey,
        expiresAt: requestedExpiry,
        operation: "read",
      });
      let downloadUrl;
      try { downloadUrl = new URL(capability?.downloadUrl); } catch { deny("Download authorization returned an invalid URL"); }
      if (downloadUrl.protocol !== "https:" || !Number.isFinite(capability.expiresAt) ||
          capability.expiresAt <= clock() || capability.expiresAt > requestedExpiry) {
        deny("Download authorization failed");
      }
      return Object.freeze({ downloadUrl: capability.downloadUrl, expiresAt: capability.expiresAt });
    },
  });
}

