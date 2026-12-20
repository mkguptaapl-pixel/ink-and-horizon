import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Account sign in",
  description: "Secure sign in for ORVANIA authors and readers.",
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const parameters = await searchParams;
  const nextPath = parameters.next?.startsWith("/") && !parameters.next.startsWith("//")
    ? parameters.next
    : "/author";
  const configured = hasSupabaseEnvironment();
  const confirmationError = parameters.error === "confirmation";

  if (configured) {
    const supabase = await createServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getClaims();
      if (data?.claims) redirect(nextPath);
    }
  }

  return (
    <main id="main-content" className="author-workspace auth-page">
      <section className="author-workspace-heading">
        <p className="eyebrow"><span /> YOUR ORVANIA ACCOUNT</p>
        <h1>Welcome back<br /><em>to your story.</em></h1>
        <p>Sign in to continue to your private publishing workspace and book projects.</p>
      </section>
      <section className="auth-panel">
        {!configured ? (
          <div data-testid="supabase-unconfigured">
            <h2>Connect ORVANIA authentication</h2>
            <p>Secure sign-in is ready to be configured. Add the Supabase project URL and publishable key to the web app environment before enabling accounts.</p>
            <p className="local-storage-notice">No credentials are requested or stored on this preview page.</p>
          </div>
        ) : (
          <>
            <h2>Sign in to ORVANIA</h2>
            {confirmationError && <p className="author-form-error" role="alert">That invitation or confirmation link could not be verified. Request a fresh link from ORVANIA support.</p>}
            <AuthForm nextPath={nextPath} />
          </>
        )}
      </section>
    </main>
  );
}
