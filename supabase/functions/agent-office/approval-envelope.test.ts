import {
  canonicalizeApprovalValue,
  parseStrictApprovalJson,
} from "./approval-envelope.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEquals(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(message + ": expected " + String(expected) + ", received " + String(actual));
  }
}

function assertThrows(action: () => unknown, message: string): void {
  let threw = false;
  try { action(); } catch { threw = true; }
  assert(threw, message);
}

const encoder = new TextEncoder();
const parse = (value: string) => parseStrictApprovalJson(encoder.encode(value));

Deno.test("strict approval parser rejects duplicate object keys at every depth", () => {
  assertThrows(() => parse('{"a":1,"a":2}'), "duplicate root key must be rejected");
  assertThrows(() => parse('{"outer":{"a":1,"a":2}}'), "duplicate nested key must be rejected");
});

Deno.test("strict approval parser rejects escaped-equivalent duplicate keys", () => {
  assertThrows(() => parse('{"a":1,"\\u0061":2}'), "escaped-equivalent key must be rejected");
});

Deno.test("strict approval parser rejects malformed UTF-8 and UTF-8 BOM", () => {
  assertThrows(() => parseStrictApprovalJson(new Uint8Array([0x7b,0x22,0x61,0x22,0x3a,0xc3,0x28,0x7d])),
    "malformed UTF-8 must be rejected");
  assertThrows(() => parseStrictApprovalJson(new Uint8Array([0xef,0xbb,0xbf,0x7b,0x7d])),
    "UTF-8 BOM must be rejected");
});

Deno.test("strict approval parser rejects lone surrogates and non-NFC strings", () => {
  assertThrows(() => parse('{"value":"\\ud800"}'), "lone high surrogate must be rejected");
  assertThrows(() => parse('{"value":"e\\u0301"}'), "non-NFC value must be rejected");
  assertThrows(() => parse('{"e\\u0301":1}'), "non-NFC object key must be rejected");
});

Deno.test("strict approval parser rejects excessive nesting and oversized input", () => {
  const nested = `{"value":${"[".repeat(34)}0${"]".repeat(34)}}`;
  assertThrows(() => parse(nested), "nesting above configured maximum must be rejected");
  assertThrows(() => parse("[1,2,3]"), "root arrays must be rejected");
  assertThrows(() => parseStrictApprovalJson(new Uint8Array(16_385).fill(0x20)),
    "input above configured maximum must be rejected");
});

Deno.test("strict approval parser rejects non-finite and unsafe integer values", () => {
  assertThrows(() => parse('{"value":1e400}'), "overflowing exponent must be rejected");
  assertThrows(() => parse('{"value":9007199254740992}'), "unsafe integer must be rejected");
});

Deno.test("strict approval parser accepts a bounded object and canonicalizes RFC 8785 values", () => {
  const value = parse('{"z":2,"a":1,"numbers":[333333333.33333329,1E30,4.50,2e-3,0.000000000000000000000000001]}');
  const canonical = canonicalizeApprovalValue(value);
  assertEquals(
    canonical,
    '{"a":1,"numbers":[333333333.3333333,1e+30,4.5,0.002,1e-27],"z":2}',
    "canonical JSON must use RFC 8785 property ordering and number serialization",
  );
});

Deno.test("canonicalization rejects values outside the JSON data model", () => {
  assertThrows(() => canonicalizeApprovalValue({ value: Number.NaN }), "NaN must be rejected");
  assertThrows(() => canonicalizeApprovalValue({ value: Infinity }), "Infinity must be rejected");
  assertThrows(() => canonicalizeApprovalValue({ value: undefined }), "undefined must be rejected");
});
