import { Ajv } from "npm:ajv@8.17.1";
import { canonicalizeApprovalValue } from "./approval-envelope.ts";

export interface ValidatedActionApprovalRequest {
  agentId: string;
  taskId: string;
  actionKey: string;
  grantScope: string;
  requestSummary: string;
  resourceId: string | null;
  payload: Record<string, unknown>;
}

const ACTION_REQUEST_KEYS = new Set([
  "action", "agentId", "taskId", "actionKey", "grantScope",
  "requestSummary", "resourceId", "payload",
]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ACTION_KEY_PATTERN = /^[a-z][a-z0-9._:-]{1,119}$/;
const CONTROL_CHARACTERS = /[\x00-\x1f\x7f]/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function validateActionApprovalRequest(value: unknown): ValidatedActionApprovalRequest {
  if (!isPlainObject(value)) throw new Error("action_request_invalid");
  const keys = Object.keys(value);
  if (keys.length !== ACTION_REQUEST_KEYS.size || keys.some((key) => !ACTION_REQUEST_KEYS.has(key))) {
    throw new Error("action_request_fields_invalid");
  }
  if (value.action !== "request_approval") throw new Error("action_request_action_invalid");
  if (typeof value.agentId !== "string" || !UUID_PATTERN.test(value.agentId)
    || typeof value.taskId !== "string" || !UUID_PATTERN.test(value.taskId)) {
    throw new Error("action_request_identity_invalid");
  }
  if (typeof value.actionKey !== "string" || !ACTION_KEY_PATTERN.test(value.actionKey)) {
    throw new Error("action_request_key_invalid");
  }
  if (typeof value.grantScope !== "string" || value.grantScope.length < 1
    || value.grantScope.length > 240 || value.grantScope.trim() !== value.grantScope
    || /[*?]/.test(value.grantScope) || CONTROL_CHARACTERS.test(value.grantScope)) {
    throw new Error("action_request_scope_invalid");
  }
  if (typeof value.requestSummary !== "string" || value.requestSummary.trim().length < 2
    || value.requestSummary.trim().length > 1000 || value.requestSummary.includes("\u0000")) {
    throw new Error("action_request_summary_invalid");
  }
  if (value.resourceId !== null && (typeof value.resourceId !== "string"
    || value.resourceId.length < 1 || value.resourceId.length > 1024
    || value.resourceId.trim() !== value.resourceId
    || CONTROL_CHARACTERS.test(value.resourceId))) {
    throw new Error("action_request_resource_invalid");
  }
  if (!isPlainObject(value.payload)) throw new Error("action_request_payload_invalid");

  return {
    agentId: value.agentId,
    taskId: value.taskId,
    actionKey: value.actionKey,
    grantScope: value.grantScope,
    requestSummary: value.requestSummary.trim(),
    resourceId: value.resourceId as string | null,
    payload: value.payload,
  };
}

const ajv = new Ajv({
  allErrors: false,
  strict: true,
  allowUnionTypes: false,
  coerceTypes: false,
  removeAdditional: false,
  useDefaults: false,
  validateFormats: false,
});

const SCHEMA_MAP_KEYWORDS = new Set([
  "properties", "$defs", "definitions", "dependentSchemas",
]);
const SCHEMA_SINGLE_KEYWORDS = new Set([
  "contains", "not", "if", "then", "else", "propertyNames", "contentSchema",
]);
const SCHEMA_ARRAY_KEYWORDS = new Set(["allOf", "anyOf", "oneOf", "prefixItems"]);

function inspectSchema(value: unknown, depth = 0): void {
  if (depth > 24) throw new Error("payload_schema_depth_exceeded");
  if (value === false) return;
  if (value === true) throw new Error("payload_schema_unconstrained_boolean");
  if (!isPlainObject(value)) throw new Error("payload_schema_invalid_node");

  const schemaObject = value;
  if (Object.prototype.hasOwnProperty.call(schemaObject, "format")) {
    throw new Error("payload_schema_format_not_supported");
  }
  if (Object.prototype.hasOwnProperty.call(schemaObject, "pattern") ||
      Object.prototype.hasOwnProperty.call(schemaObject, "patternProperties")) {
    throw new Error("payload_schema_regex_not_supported");
  }
  if (schemaObject.$ref !== undefined &&
    (typeof schemaObject.$ref !== "string" ||
      !(schemaObject.$ref === "#" || schemaObject.$ref.startsWith("#/")))) {
    throw new Error("payload_schema_external_ref_not_supported");
  }

  const isObjectSchema = schemaObject.type === "object" ||
    Object.prototype.hasOwnProperty.call(schemaObject, "properties") ||
    Object.prototype.hasOwnProperty.call(schemaObject, "patternProperties") ||
    Object.prototype.hasOwnProperty.call(schemaObject, "additionalProperties");
  if (isObjectSchema && schemaObject.additionalProperties !== false) {
    throw new Error("payload_schema_open_object_not_supported");
  }
  if (schemaObject.unevaluatedProperties !== undefined && schemaObject.unevaluatedProperties !== false) {
    throw new Error("payload_schema_unevaluated_properties_not_supported");
  }
  if (schemaObject.unevaluatedItems !== undefined && schemaObject.unevaluatedItems !== false) {
    throw new Error("payload_schema_unevaluated_items_not_supported");
  }
  if (schemaObject.additionalItems !== undefined && schemaObject.additionalItems !== false) {
    throw new Error("payload_schema_additional_items_not_supported");
  }

  for (const [key, child] of Object.entries(schemaObject)) {
    if (SCHEMA_MAP_KEYWORDS.has(key)) {
      if (!isPlainObject(child)) throw new Error("payload_schema_invalid_map");
      for (const nestedSchema of Object.values(child)) inspectSchema(nestedSchema, depth + 1);
    } else if (SCHEMA_SINGLE_KEYWORDS.has(key)) {
      inspectSchema(child, depth + 1);
    } else if (SCHEMA_ARRAY_KEYWORDS.has(key)) {
      if (!Array.isArray(child)) throw new Error("payload_schema_invalid_schema_array");
      for (const nestedSchema of child) inspectSchema(nestedSchema, depth + 1);
    } else if (key === "items") {
      if (Array.isArray(child)) {
        for (const nestedSchema of child) inspectSchema(nestedSchema, depth + 1);
      } else {
        inspectSchema(child, depth + 1);
      }
    } else if (key === "dependencies") {
      if (!isPlainObject(child)) throw new Error("payload_schema_invalid_dependencies");
      for (const dependency of Object.values(child)) {
        if (Array.isArray(dependency)) continue;
        inspectSchema(dependency, depth + 1);
      }
    }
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
  if (new TextEncoder().encode(serialized).byteLength > 8192) throw new Error("payload_schema_too_large");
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
  if (!UUID_PATTERN.test(input.agentId) || !UUID_PATTERN.test(input.departmentId)
      || !UUID_PATTERN.test(input.taskId) || !ACTION_KEY_PATTERN.test(input.actionKey)
      || !ACTION_KEY_PATTERN.test(input.toolKey) || !ACTION_KEY_PATTERN.test(input.resourceType)
      || !input.grantScope || input.grantScope.length > 240
      || /[*?\x00-\x1f\x7f]/.test(input.grantScope)
      || (input.resourceId !== null && (input.resourceId.length < 1 || input.resourceId.length > 1024
        || input.resourceId.trim() !== input.resourceId || /[\x00-\x1f\x7f]/.test(input.resourceId)))
      || !Number.isInteger(input.requiredPermissionLevel) || input.requiredPermissionLevel < 0
      || input.requiredPermissionLevel > 5
      || !Number.isInteger(input.schemaVersion) || input.schemaVersion < 1
      || !Number.isInteger(input.catalogVersion) || input.catalogVersion < 1 ||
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
