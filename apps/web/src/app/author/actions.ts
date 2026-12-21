"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

export type CreateProjectState = {
  error?: string;
  success?: string;
};

export async function createProjectAction(
  _previousState: CreateProjectState,
  formData: FormData,
): Promise<CreateProjectState> {
  const title = String(formData.get("title") ?? "").trim();
  const language = String(formData.get("language") ?? "English").trim();
  const genre = String(formData.get("genre") ?? "").trim();

  if (!title || title.length > 180) return { error: "Enter a book title between 1 and 180 characters." };
  if (!language || language.length > 60) return { error: "Choose a valid book language." };
  if (genre.length > 80) return { error: "Genre must be 80 characters or fewer." };

  const supabase = await createServerClient();
  if (!supabase) return { error: "Cloud workspace is not configured. Please contact ORVANIA support." };

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) return { error: "Your session has expired. Sign in again." };

  const { data: account, error: accountError } = await supabase
    .from("author_accounts")
    .select("author_id")
    .eq("auth_user_id", userId)
    .eq("account_status", "active")
    .maybeSingle();

  if (accountError || !account?.author_id) {
    return { error: "Your active author profile could not be verified. Contact ORVANIA support." };
  }

  const { error: insertError } = await supabase
    .from("manuscript_projects")
    .insert({
      author_id: account.author_id,
      title,
      language,
      genre: genre || null,
      status: "draft",
    });

  if (insertError) return { error: "The project could not be saved. Please try again." };

  revalidatePath("/author");
  return { success: "Your book project has been saved to your ORVANIA account." };
}


export type AcceptQuoteState = { error?: string; success?: string };

export async function acceptQuoteAction(
  _previousState: AcceptQuoteState,
  formData: FormData,
): Promise<AcceptQuoteState> {
  const quoteId = String(formData.get("quote_id") ?? "").trim();
  if (formData.get("accept_terms") !== "yes") return { error: "Please confirm that you accept the quotation terms before continuing." };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(quoteId)) {
    return { error: "Invalid quotation reference." };
  }

  const supabase = await createServerClient();
  if (!supabase) return { error: "Secure account service is not configured." };
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) return { error: "Your session has expired. Sign in again." };

  const { data, error } = await supabase.rpc("author_accept_publishing_quote", { p_quote_id: quoteId });
  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("unavailable")) return { error: "This quotation is not available to your account." };
    if (message.includes("expired")) return { error: "This quotation has expired. Contact ORVANIA for an updated quote." };
    if (message.includes("only a sent quote")) return { error: "Only a quotation formally sent by ORVANIA can be accepted." };
    return { error: "The quotation could not be accepted. Please refresh and try again." };
  }

  revalidatePath("/author");
  return { success: "Quotation accepted. Your order reference is " + String(data) + ". Payment is not yet due through this screen." };
}
