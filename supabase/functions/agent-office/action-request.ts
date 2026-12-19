import { Ajv } from "npm:ajv@8.17.1";
import { canonicalizeApprovalValue } from "./approval-envelope.ts";

const ajv = new Ajv({
  allErrors: true,
  strict: true,
  allowUnionTypes: false,
  coerceTypes: false,
  removeAdditional: false,
  useDefaults: false,
  validateFormats: false,
});

function inspectSchema(value: unknown, depth = 0): void {
  if (depth > 24) throw new Error("payload_schema_depth_exceeded");
  if (Array.isArray(value)) {
    for (const item of value) inspectSchema(item, depth + 1);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (key === "format") throw new Error("payload_schema_format_not_supported");
    if (key === "$ref" && (typeof child !== "string" || !(child === "#" || child.startsWith("#/")))) {
      throw new Error("payload_schema_external_ref_not_supported");
    }
    inspectSchema(child, depth + 1);
  }
}

export function validateActionPayload(schema: unknown, payload: unknown): void {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    throw new Error("payload_schema_invalid");
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(schema);
  } catch {
    throw new Error("payload_schema_invalid");
  }
  if (serialized.length > 8192) throw new Error("payload_schema_too_large");
  inspectSchema(schema);
  let validate: ReturnType<typeof ajv.compile>;
  try {
    validate = ajv.compile(schema as never);
  } catch {
    throw new Error("payload_schema_invalid");
  }
  if (!validate(payload)) throw new Error("payload_does_not_match_schema");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface ActionApprovalEnvelopeInput {
  agentId: string;
  departmentId: string;
  taskId: string;
  actionKey: string;
  toolKey: string;
  resourceType: string;
  resourceId: string | null;
  grantScope: string;
  requiredPermissionLevel: number;
  schemaVersion: number;
  catalogVersion: number;
  allowNullResourceId: boolean;
  payloadSchema: unknown;
  payload: unknown;
}

export async function buildActionApprovalEnvelope(input: ActionApprovalEnvelopeInput) {
  if (!input.agentId || !input.departmentId || !input.taskId || !input.actionKey ||
      !input.toolKey || !input.resourceType || !input.grantScope ||
      !Number.isInteger(input.requiredPermissionLevel) ||
      !Number.isInteger(input.schemaVersion) || !Number.isInteger(input.catalogVersion) ||
      (input.resourceId === null && !input.allowNullResourceId)) {
    throw new Error("action_envelope_input_invalid");
  }
  if (!input.payload || typeof input.payload !== "object" || Array.isArray(input.payload)) {
    throw new Error("action_payload_must_be_object");
  }
  validateActionPayload(input.payloadSchema, input.payload);

  const canonicalPayload = canonicalizeApprovalValue(input.payload);
  const payloadSha256 = await sha256Hex(canonicalPayload);
  const envelope = {
    agent_id: input.agentId,
    catalog_version: input.catalogVersion,
    department_id: input.departmentId,
    grant_scope: input.grantScope,
    payload_sha256: payloadSha256,
    required_permission_level: input.requiredPermissionLevel,
    requested_action: input.actionKey,
    resource_id: input.resourceId,
    resource_type: input.resourceType,
    schema_version: input.schemaVersion,
    task_id: input.taskId,
    tool_key: input.toolKey,
  };
  const canonicalEnvelope = canonicalizeApprovalValue(envelope);
  const envelopeSha256 = await sha256Hex(canonicalEnvelope);
  return {
    canonicalPayload,
    payloadSha256,
    canonicalEnvelope,
    envelopeSha256,
    envelope,
  };
}
