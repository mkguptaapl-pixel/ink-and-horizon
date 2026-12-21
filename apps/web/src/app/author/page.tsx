import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthorWorkspace } from "@/components/author-workspace";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Author Workspace",
  description: "A secure, account-based workspace for ORVANIA authors.",
};

export default async function AuthorPage() {
  if (!hasSupabaseEnvironment()) {
    return (
      <main id="main-content" className="author-workspace">
        <section className="author-workspace-heading">
          <p className="eyebrow"><span /> AUTHOR STUDIO</p>
          <h1>Your author<br /><em>workspace.</em></h1>
          <p>Private book projects will appear here after the ORVANIA account service is configured.</p>
          <p className="local-storage-notice" role="note">Cloud workspace is not connected in this environment. No browser-only project list is presented as cloud storage.</p>
          <div className="studio-shortcuts" aria-label="Local author production tools">
            <h2>Continue with local book tools</h2>
            <p>These tools run in your browser. Projects are not uploaded to an ORVANIA cloud workspace.</p>
            <Link className="button button-dark" href="/author/readiness">Open Publishing Readiness Check ↗</Link>
            <Link className="button button-dark" href="/author/costs">Open Book Cost Simulator ↗</Link>
            <Link className="button button-dark" href="/author/manuscript-doctor">Open Manuscript Doctor ↗</Link>
            <Link className="button button-dark" href="/author/design">Open Book Design Studio ↗</Link>
            <Link className="button button-dark" href="/author/interior">Open Interior Formatter ↗</Link>
            <Link className="button button-dark" href="/author/media">Open Media Production Desk ↗</Link>
          </div>
        </section>
      </main>
    );
  }

  const supabase = await createServerClient();
  if (!supabase) redirect("/auth?next=%2Fauthor");

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) redirect("/auth?next=%2Fauthor");

  const { data: account, error: accountError } = await supabase
    .from("author_accounts")
    .select("author_id")
    .eq("auth_user_id", userId)
    .eq("account_status", "active")
    .maybeSingle();

  if (accountError) {
    return (
      <main id="main-content" className="author-workspace">
        <section className="auth-panel"><h1>Workspace temporarily unavailable</h1><p>We could not verify your author access. Please try again later.</p></section>
      </main>
    );
  }

  if (!account?.author_id) {
    return (
      <main id="main-content" className="author-workspace">
        <section className="auth-panel">
          <h1>Your author access is pending.</h1>
          <p>This account does not yet have an active ORVANIA author profile. Contact the publishing team if you are expecting an invitation.</p>
        </section>
      </main>
    );
  }

  const [{ data: profile }, { data: rows, error: projectsError }] = await Promise.all([
    supabase.from("authors").select("name").eq("id", account.author_id).maybeSingle(),
    supabase.from("manuscript_projects")
      .select("id,title,language,genre,status,updated_at")
      .eq("author_id", account.author_id)
      .order("updated_at", { ascending: false }),
  ]);

  if (projectsError) {
    return (
      <main id="main-content" className="author-workspace">
        <section className="auth-panel"><h1>Projects could not be loaded.</h1><p>Your account remains signed in. Please refresh or contact ORVANIA support.</p></section>
      </main>
    );
  }

  return (
    <AuthorWorkspace
      authorName={profile?.name ?? "ORVANIA Author"}
      email={typeof claimsData?.claims?.email === "string" ? claimsData.claims.email : ""}
      projects={rows ?? []}
    />
  );
}
