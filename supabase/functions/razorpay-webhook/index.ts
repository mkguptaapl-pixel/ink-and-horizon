const encoder = new TextEncoder();

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const owned = new Uint8Array(bytes.byteLength);
  owned.set(bytes);
  return owned.buffer;
}

function equalHex(expected: string, supplied: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(expected) || !/^[a-f0-9]{64}$/i.test(supplied)) return false;
  let mismatch = 0;
  for (let i = 0; i < 64; i += 1) mismatch |= expected.charCodeAt(i) ^ supplied.toLowerCase().charCodeAt(i);
  return mismatch === 0;
}

async function hmacSha256(secret: string, bytes: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, toArrayBuffer(bytes))));
}

async function sha256(bytes: Uint8Array): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes))));
}

async function readLimited(request: Request, maxBytes: number): Promise<Uint8Array> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("payload too large");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const mode = Deno.env.get("RAZORPAY_MODE");
  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (mode !== "test" || !webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: "Sandbox webhook is not configured" }, { status: 503 });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 65536) return Response.json({ error: "Payload too large" }, { status: 413 });
  let rawBody: Uint8Array;
  try { rawBody = await readLimited(request, 65536); } catch {
    return Response.json({ error: "Payload too large" }, { status: 413 });
  }
  if (rawBody.byteLength === 0) return Response.json({ error: "Invalid payload size" }, { status: 413 });

  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const eventId = request.headers.get("x-razorpay-event-id") ?? "";
  const expected = await hmacSha256(webhookSecret, rawBody);
  if (!equalHex(expected, signature) || eventId.length < 1 || eventId.length > 160) {
    return Response.json({ error: "Invalid webhook signature or event reference" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(new TextDecoder().decode(rawBody)) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = typeof payload.event === "string" ? payload.event : "";
  if (eventType !== "payment.captured" && eventType !== "payment.failed") {
    return Response.json({ received: true, ignored: true });
  }

  const payloadRoot = payload.payload as Record<string, unknown> | undefined;
  const paymentContainer = payloadRoot?.payment as Record<string, unknown> | undefined;
  const payment = paymentContainer?.entity as Record<string, unknown> | undefined;
  const providerOrderId = payment?.order_id;
  const providerPaymentId = payment?.id;
  const amount = payment?.amount;
  const currency = payment?.currency;
  const providerStatus = payment?.status;

  if (
    (eventType === "payment.captured" && providerStatus !== "captured") ||
    (eventType === "payment.failed" && providerStatus !== "failed")
  ) {
    return Response.json({ error: "Payment status does not match the signed webhook event" }, { status: 400 });
  }

  if (
    typeof providerOrderId !== "string" ||
    typeof providerPaymentId !== "string" ||
    typeof amount !== "number" || !Number.isSafeInteger(amount) ||
    typeof currency !== "string"
  ) {
    return Response.json({ error: "Payment event is missing required fields" }, { status: 400 });
  }

  const rpcResponse = await fetch(new URL("/rest/v1/rpc/process_razorpay_payment_webhook", supabaseUrl), {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      authorization: "Bearer " + serviceRoleKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      p_event_id: eventId,
      p_payload_sha256: await sha256(rawBody),
      p_event_type: eventType,
      p_provider_order_id: providerOrderId,
      p_provider_payment_id: providerPaymentId,
      p_amount_paise: amount,
      p_currency: currency,
    }),
  });

  if (!rpcResponse.ok) {
    // Do not log provider payloads, payment details, or credentials. A 5xx asks Razorpay to retry.
    return Response.json({ error: "Payment event could not be reconciled" }, { status: 503 });
  }
  const result = await rpcResponse.json();
  return Response.json({ received: true, result });
});
