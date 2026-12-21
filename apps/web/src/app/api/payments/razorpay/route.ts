import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getRazorpayTestConfig, createRazorpayOrder } from "@/lib/payments/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return response({ error: "Request origin is not allowed." }, 403);
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 2048) return response({ error: "Request is too large." }, 413);

  let body: unknown;
  try { body = await request.json(); } catch { return response({ error: "Invalid JSON request." }, 400); }
  const invoiceId = body && typeof body === "object" ? (body as Record<string, unknown>).invoice_id : null;
  if (typeof invoiceId !== "string" || !UUID.test(invoiceId)) return response({ error: "A valid invoice reference is required." }, 400);

  const supabase = await createServerClient();
  if (!supabase) return response({ error: "Secure account service is not configured." }, 503);
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claims?.claims?.sub === "string" ? claims.claims.sub : null;
  if (claimsError || !userId) return response({ error: "Sign in to your author account before paying." }, 401);

  const { data: invoice, error: invoiceError } = await supabase
    .from("publishing_invoices")
    .select("id,order_id,invoice_number,status,currency,total_paise")
    .eq("id", invoiceId)
    .maybeSingle();
  if (invoiceError || !invoice || invoice.status !== "issued") {
    return response({ error: "This issued invoice is not available to your account." }, 404);
  }
  if (invoice.currency !== "INR" || !Number.isSafeInteger(Number(invoice.total_paise)) || Number(invoice.total_paise) <= 0) {
    return response({ error: "This invoice cannot be paid through the supported INR checkout." }, 400);
  }

  const config = (() => {
    try { return getRazorpayTestConfig(); } catch { return null; }
  })();
  if (!config) return response({ error: "Razorpay sandbox credentials are not configured. No payment has been collected." }, 503);

  const { data: existing, error: existingError } = await supabase
    .from("publishing_payment_attempts")
    .select("id,provider_order_id,amount_paise,currency,status")
    .eq("invoice_id", invoice.id)
    .in("status", ["created", "authorized"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingError) return response({ error: "Payment status could not be checked. Please retry." }, 503);
  if (existing) {
    return response({
      key_id: config.keyId,
      order_id: existing.provider_order_id,
      amount: Number(existing.amount_paise),
      currency: existing.currency,
      payment_attempt_id: existing.id,
      mode: "test",
    });
  }

  try {
    const providerOrder = await createRazorpayOrder({
      amountMinor: Number(invoice.total_paise),
      currency: "INR",
      receipt: "ORV" + invoice.id.replaceAll("-", "").slice(0, 24),
      notes: { invoice_id: invoice.id, invoice_number: invoice.invoice_number },
    }, { config });

    const { data, error } = await supabase.rpc("author_prepare_razorpay_payment", {
      p_invoice_id: invoice.id,
      p_provider_order_id: providerOrder.id,
    });
    const prepared = Array.isArray(data) ? data[0] : data;
    if (error || !prepared?.payment_attempt_id || !prepared?.razorpay_order_id) {
      return response({ error: "A secure payment attempt could not be recorded. No payment has been collected." }, 503);
    }

    return response({
      key_id: config.keyId,
      order_id: prepared.razorpay_order_id,
      amount: Number(prepared.amount_paise),
      currency: prepared.currency,
      payment_attempt_id: prepared.payment_attempt_id,
      mode: "test",
    });
  } catch {
    return response({ error: "Sandbox checkout is unavailable. No payment has been collected." }, 503);
  }
}
