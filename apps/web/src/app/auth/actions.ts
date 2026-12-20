"use server";

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
};

export async function signInAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "/author");
  const safeNextPath = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/author";

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (!password || password.length > 256) {
    return { error: "Enter your password." };
  }

  const supabase = await createServerClient();
  if (!supabase) return { error: "Authentication is not configured yet. Please try again later." };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "We could not sign you in. Check your details or contact ORVANIA support." };

  redirect(safeNextPath);
}

export async function signOutAction() {
  const supabase = await createServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/auth");
}
