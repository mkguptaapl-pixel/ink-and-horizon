"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

export type QuoteDraftState = { error?: string; success?: string };

export async function createQuoteDraftAction(
  _previousState: QuoteDraftState,
  formData: FormData,
): Promise<QuoteDraftState> {
  const requestId = String(formData.get("request_id") ?? "").trim();
  const quoteNumber = String(formData.get("quote_number") ?? "").trim();
  const subtotalText = String(formData.get("subtotal") ?? "").trim();
  const taxText = String(formData.get("tax") ?? "0").trim();
  const scopeText = String(formData.get("scope") ?? "");
  const terms = String(formData.get("terms") ?? "").trim();
  const expiresText = String(formData.get("expires_at") ?? "").trim();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return { error: "Invalid enquiry reference." };
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$/.test(quoteNumber)) {
    return { error: "Quote number must be 4–40 letters, numbers, hyphens or underscores." };
  }

  const moneyToPaise = (value: string) => {
    if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  };
  const subtotalPaise = moneyToPaise(subtotalText);
  const taxPaise = moneyToPaise(taxText);
  if (subtotalPaise === null || subtotalPaise <= 0) return { error: "Enter a valid subtotal greater than ₹0." };
  if (taxPaise === null) return { error: "Enter a valid tax amount (zero is allowed)." };

  const scope = scopeText.split("\n").map((item) => item.trim()).filter(Boolean).map((item) => ({ item }));
  if (scope.length < 1 || scope.length > 30 || scope.some((item) => item.item.length > 180)) {
    return { error: "Add 1–30 scope items, each no longer than 180 characters." };
  }
  if (terms.length > 5000) return { error: "Terms must be 5,000 characters or fewer." };

  let expiresAt: string | null = null;
  if (expiresText) {
    const date = new Date(expiresText + "T23:59:59+05:30");
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) return { error: "Expiry date must be in the future." };
    expiresAt = date.toISOString();
  }

  const supabase = await createServerClient();
  if (!supabase) return { error: "Secure database connection is not configured." };
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) return { error: "Your session has expired. Sign in again." };

  const { data, error } = await supabase.rpc("admin_create_publishing_quote_draft", {
    p_request_id: requestId,
    p_quote_number: quoteNumber,
    p_subtotal_paise: subtotalPaise,
    p_tax_paise: taxPaise,
    p_scope: scope,
    p_terms: terms,
    p_expires_at: expiresAt,
  });

  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("forbidden")) return { error: "Only authorised ORVANIA administrators and editors can create quote drafts." };
    if (message.includes("already exists")) return { error: "A quote already exists for this enquiry." };
    if (message.includes("unavailable")) return { error: "This enquiry is closed or unavailable for quoting." };
    if (message.includes("quote number")) return { error: "That quote number is already in use. Choose another." };
    return { error: "The draft could not be saved. Check the enquiry and quote details, then try again." };
  }

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/enquiries/" + requestId);
  return { success: "Draft " + quoteNumber + " saved. It has not been sent to the author." };
}


export type SendQuoteState = { error?: string; success?: string };

export async function markQuoteSentAction(
  _previousState: SendQuoteState,
  formData: FormData,
): Promise<SendQuoteState> {
  const quoteId = String(formData.get("quote_id") ?? "").trim();
  if (formData.get("confirm_email_sent") !== "yes") {
    return { error: "Confirm that you have sent the quotation to the author before marking it as sent." };
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(quoteId)) {
    return { error: "Invalid quotation reference." };
  }

  const supabase = await createServerClient();
  if (!supabase) return { error: "Secure database connection is not configured." };
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) return { error: "Your session has expired. Sign in again." };

  const { data, error } = await supabase.rpc("admin_mark_publishing_quote_sent", {
    p_quote_id: quoteId,
  });
  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("forbidden")) return { error: "Only authorised ORVANIA administrators and editors can send quotations." };
    if (message.includes("only a draft")) return { error: "Only an unsent draft can be marked as sent." };
    if (message.includes("expired")) return { error: "This quotation has expired. Revise the quote before sending it." };
    if (message.includes("unavailable")) return { error: "This quotation is unavailable." };
    return { error: "The quotation status could not be updated. Refresh and check its current status." };
  }

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/enquiries/" + quoteId);
  revalidatePath("/author");
  return { success: "Quotation marked as sent. The author can now see it in their workspace." };
}
