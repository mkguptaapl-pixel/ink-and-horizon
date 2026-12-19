import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { signRuntimeRequest, verifyRuntimeRequest } from "./runtime-auth.ts";

Deno.test("runtime HMAC signature accepts exact request and body", async () => {
  const token = "orv_rt_" + "a".repeat(64);
  const body = new TextEncoder().encode('{"eventType":"heartbeat"}');
  const signed = await signRuntimeRequest(token, "POST", "/functions/v1/agent-runtime", body, 1_797_000_000, "51515151-5151-4515-8515-515151515151");
  const request = new Request("https://example.test/functions/v1/agent-runtime", {
    method: "POST",
    headers: {
      "x-orvania-timestamp": String(signed.timestamp),
      "x-orvania-nonce": signed.nonce,
      "x-orvania-signature": signed.signature,
    },
    body,
  });
  const verified = await verifyRuntimeRequest(request, token, body, 1_797_000_000);
  assertEquals(verified.nonce, signed.nonce);
});

Deno.test("runtime HMAC signature rejects modified body", async () => {
  const token = "orv_rt_" + "b".repeat(64);
  const body = new TextEncoder().encode('{"eventType":"heartbeat"}');
  const signed = await signRuntimeRequest(token, "POST", "/functions/v1/agent-runtime", body, 1_797_000_000, "52525252-5252-4525-8525-525252525252");
  const request = new Request("https://example.test/functions/v1/agent-runtime", {
    method: "POST",
    headers: {
      "x-orvania-timestamp": String(signed.timestamp),
      "x-orvania-nonce": signed.nonce,
      "x-orvania-signature": signed.signature,
    },
    body,
  });
  await assertRejects(() => verifyRuntimeRequest(request, token, new TextEncoder().encode('{"eventType":"task_failed"}'), 1_797_000_000));
});

Deno.test("runtime HMAC signature rejects stale timestamp", async () => {
  const token = "orv_rt_" + "c".repeat(64);
  const body = new TextEncoder().encode('{"eventType":"heartbeat"}');
  const signed = await signRuntimeRequest(token, "POST", "/functions/v1/agent-runtime", body, 1_797_000_000, "53535353-5353-4535-8535-535353535353");
  const request = new Request("https://example.test/functions/v1/agent-runtime", {
    method: "POST",
    headers: {
      "x-orvania-timestamp": String(signed.timestamp),
      "x-orvania-nonce": signed.nonce,
      "x-orvania-signature": signed.signature,
    },
    body,
  });
  await assertRejects(() => verifyRuntimeRequest(request, token, body, 1_797_000_100));
});

Deno.test("runtime HMAC signature binds the HTTP path", async () => {
  const token = "orv_rt_" + "d".repeat(64);
  const body = new TextEncoder().encode('{"eventType":"heartbeat"}');
  const signed = await signRuntimeRequest(token, "POST", "/functions/v1/agent-runtime", body, 1_797_000_000, "54545454-5454-4545-8545-545454545454");
  const request = new Request("https://example.test/functions/v1/agent-tool-authorize", {
    method: "POST",
    headers: {
      "x-orvania-timestamp": String(signed.timestamp),
      "x-orvania-nonce": signed.nonce,
      "x-orvania-signature": signed.signature,
    },
    body,
  });
  await assertRejects(() => verifyRuntimeRequest(request, token, body, 1_797_000_000));
});
