import canonicalize from "npm:canonicalize@5.1.0";

export const MAX_APPROVAL_JSON_BYTES = 16_384;
export const MAX_APPROVAL_JSON_DEPTH = 32;

const NUMBER_TOKEN = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;

function fail(message: string): never {
  throw new Error(message);
}

function validateUnicodeString(value: string): void {
  for (let i = 0; i < value.length; i++) {
    const unit = value.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) fail("Lone high surrogate is not permitted.");
      i++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      fail("Lone low surrogate is not permitted.");
    }
  }
  if (value.normalize("NFC") !== value) {
    fail("Approval JSON strings must already be Unicode NFC-normalized.");
  }
}

class StrictJsonScanner {
  private index = 0;

  constructor(private readonly source: string) {}

  parse(): void {
    this.skipWhitespace();
    if (this.source[this.index] !== "{") {
      fail("Approval request JSON root must be an object.");
    }
    this.parseValue(0);
    this.skipWhitespace();
    if (this.index !== this.source.length) fail("Unexpected trailing JSON content.");
  }

  private skipWhitespace(): void {
    while (this.index < this.source.length) {
      const char = this.source.charCodeAt(this.index);
      if (char === 0x20 || char === 0x09 || char === 0x0a || char === 0x0d) {
        this.index++;
      } else {
        break;
      }
    }
  }

  private parseValue(depth: number): void {
    if (depth > MAX_APPROVAL_JSON_DEPTH) fail("Approval JSON nesting limit exceeded.");
    this.skipWhitespace();
    const char = this.source[this.index];
    if (char === "{") return this.parseObject(depth);
    if (char === "[") return this.parseArray(depth);
    if (char === '"') {
      this.readString();
      return;
    }
    if (char === "t") return this.readLiteral("true");
    if (char === "f") return this.readLiteral("false");
    if (char === "n") return this.readLiteral("null");
    return this.readNumber();
  }

  private parseObject(depth: number): void {
    this.index++;
    this.skipWhitespace();
    if (this.source[this.index] === "}") {
      this.index++;
      return;
    }

    const keys = new Set<string>();
    while (true) {
      this.skipWhitespace();
      if (this.source[this.index] !== '"') fail("JSON object member name must be a string.");
      const key = this.readString();
      if (keys.has(key)) fail("Duplicate JSON object member name is not permitted.");
      keys.add(key);

      this.skipWhitespace();
      if (this.source[this.index] !== ":") fail("JSON object member is missing a colon.");
      this.index++;
      this.parseValue(depth + 1);
      this.skipWhitespace();

      if (this.source[this.index] === "}") {
        this.index++;
        return;
      }
      if (this.source[this.index] !== ",") fail("JSON object member separator is invalid.");
      this.index++;
    }
  }

  private parseArray(depth: number): void {
    this.index++;
    this.skipWhitespace();
    if (this.source[this.index] === "]") {
      this.index++;
      return;
    }
    while (true) {
      this.parseValue(depth + 1);
      this.skipWhitespace();
      if (this.source[this.index] === "]") {
        this.index++;
        return;
      }
      if (this.source[this.index] !== ",") fail("JSON array item separator is invalid.");
      this.index++;
    }
  }

  private readString(): string {
    const start = this.index;
    this.index++;
    while (this.index < this.source.length) {
      const char = this.source.charCodeAt(this.index);
      if (char === 0x22) {
        this.index++;
        const value: unknown = JSON.parse(this.source.slice(start, this.index));
        if (typeof value !== "string") fail("JSON string token is invalid.");
        validateUnicodeString(value);
        return value;
      }
      if (char === 0x5c) {
        const escaped = this.source[this.index + 1];
        this.index += escaped === "u" ? 6 : 2;
        continue;
      }
      if (char < 0x20) fail("Unescaped control character in JSON string.");
      this.index++;
    }
    fail("Unterminated JSON string.");
  }

  private readLiteral(literal: "true" | "false" | "null"): void {
    if (this.source.slice(this.index, this.index + literal.length) !== literal) {
      fail("Invalid JSON literal.");
    }
    this.index += literal.length;
  }

  private readNumber(): void {
    NUMBER_TOKEN.lastIndex = this.index;
    const match = NUMBER_TOKEN.exec(this.source);
    if (!match) fail("Invalid JSON value.");
    this.index = NUMBER_TOKEN.lastIndex;
  }
}

function validateJsonValue(value: unknown, depth = 0): void {
  if (depth > MAX_APPROVAL_JSON_DEPTH) fail("Approval JSON nesting limit exceeded.");
  if (value === null || typeof value === "boolean") return;
  if (typeof value === "string") {
    validateUnicodeString(value);
    return;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("Non-finite JSON numbers are not permitted.");
    // RFC 8785 canonicalizes the ECMAScript IEEE-754 number value. The
    // canonical byte string, not the original numeric token, is authoritative.
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) validateJsonValue(item, depth + 1);
    return;
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      fail("Only plain JSON objects are permitted.");
    }
    for (const [key, item] of Object.entries(value)) {
      validateUnicodeString(key);
      validateJsonValue(item, depth + 1);
    }
    return;
  }
  fail("Value is outside the JSON data model.");
}

export function parseStrictApprovalJson(bytes: Uint8Array): Record<string, unknown> {
  if (!(bytes instanceof Uint8Array)) fail("Approval JSON must be supplied as UTF-8 bytes.");
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_APPROVAL_JSON_BYTES) {
    fail("Approval JSON is empty or exceeds the byte limit.");
  }
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    fail("UTF-8 BOM is not permitted.");
  }

  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    fail("Approval JSON must contain valid UTF-8.");
  }

  new StrictJsonScanner(source).parse();
  const parsed: unknown = JSON.parse(source);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail("Approval request JSON root must be an object.");
  }
  validateJsonValue(parsed);
  return parsed as Record<string, unknown>;
}

export function canonicalizeApprovalValue(value: unknown): string {
  validateJsonValue(value);
  const canonical = canonicalize(value);
  if (typeof canonical !== "string") fail("Approval JSON could not be canonicalized.");
  return canonical;
}
