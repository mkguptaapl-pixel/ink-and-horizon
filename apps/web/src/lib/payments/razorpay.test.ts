import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import type { RazorpayTestConfig } from "./razorpay.ts";
import {
  createRazorpayOrder,
  getRazorpayTestConfig,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "./razorpay.ts";

const testConfig: RazorpayTestConfig = {
  keyId: "rzp_test_orvania",
  keySecret: "sandbox-secret-only",
  webhookSecret: "sandbox-webhook-secret",
  apiBaseUrl: "https://api.razorpay.com",
};

test("test configuration refuses missing secrets and non-test keys", () => {
  assert.throws(() => getRazorpayTestConfig({}), /test credentials are not configured/i);
  assert.throws(
    () => getRazorpayTestConfig({ RAZORPAY_MODE: "test", RAZORPAY_KEY_ID: "rzp_live_bad", RAZORPAY_KEY_SECRET: "x", RAZORPAY_WEBHOOK_SECRET: "y" }),
    /test key/i,
  );
  assert.deepEqual(
    getRazorpayTestConfig({
      RAZORPAY_MODE: "test",
      RAZORPAY_KEY_ID: testConfig.keyId,
      RAZORPAY_KEY_SECRET: testConfig.keySecret,
      RAZORPAY_WEBHOOK_SECRET: testConfig.webhookSecret,
    }),
    testConfig,
  );
});

test("creates a server-side INR order using exact integer paise and returns safe fields only", async () => {
  let captured: { url: string; init: RequestInit } | undefined;
  const result = await createRazorpayOrder(
    { amountMinor: 125050, currency: "INR", receipt: "ORV-QUOTE-2026-001", notes: { quote: "Q-001" } },
    {
      config: testConfig,
      fetchImpl: async (url, init) => {
        captured = { url: String(url), init: init ?? {} };
        return Response.json({ id: "order_sandbox_1", amount: 125050, currency: "INR", status: "created", receipt: "ORV-QUOTE-2026-001" });
      },
    },
  );

  assert.equal(captured?.url, "https://api.razorpay.com/v1/orders");
  assert.equal(captured?.init.method, "POST");
  assert.equal(new Headers(captured?.init.headers).get("authorization"), "Basic " + Buffer.from("rzp_test_orvania:sandbox-secret-only").toString("base64"));
  assert.deepEqual(JSON.parse(String(captured?.init.body)), {
    amount: 125050,
    currency: "INR",
    receipt: "ORV-QUOTE-2026-001",
    notes: { quote: "Q-001" },
  });
  assert.deepEqual(result, { id: "order_sandbox_1", amount: 125050, currency: "INR", status: "created", receipt: "ORV-QUOTE-2026-001" });
  assert.equal(JSON.stringify(result).includes(testConfig.keySecret), false);
});

test("rejects zero, fractional and non-INR amounts before calling the provider", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return Response.json({}); };
  await assert.rejects(createRazorpayOrder({ amountMinor: 0, currency: "INR", receipt: "ORV-1" }, { config: testConfig, fetchImpl }), /positive integer/i);
  await assert.rejects(createRazorpayOrder({ amountMinor: 100.5, currency: "INR", receipt: "ORV-1" }, { config: testConfig, fetchImpl }), /positive integer/i);
  await assert.rejects(createRazorpayOrder({ amountMinor: 100, currency: "USD" as "INR", receipt: "ORV-1" }, { config: testConfig, fetchImpl }), /INR only/i);
  assert.equal(calls, 0);
});

test("rejects provider responses whose amount or currency do not match the approved quote", async () => {
  await assert.rejects(
    createRazorpayOrder(
      { amountMinor: 10000, currency: "INR", receipt: "ORV-2" },
      { config: testConfig, fetchImpl: async () => Response.json({ id: "order_wrong", amount: 9999, currency: "INR", status: "created", receipt: "ORV-2" }) },
    ),
    /provider order does not match approved amount/i,
  );
});

test("order creation refuses live keys and non-Razorpay API hosts even when config is passed directly", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return Response.json({}); };
  await assert.rejects(
    createRazorpayOrder(
      { amountMinor: 100, currency: "INR", receipt: "ORV-3" },
      { config: { ...testConfig, keyId: "rzp_live_do_not_use" }, fetchImpl },
    ),
    /test key/i,
  );
  await assert.rejects(
    createRazorpayOrder(
      { amountMinor: 100, currency: "INR", receipt: "ORV-4" },
      { config: { ...testConfig, apiBaseUrl: "https://attacker.example" as "https://api.razorpay.com" }, fetchImpl },
    ),
    /approved Razorpay API host/i,
  );
  assert.equal(calls, 0);
});

test("verifies checkout signatures against the server-stored order id", () => {
  const paymentId = "pay_sandbox_1";
  const signature = createHmac("sha256", testConfig.keySecret).update("order_server_1|" + paymentId).digest("hex");
  assert.equal(verifyCheckoutSignature({ orderId: "order_server_1", paymentId, signature, secret: testConfig.keySecret }), true);
  assert.equal(verifyCheckoutSignature({ orderId: "order_browser_tampered", paymentId, signature, secret: testConfig.keySecret }), false);
});

test("verifies webhook signatures against exact raw request bytes", () => {
  const rawBody = Buffer.from('{"event":"order.paid","id":"evt_1"}');
  const signature = createHmac("sha256", testConfig.webhookSecret).update(rawBody).digest("hex");
  assert.equal(verifyWebhookSignature({ rawBody, signature, secret: testConfig.webhookSecret }), true);
  assert.equal(verifyWebhookSignature({ rawBody: Buffer.from(rawBody.toString() + " "), signature, secret: testConfig.webhookSecret }), false);
});
