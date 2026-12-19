import {
  actionApprovalRequestsEnabled,
  buildActionApprovalEnvelope,
  parseActionApprovalRequest,
  validateActionPayloadSchema,
} from "./approval-request.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function assertThrows(action: () => unknown, message: string): void {
  let threw = false;
  try { action(); } catch { threw = true; }
  assert(threw, message);
}
const encoder = new TextEncoder();
const validRequest = {
  action: "request_action_approval",
  agentId: "11111111-1111-4111-8111-111111111111",
  taskId: "22222222-2222-4222-8222-222222222222",
  actionKey: "github.read",
  resourceId: "repo/example",
  grantScope: "repository:repo/example",
  requestSummary: "Read repository metadata",
  payload: { operation: "read", limit: 10 },
} as const;
const validSchema = {
  type: "object",
  properties: {
    operation: { type: "string", enum: ["read"] },
    limit: { type: "integer", minimum: 1, maximum: 50 },
  },
  required: ["operation"],
  additionalProperties: false,
  maxProperties: 2,
};

Deno.test("action approval request feature gate is strictly default-off", () => {
  assert(actionApprovalRequestsEnabled("true"), "only explicit true enables the feature");
  assert(!actionApprovalRequestsEnabled(undefined), "missing feature flag must remain disabled");
  assert(!actionApprovalRequestsEnabled("false"), "false must remain disabled");
  assert(!actionApprovalRequestsEnabled("TRUE"), "case variants must not enable the feature");
});

Deno.test("request parser accepts only the exact bounded action request contract", () => {
  const parsed = parseActionApprovalRequest(encoder.encode(JSON.stringify(validRequest)));
  assert(parsed.agentId === validRequest.agentId, "Agent ID must be retained");
  assert(parsed.actionKey === "github.read", "action key must be retained");
  assert(parsed.payload.limit === 10, "payload must be retained as validated JSON");
  assertThrows(
    () => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, requestedBy: "attacker" }))),
    "client-supplied requester identity must be rejected",
  );
  assertThrows(
    () => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, permissionLevel: 0 }))),
    "client-supplied permission threshold must be rejected",
  );
  assertThrows(
    () => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, grantScope: "repository:*" }))),
    "wildcard grant scope must be rejected",
  );
  assertThrows(
    () => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, grantScope: "repository:repo\\nname" }))),
    "control characters in grant scope must be rejected",
  );
  assertThrows(
    () => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, resourceId: "repo\\nname" }))),
    "control characters in resource ID must be rejected",
  );
});

Deno.test("request parser rejects invalid identity, action, resource and summary fields", () => {
  assertThrows(() => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, agentId: "not-a-uuid" }))),
    "invalid Agent UUID must be rejected");
  assertThrows(() => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, actionKey: "GitHub.Read" }))),
    "non-canonical action key must be rejected");
  assertThrows(() => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, resourceId: "" }))),
    "empty resource ID must be rejected");
  assertThrows(() => parseActionApprovalRequest(encoder.encode(JSON.stringify({ ...validRequest, requestSummary: " " }))),
    "empty summary must be rejected");
});

Deno.test("catalog payload schema rejects unknown fields and unsupported schema keywords", () => {
  validateActionPayloadSchema(validRequest.payload, validSchema);
  assertThrows(
    () => validateActionPayloadSchema({ operation: "read", injected: true }, validSchema),
    "additional payload properties must be rejected",
  );
  assertThrows(
    () => validateActionPayloadSchema({ operation: "delete" }, validSchema),
    "enum violations must be rejected",
  );
  assertThrows(
    () => validateActionPayloadSchema({ operation: "read", limit: 500 }, validSchema),
    "numeric bounds must be enforced",
  );
  assertThrows(
    () => validateActionPayloadSchema(validRequest.payload, { ...validSchema, patternProperties: {} }),
    "unknown schema keywords must fail closed",
  );
  assertThrows(
    () => validateActionPayloadSchema({ operation: "read" }, {
      ...validSchema,
      properties: { ...validSchema.properties, unused: { type: "string", format: "email" } },
    }),
    "unsupported keywords in unused optional property schemas must fail closed",
  );
  assertThrows(
    () => validateActionPayloadSchema(validRequest.payload, {}),
    "empty catalog schema must fail closed",
  );
});

Deno.test("canonical action envelope binds the payload and all server-derived catalog fields", async () => {
  const built = await buildActionApprovalEnvelope(
    validRequest,
    "33333333-3333-4333-8333-333333333333",
    {
      action_key: "github.read",
      tool_key: "github.read",
      resource_type: "repository",
      required_permission_level: 2,
      schema_version: 1,
      catalog_version: 7,
    },
  );
  const envelope = JSON.parse(built.canonicalEnvelope);
  assert(envelope.agent_id === validRequest.agentId, "envelope must bind Agent");
  assert(envelope.department_id === "33333333-3333-4333-8333-333333333333", "envelope must bind department");
  assert(envelope.task_id === validRequest.taskId, "envelope must bind task");
  assert(envelope.tool_key === "github.read", "envelope must bind catalog tool");
  assert(envelope.required_permission_level === 2, "permission threshold must come from catalog");
  assert(envelope.catalog_version === 7, "catalog version must be bound");
  assert(envelope.payload_sha256 === built.payloadSha256, "payload digest must be bound into envelope");
  assert(built.envelopeSha256.length === 64, "envelope digest must be SHA-256 hex");
  assert(built.canonicalEnvelope === JSON.stringify(envelope), "canonical envelope should be stable JSON");
});
