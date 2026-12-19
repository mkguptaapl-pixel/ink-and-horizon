import {
  buildActionApprovalEnvelope,
  validateActionApprovalRequest,
  validateActionPayload,
} from "./action-request.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function assertThrows(action: () => unknown, message: string): void {
  let threw = false;
  try { action(); } catch { threw = true; }
  assert(threw, message);
}

const validRequest = {
  action: "request_approval",
  agentId: "11111111-1111-4111-8111-111111111111",
  taskId: "22222222-2222-4222-8222-222222222222",
  actionKey: "repo.read",
  grantScope: "repository:org/repo",
  requestSummary: "Read repository metadata",
  resourceId: "org/repo",
  payload: { operation: "read" },
};

Deno.test("action approval request accepts only exact client-controlled fields", () => {
  const parsed = validateActionApprovalRequest(validRequest);
  assert(parsed.agentId === validRequest.agentId, "verified Agent target should be retained");
  assert(parsed.taskId === validRequest.taskId, "task target should be retained");
  assert(parsed.grantScope === validRequest.grantScope, "exact grant scope should be retained");
  for (const extra of [
    { requestedBy: "11111111-1111-4111-8111-111111111111" },
    { permissionLevel: 0 },
    { requiredPermissionLevel: 0 },
    { toolKey: "github.delete" },
    { resourceType: "all" },
    { catalogVersion: 999 },
    { payloadSha256: "a".repeat(64) },
    { envelopeSha256: "b".repeat(64) },
  ]) {
    assertThrows(
      () => validateActionApprovalRequest({ ...validRequest, ...extra }),
      "caller-supplied identity, permission, catalog, tool or digest fields must be rejected",
    );
  }
  assertThrows(
    () => validateActionApprovalRequest({ ...validRequest, grantScope: "repository:*" }),
    "wildcard scope must be rejected",
  );
  assertThrows(
    () => validateActionApprovalRequest({ ...validRequest, grantScope: "repository:org\nrepo" }),
    "control characters in scope must be rejected",
  );
  assertThrows(
    () => validateActionApprovalRequest({ ...validRequest, resourceId: "org\nrepo" }),
    "control characters in resource ID must be rejected",
  );
  assertThrows(
    () => validateActionApprovalRequest({ ...validRequest, actionKey: "Repo.Read" }),
    "non-canonical action keys must be rejected",
  );
  assertThrows(
    () => validateActionApprovalRequest({ ...validRequest, resourceId: null, payload: [] }),
    "payload must be a plain JSON object",
  );
});

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const catalog = {
  actionKey: "repo.read",
  toolKey: "github.read",
  resourceType: "repository",
  resourceId: "org/repo",
  grantScope: "repository:org/repo",
  requiredPermissionLevel: 3,
  schemaVersion: 1,
  catalogVersion: 1,
  allowNullResourceId: false,
  payloadSchema: {
    type: "object",
    properties: {
      operation: { type: "string", enum: ["read"] },
      path: { type: "string", minLength: 1, maxLength: 120 },
    },
    required: ["operation", "path"],
    additionalProperties: false,
  },
};

Deno.test("action payload validator enforces schema without coercion or mutation", () => {
  const payload = { operation: "read", path: "README.md" };
  validateActionPayload(catalog.payloadSchema, payload);
  assertThrows(
    () => validateActionPayload(catalog.payloadSchema, { operation: "read" }),
    "missing required properties must be rejected",
  );
  assertThrows(
    () => validateActionPayload(catalog.payloadSchema, { operation: "read", path: "README.md", force: true }),
    "additional properties must be rejected",
  );
  assertThrows(
    () => validateActionPayload({ type: "object", properties: { count: { type: "integer" } }, required: ["count"], additionalProperties: false }, { count: "3" }),
    "string values must not be coerced to numbers",
  );
  assert(payload.path === "README.md", "validation must not mutate caller payload");
});

Deno.test("action payload schemas close every nested object without misreading property names", () => {
  const closedNested = {
    type: "object",
    properties: {
      operation: { type: "string", enum: ["read"] },
      options: {
        type: "object",
        properties: { recursive: { type: "boolean" } },
        additionalProperties: false,
      },
    },
    required: ["operation", "options"],
    additionalProperties: false,
  };
  validateActionPayload(closedNested, { operation: "read", options: { recursive: true } });
  assertThrows(
    () => validateActionPayload({
      ...closedNested,
      properties: {
        ...closedNested.properties,
        options: { type: "object", properties: { recursive: { type: "boolean" } } },
      },
    }, { operation: "read", options: { recursive: true } }),
    "nested object schemas must explicitly reject additional properties",
  );
  validateActionPayload({
    type: "object",
    properties: { additionalProperties: { type: "string" } },
    additionalProperties: false,
  }, { additionalProperties: "ordinary payload field" });
  assertThrows(
    () => validateActionPayload({ type: "object", properties: { value: { type: "string" } } }, { value: "x" }),
    "root object schemas must explicitly reject additional properties",
  );
});

Deno.test("action payload schemas reject regex-based constraints", () => {
  assertThrows(
    () => validateActionPayload({
      type: "object",
      properties: { value: { type: "string", pattern: "^(a+)+$" } },
      additionalProperties: false,
    }, { value: "aaaa" }),
    "pattern constraints are disabled to avoid regex-based denial of service",
  );
  assertThrows(
    () => validateActionPayload({
      type: "object",
      patternProperties: { "^value": { type: "string" } },
      additionalProperties: false,
    }, { value: "text" }),
    "patternProperties constraints are disabled to avoid regex-based denial of service",
  );
});

Deno.test("action payload schemas reject external references and unsupported formats", () => {
  assertThrows(
    () => validateActionPayload({ type: "object", properties: { value: { $ref: "https://example.test/schema.json" } }, additionalProperties: false }, { value: "x" }),
    "external schema references must be rejected",
  );
  assertThrows(
    () => validateActionPayload({ type: "object", properties: { value: { type: "string", format: "email" } }, additionalProperties: false }, { value: "x" }),
    "unconfigured format assertions must fail closed",
  );
  assertThrows(
    () => validateActionPayload({ type: "object", unknownKeyword: true, additionalProperties: false }, {}),
    "unknown schema keywords must fail under Ajv strict mode",
  );
});

Deno.test("action envelope builder creates exact canonical payload and 12-field envelope digests", async () => {
  const result = await buildActionApprovalEnvelope({
    agentId: "11111111-1111-4111-8111-111111111111",
    departmentId: "22222222-2222-4222-8222-222222222222",
    taskId: "33333333-3333-4333-8333-333333333333",
    actionKey: catalog.actionKey,
    toolKey: catalog.toolKey,
    resourceType: catalog.resourceType,
    resourceId: catalog.resourceId,
    grantScope: catalog.grantScope,
    requiredPermissionLevel: catalog.requiredPermissionLevel,
    schemaVersion: catalog.schemaVersion,
    catalogVersion: catalog.catalogVersion,
    allowNullResourceId: catalog.allowNullResourceId,
    payloadSchema: catalog.payloadSchema,
    payload: { path: "README.md", operation: "read" },
  });
  assert(result.canonicalPayload === '{"operation":"read","path":"README.md"}',
    "payload must be RFC 8785 canonicalized");
  assert(result.payloadSha256 === await sha256Hex(result.canonicalPayload),
    "payload digest must bind exact canonical payload bytes");
  assert(result.envelopeSha256 === await sha256Hex(result.canonicalEnvelope),
    "envelope digest must bind exact canonical envelope bytes");
  const envelope = JSON.parse(result.canonicalEnvelope);
  assert(Object.keys(envelope).length === 12, "envelope must have exactly twelve fields");
  assert(envelope.agent_id === "11111111-1111-4111-8111-111111111111", "Agent ID must be bound");
  assert(envelope.tool_key === "github.read", "server-derived tool key must be bound");
  assert(envelope.grant_scope === "repository:org/repo", "exact grant scope must be bound");
  assert(envelope.payload_sha256 === result.payloadSha256, "payload digest must be included in envelope");
});

Deno.test("action envelope builder rejects null resource IDs unless catalog explicitly permits them", async () => {
  let threw = false;
  try {
    await buildActionApprovalEnvelope({
      agentId: "11111111-1111-4111-8111-111111111111",
      departmentId: "22222222-2222-4222-8222-222222222222",
      taskId: "33333333-3333-4333-8333-333333333333",
      actionKey: catalog.actionKey,
      toolKey: catalog.toolKey,
      resourceType: catalog.resourceType,
      resourceId: null,
      grantScope: catalog.grantScope,
      requiredPermissionLevel: catalog.requiredPermissionLevel,
      schemaVersion: catalog.schemaVersion,
      catalogVersion: catalog.catalogVersion,
      allowNullResourceId: false,
      payloadSchema: catalog.payloadSchema,
      payload: { operation: "read", path: "README.md" },
    });
  } catch { threw = true; }
  assert(threw, "null resource ID must be rejected when catalog forbids it");
});
