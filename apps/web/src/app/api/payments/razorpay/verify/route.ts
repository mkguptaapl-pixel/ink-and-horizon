import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getRazorpayTestConfig, verifyCheckoutSignature } from "@/lib/payments/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{5,50}$/;
const SIGNATURE = /^[a-f0-9]{64}$/i;

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return response({ error: "Request origin is not allowed." }, 403);
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return response({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch { return response({ error: "Invalid JSON request." }, 400); }
  const input = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const attemptId = input.payment_attempt_id;
  const orderId = input.razorpay_order_id;
  const paymentId = input.razorpay_payment_id;
  const signature = input.razorpay_signature;
  if (typeof attemptId !== "string" || !UUID.test(attemptId) ||
      typeof orderId !== "string" || !/^order_[A-Za-z0-9]{5,40}$/.test(orderId) ||
      typeof paymentId !== "string" || !PAYMENT_ID.test(paymentId) ||
      typeof signature !== "string" || !SIGNATURE.test(signature)) {
    return response({ error: "Checkout response is incomplete or invalid." }, 400);
  }

  const supabase = await createServerClient();
  if (!supabase) return response({ error: "Secure account service is not configured." }, 503);
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claims?.claims?.sub === "string" ? claims.claims.sub : null;
  if (claimsError || !userId) return response({ error: "Sign in to your author account before verifying payment." }, 401);

  const { data: attempt, error: attemptError } = await supabase
    .from("publishing_payment_attempts")
    .select("id,provider_order_id,status")
    .eq("id", attemptId)
    .maybeSingle();
  if (attemptError || !attempt || attempt.provider_order_id !== orderId) {
    return response({ error: "This payment attempt is not available to your account." }, 404);
  }

  try {
    const config = getRazorpayTestConfig();
    if (!verifyCheckoutSignature({ orderId, paymentId, signature, secret: config.keySecret })) {
      return response({ error: "Razorpay checkout signature could not be verified." }, 400);
    }
    const { data, error } = await supabase.rpc("author_confirm_razorpay_checkout", {
      p_payment_attempt_id: attempt.id,
      p_provider_order_id: orderId,
    });
    if (error || !data) return response({ error: "Checkout was verified, but payment status could not be updated. The signed webhook remains authoritative." }, 503);
    return response({
      verified: true,
      status: data,
      message: data === "captured"
        ? "Payment capture is confirmed."
        : "Checkout signature verified. Final payment confirmation will arrive through the signed Razorpay webhook.",
    });
  } catch {
    return response({ error: "Sandbox checkout verification is unavailable." }, 503);
  }
}
