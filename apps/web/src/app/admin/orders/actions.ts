"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

export type InvoiceActionState = { error?: string; success?: string };

async function authorisedAdmin() {
  const supabase = await createServerClient();
  if (!supabase) return { error: "Secure database connection is not configured." } as const;
  const { data, error } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  if (error || !userId) return { error: "Your session has expired. Sign in again." } as const;
  const { data: grant, error: grantError } = await supabase.from("admin_users").select("role").eq("user_id", userId).maybeSingle();
  if (grantError || !grant || !["admin", "editor"].includes(grant.role)) {
    return { error: "Only authorised ORVANIA administrators and editors can manage invoices." } as const;
  }
  return { supabase } as const;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const INVOICE_NUMBER = /^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$/;

export async function createInvoiceDraftAction(
  _previous: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const orderId = String(formData.get("order_id") ?? "").trim();
  const invoiceNumber = String(formData.get("invoice_number") ?? "").trim();
  const dueDate = String(formData.get("due_at") ?? "").trim();
  if (!UUID.test(orderId)) return { error: "Invalid order reference." };
  if (!INVOICE_NUMBER.test(invoiceNumber)) return { error: "Invoice number must be 4–40 letters, numbers, hyphens or underscores." };
  let dueAt: string | null = null;
  if (dueDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return { error: "Choose a valid due date." };
    const parsed = new Date(dueDate + "T23:59:59+05:30");
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) return { error: "Due date must be in the future." };
    dueAt = parsed.toISOString();
  }
  const auth = await authorisedAdmin();
  if ("error" in auth) return { error: auth.error };
  const { data, error } = await auth.supabase.rpc("admin_create_publishing_invoice_draft", {
    p_order_id: orderId, p_invoice_number: invoiceNumber, p_due_at: dueAt,
  });
  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("forbidden")) return { error: "Only authorised administrators and editors can create invoices." };
    if (message.includes("already exists")) return { error: "An invoice already exists for this order." };
    if (message.includes("unavailable")) return { error: "This order is not available for invoicing." };
    if (message.includes("invoice number")) return { error: "That invoice number is already in use." };
    return { error: "Invoice draft could not be created. Refresh and check the order status." };
  }
  revalidatePath("/admin/orders");
  revalidatePath("/author");
  return { success: "Invoice draft " + invoiceNumber + " created. It is still private and has not been issued." };
}

export async function issueInvoiceAction(
  _previous: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  if (!UUID.test(invoiceId)) return { error: "Invalid invoice reference." };
  if (formData.get("confirm_issue") !== "yes") return { error: "Confirm that you have reviewed the recipient, amount and applicable tax details." };
  const auth = await authorisedAdmin();
  if ("error" in auth) return { error: auth.error };
  const { data, error } = await auth.supabase.rpc("admin_issue_publishing_invoice", { p_invoice_id: invoiceId });
  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("forbidden")) return { error: "Only authorised administrators and editors can issue invoices." };
    if (message.includes("only a draft")) return { error: "Only a draft invoice can be issued." };
    if (message.includes("due date")) return { error: "The due date has passed. Create a corrected draft before issuing." };
    return { error: "Invoice could not be issued. Refresh and verify its current status." };
  }
  revalidatePath("/admin/orders");
  revalidatePath("/author");
  return { success: "Invoice issued. It is now visible in the linked author's workspace." };
}
