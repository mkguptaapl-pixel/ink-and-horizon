import {
  actionApprovalRequestsEnabled,
  buildActionApprovalEnvelope,
  parseActionApprovalRequest,
  resolveAdminKey,
  resolvePublishableKey,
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
};
const validSchema = {
  type: "object",
  properties: {
    operation: { type: "string", enum: ["read"] },
    limit: { type: "integer", minimum: 1, maximum: 50 },
  },
  required: ["operation"],
  additionalProperties: false,
  maxProperties: 4,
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
    () => validateActionPayloadSchema({ ...validRequest.payload, injected: true }, validSchema),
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
    () => validateActionPayloadSchema(validRequest.payload, {}),
    "empty catalog schema must fail closed",
  );
});

Deno.test("admin key resolver accepts only a named default secret or legacy server key", () => {
  assert(
    resolveAdminKey((name) => name === "SUPABASE_SECRET_KEYS"
      ? JSON.stringify({ default: "sb_secret_" + "s".repeat(32) }) : undefined)
      === "sb_secret_" + "s".repeat(32),
    "default modern secret key should resolve",
  );
  assert(
    resolveAdminKey((name) => name === "SUPABASE_SECRET_KEY" ? "sb_secret_" + "k".repeat(32) : undefined)
      === "sb_secret_" + "k".repeat(32),
    "single modern secret key should resolve",
  );
  assert(
    resolveAdminKey((name) => name === "SUPABASE_SERVICE_ROLE_KEY" ? "legacy-service-role-key-123456789" : undefined)
      === "legacy-service-role-key-123456789",
    "legacy service role key should resolve",
  );
  assert(
    resolveAdminKey((name) => name === "SUPABASE_SECRET_KEYS" ? "{invalid" : undefined) === null,
    "malformed modern secret map must fail closed without falling back",
  );
  assert(
    resolveAdminKey(() => undefined) === null,
    "missing admin key must fail closed",
  );
});

Deno.test("publishable key resolver supports current and legacy platform variables", () => {
  assert(
    resolvePublishableKey((name) => name === "SUPABASE_PUBLISHABLE_KEYS"
      ? JSON.stringify({ default: "sb_publishable_" + "p".repeat(32) }) : undefined)
      === "sb_publishable_" + "p".repeat(32),
    "default modern publishable key should resolve",
  );
  assert(
    resolvePublishableKey((name) => name === "SUPABASE_ANON_KEY" ? "legacy-anon-key-12345678901234567890" : undefined)
      === "legacy-anon-key-12345678901234567890",
    "legacy anon key should resolve",
  );
  assert(resolvePublishableKey(() => undefined) === null, "missing public key must fail closed");
});

Deno.test("canonical action envelope binds the payload and all server-derived catalog fields", async () => {
  const built = await buildActionApprovalEnvelope(
    {
      ...validRequest,
    },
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
