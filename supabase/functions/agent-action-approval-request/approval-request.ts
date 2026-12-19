import {
  canonicalizeApprovalValue,
  parseStrictApprovalJson,
} from "../agent-office/approval-envelope.ts";

export type ActionApprovalRequest = {
  action: "request_action_approval";
  agentId: string;
  taskId: string;
  actionKey: string;
  resourceId: string | null;
  grantScope: string;
  requestSummary: string;
  payload: Record<string, unknown>;
};

export type ActionCatalogEntry = {
  action_key: string;
  tool_key: string;
  resource_type: string;
  required_permission_level: number;
  schema_version: number;
  catalog_version: number;
};

export type CanonicalActionApproval = {
  canonicalPayload: string;
  payloadSha256: string;
  canonicalEnvelope: string;
  envelopeSha256: string;
};

export function actionApprovalRequestsEnabled(value: string | undefined): boolean {
  return value === "true";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ACTION_KEY = /^[a-z0-9][a-z0-9._:-]{1,119}$/;
const REQUEST_KEYS = new Set([
  "action", "agentId", "taskId", "actionKey", "resourceId",
  "grantScope", "requestSummary", "payload",
]);

function fail(message: string): never {
  throw new Error(message);
}

function plainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function boundedText(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.trim().length >= min
    && value.trim().length <= max && !value.includes("\u0000");
}

export function parseActionApprovalRequest(bytes: Uint8Array): ActionApprovalRequest {
  const input = parseStrictApprovalJson(bytes);
  const keys = Object.keys(input);
  if (keys.length !== REQUEST_KEYS.size || keys.some((key) => !REQUEST_KEYS.has(key))) {
    fail("Action approval request contains missing or unsupported fields.");
  }
  if (input.action !== "request_action_approval") {
    fail("Action approval request action is invalid.");
  }
  if (typeof input.agentId !== "string" || !UUID.test(input.agentId)
    || typeof input.taskId !== "string" || !UUID.test(input.taskId)) {
    fail("Action approval Agent and task IDs must be UUIDs.");
  }
  if (typeof input.actionKey !== "string" || !ACTION_KEY.test(input.actionKey)) {
    fail("Action approval key is invalid.");
  }
  if (input.resourceId !== null
    && (!boundedText(input.resourceId, 1, 1024) || input.resourceId.trim() !== input.resourceId
      || /[\x00-\x1f\x7f]/.test(input.resourceId))) {
    fail("Action approval resource ID is invalid.");
  }
  if (!boundedText(input.grantScope, 1, 240)
    || input.grantScope.trim() !== input.grantScope
    || /[*?\\u0000-\\u001f\\u007f]/.test(input.grantScope)) {
    fail("Action approval grant scope must be explicit and contain no wildcard.");
  }
  if (!boundedText(input.requestSummary, 2, 1000)) {
    fail("Action approval summary is invalid.");
  }
  if (!plainObject(input.payload)) {
    fail("Action approval payload must be a JSON object.");
  }

  return {
    action: "request_action_approval",
    agentId: input.agentId,
    taskId: input.taskId,
    actionKey: input.actionKey,
    resourceId: input.resourceId as string | null,
    grantScope: input.grantScope,
    requestSummary: input.requestSummary.trim(),
    payload: input.payload,
  };
}

const ROOT_SCHEMA_KEYS = new Set([
  "type", "properties", "required", "additionalProperties", "maxProperties",
]);
const PROPERTY_SCHEMA_KEYS = new Set([
  "type", "enum", "minLength", "maxLength", "minimum", "maximum",
]);
type Primitive = string | number | boolean | null;

function isPrimitive(value: unknown): value is Primitive {
  return value === null || typeof value === "string"
    || typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value));
}

function validatePrimitive(value: unknown, schema: Record<string, unknown>, name: string): void {
  const type = schema.type;
  const matches = type === "string" ? typeof value === "string"
    : type === "number" ? typeof value === "number" && Number.isFinite(value)
    : type === "integer" ? typeof value === "number" && Number.isSafeInteger(value)
    : type === "boolean" ? typeof value === "boolean"
    : type === "null" ? value === null
    : false;
  if (!matches) fail("Payload field " + name + " does not match its catalog type.");

  if (type === "string") {
    const length = Array.from(value as string).length;
    if (schema.minLength !== undefined
      && (!Number.isInteger(schema.minLength) || length < (schema.minLength as number))) {
      fail("Payload field " + name + " is shorter than the catalog minimum.");
    }
    if (schema.maxLength !== undefined
      && (!Number.isInteger(schema.maxLength) || length > (schema.maxLength as number))) {
      fail("Payload field " + name + " exceeds the catalog maximum.");
    }
  }
  if (type === "number" || type === "integer") {
    const number = value as number;
    if (schema.minimum !== undefined
      && (typeof schema.minimum !== "number" || number < schema.minimum)) {
      fail("Payload field " + name + " is below the catalog minimum.");
    }
    if (schema.maximum !== undefined
      && (typeof schema.maximum !== "number" || number > schema.maximum)) {
      fail("Payload field " + name + " exceeds the catalog maximum.");
    }
  }
  if (schema.enum !== undefined) {
    if (!Array.isArray(schema.enum) || schema.enum.length === 0 || schema.enum.length > 100
      || schema.enum.some((entry) => !isPrimitive(entry))) {
      fail("Catalog enum is invalid.");
    }
    const encoded = canonicalizeApprovalValue(value);
    if (!schema.enum.some((entry) => canonicalizeApprovalValue(entry) === encoded)) {
      fail("Payload field " + name + " is not an allowed catalog value.");
    }
  }
}

export function validateActionPayloadSchema(
  payload: Record<string, unknown>,
  schemaValue: unknown,
): void {
  if (!plainObject(schemaValue)) fail("Enabled action has no supported payload schema.");
  const schema = schemaValue;
  if (Object.keys(schema).some((key) => !ROOT_SCHEMA_KEYS.has(key))
    || schema.type !== "object" || schema.additionalProperties !== false
    || !plainObject(schema.properties)) {
    fail("Catalog payload schema is unsupported or not fail-closed.");
  }
  const properties = schema.properties;
  const propertyNames = Object.keys(properties);
  if (propertyNames.length === 0 || propertyNames.length > 64) {
    fail("Catalog payload schema must declare a bounded property set.");
  }
  if (schema.maxProperties !== undefined
    && (!Number.isInteger(schema.maxProperties) || (schema.maxProperties as number) < 1
      || (schema.maxProperties as number) > propertyNames.length)) {
    fail("Catalog maxProperties is invalid.");
  }
  for (const [name, propertySchema] of Object.entries(properties)) {
    if (!boundedText(name, 1, 80) || /[\x00-\x1f\x7f]/.test(name)
      || !plainObject(propertySchema)
      || Object.keys(propertySchema).some((key) => !PROPERTY_SCHEMA_KEYS.has(key))
      || !["string", "number", "integer", "boolean", "null"].includes(String(propertySchema.type))) {
      fail("Catalog property schema is unsupported for " + name + ".");
    }
    if (propertySchema.minLength !== undefined
      && (!Number.isInteger(propertySchema.minLength) || (propertySchema.minLength as number) < 0)) {
      fail("Catalog minimum string length is invalid.");
    }
    if (propertySchema.maxLength !== undefined
      && (!Number.isInteger(propertySchema.maxLength) || (propertySchema.maxLength as number) < 0
        || (propertySchema.maxLength as number) > 4096)) {
      fail("Catalog maximum string length is invalid.");
    }
    if (propertySchema.minimum !== undefined
      && (typeof propertySchema.minimum !== "number" || !Number.isFinite(propertySchema.minimum))) {
      fail("Catalog numeric minimum is invalid.");
    }
    if (propertySchema.maximum !== undefined
      && (typeof propertySchema.maximum !== "number" || !Number.isFinite(propertySchema.maximum))) {
      fail("Catalog numeric maximum is invalid.");
    }
    if (propertySchema.minimum !== undefined && propertySchema.maximum !== undefined
      && (propertySchema.minimum as number) > (propertySchema.maximum as number)) {
      fail("Catalog numeric range is invalid.");
    }
    if (propertySchema.enum !== undefined
      && (!Array.isArray(propertySchema.enum) || propertySchema.enum.length === 0
        || propertySchema.enum.length > 100 || propertySchema.enum.some((entry) => !isPrimitive(entry)))) {
      fail("Catalog enum is invalid.");
    }
  }
  const required = schema.required === undefined ? [] : schema.required;
  if (!Array.isArray(required) || required.some((name) => typeof name !== "string")
    || new Set(required).size !== required.length
    || required.some((name) => !Object.hasOwn(properties, name))) {
    fail("Catalog required property list is invalid.");
  }
  if (Object.keys(payload).length > ((schema.maxProperties as number | undefined) ?? propertyNames.length)) {
    fail("Action payload contains too many properties.");
  }
  for (const name of required as string[]) {
    if (!Object.hasOwn(payload, name)) fail("Required payload field is missing: " + name);
  }
  for (const [name, value] of Object.entries(payload)) {
    if (!Object.hasOwn(properties, name)) fail("Unknown payload field: " + name);
    const propertySchema = properties[name];
    if (!plainObject(propertySchema)
      || Object.keys(propertySchema).some((key) => !PROPERTY_SCHEMA_KEYS.has(key))
      || typeof propertySchema.type !== "string") {
      fail("Catalog property schema is unsupported for " + name + ".");
    }
    validatePrimitive(value, propertySchema, name);
  }
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function buildActionApprovalEnvelope(
  request: ActionApprovalRequest,
  departmentId: string,
  catalog: ActionCatalogEntry,
): Promise<CanonicalActionApproval> {
  if (!UUID.test(departmentId) || catalog.action_key !== request.actionKey
    || !ACTION_KEY.test(catalog.tool_key)
    || typeof catalog.resource_type !== "string" || catalog.resource_type.length < 1
    || catalog.resource_type.length > 80
    || !Number.isInteger(catalog.required_permission_level)
    || catalog.required_permission_level < 0 || catalog.required_permission_level > 5
    || !Number.isInteger(catalog.schema_version) || catalog.schema_version < 1
    || !Number.isInteger(catalog.catalog_version) || catalog.catalog_version < 1) {
    fail("Trusted Agent or action catalog data is invalid.");
  }

  const canonicalPayload = canonicalizeApprovalValue(request.payload);
  const payloadSha256 = await sha256Hex(canonicalPayload);
  const envelope = {
    agent_id: request.agentId,
    catalog_version: catalog.catalog_version,
    department_id: departmentId,
    grant_scope: request.grantScope,
    payload_sha256: payloadSha256,
    required_permission_level: catalog.required_permission_level,
    requested_action: request.actionKey,
    resource_id: request.resourceId,
    resource_type: catalog.resource_type,
    schema_version: catalog.schema_version,
    task_id: request.taskId,
    tool_key: catalog.tool_key,
  };
  const canonicalEnvelope = canonicalizeApprovalValue(envelope);
  const envelopeSha256 = await sha256Hex(canonicalEnvelope);
  return { canonicalPayload, payloadSha256, canonicalEnvelope, envelopeSha256 };
}

