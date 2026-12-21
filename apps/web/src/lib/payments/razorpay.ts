import { createHmac, timingSafeEqual } from "node:crypto";

export type RazorpayTestConfig = {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  apiBaseUrl: "https://api.razorpay.com";
};

export type ApprovedPaymentSnapshot = {
  amountMinor: number;
  currency: "INR";
  receipt: string;
  notes?: Record<string, string>;
};

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: "INR";
  status: "created";
  receipt: string;
};

type FetchLike = typeof fetch;

export function getRazorpayTestConfig(
  env: Record<string, string | undefined> = process.env,
): RazorpayTestConfig {
  const mode = env.RAZORPAY_MODE?.trim();
  const keyId = env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";

  if (mode !== "test" || !keyId || !keySecret || !webhookSecret) {
    throw new Error("Razorpay test credentials are not configured");
  }
  if (!keyId.startsWith("rzp_test_")) {
    throw new Error("Razorpay test mode requires a test key");
  }

  return {
    keyId,
    keySecret,
    webhookSecret,
    apiBaseUrl: "https://api.razorpay.com",
  };
}

function safeHexSignature(signature: string): boolean {
  return /^[a-f0-9]{64}$/i.test(signature);
}

function constantTimeHexEqual(expected: string, supplied: string): boolean {
  if (!safeHexSignature(expected) || !safeHexSignature(supplied)) return false;
  const expectedBytes = Buffer.from(expected, "hex");
  const suppliedBytes = Buffer.from(supplied, "hex");
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

/**
 * Creates a Razorpay TEST order from an immutable, server-approved quote snapshot.
 * Never call this with an amount, currency, receipt or author ID trusted from the browser.
 */
export async function createRazorpayOrder(
  snapshot: ApprovedPaymentSnapshot,
  options: { config: RazorpayTestConfig; fetchImpl?: FetchLike },
): Promise<RazorpayOrder> {
  const { config } = options;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!config.keyId.startsWith("rzp_test_")) {
    throw new Error("Razorpay test mode requires a test key");
  }
  if (
    config.apiBaseUrl !== "https://api.razorpay.com" ||
    !config.keySecret ||
    !config.webhookSecret
  ) {
    throw new Error("Razorpay configuration must use the approved Razorpay API host and complete test secrets");
  }

  if (!Number.isSafeInteger(snapshot.amountMinor) || snapshot.amountMinor <= 0) {
    throw new Error("Payment amount must be a positive integer in paise");
  }
  if (snapshot.currency !== "INR") {
    throw new Error("Razorpay launch integration supports INR only");
  }
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(snapshot.receipt)) {
    throw new Error("Payment receipt must be 1–40 safe characters");
  }
  if (snapshot.notes && Object.entries(snapshot.notes).some(([key, value]) =>
    !/^[A-Za-z0-9_ -]{1,40}$/.test(key) || typeof value !== "string" || value.length > 256
  )) {
    throw new Error("Payment notes contain an invalid value");
  }

  const response = await fetchImpl(new URL("/v1/orders", config.apiBaseUrl), {
    method: "POST",
    headers: {
      authorization: "Basic " + Buffer.from(config.keyId + ":" + config.keySecret).toString("base64"),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      amount: snapshot.amountMinor,
      currency: snapshot.currency,
      receipt: snapshot.receipt,
      ...(snapshot.notes ? { notes: snapshot.notes } : {}),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Do not return or log provider response bodies; they may contain account details.
    throw new Error("Razorpay test order creation failed");
  }

  const payload = await response.json() as Record<string, unknown>;
  if (
    typeof payload.id !== "string" ||
    payload.amount !== snapshot.amountMinor ||
    payload.currency !== snapshot.currency ||
    payload.status !== "created" ||
    payload.receipt !== snapshot.receipt
  ) {
    throw new Error("Razorpay provider order does not match approved amount and currency");
  }

  return {
    id: payload.id,
    amount: snapshot.amountMinor,
    currency: "INR",
    status: "created",
    receipt: snapshot.receipt,
  };
}

/** Verifies Checkout's HMAC using the order ID retrieved from ORVANIA's own database. */
export function verifyCheckoutSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  if (!input.orderId || !input.paymentId || !input.secret) return false;
  const expected = createHmac("sha256", input.secret)
    .update(input.orderId + "|" + input.paymentId)
    .digest("hex");
  return constantTimeHexEqual(expected, input.signature);
}

/** Verifies the HMAC over the exact raw webhook bytes, before JSON parsing. */
export function verifyWebhookSignature(input: {
  rawBody: Uint8Array;
  signature: string;
  secret: string;
}): boolean {
  if (!input.secret || !(input.rawBody instanceof Uint8Array)) return false;
  const expected = createHmac("sha256", input.secret).update(input.rawBody).digest("hex");
  return constantTimeHexEqual(expected, input.signature);
}
