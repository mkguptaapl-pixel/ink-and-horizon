import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Manuscript Version History",
  description: "Review the version metadata recorded for an ORVANIA book project.",
};

type PageProps = { params: Promise<{ projectId: string }> };

export default async function ManuscriptVersionsPage({ params }: PageProps) {
  const { projectId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId)) notFound();
  if (!hasSupabaseEnvironment()) {
    return <main id="main-content" className="author-workspace">
      <section className="auth-panel"><h1>Version history preview</h1>
        <p>Connect an authenticated ORVANIA author workspace to view project version metadata. No files are uploaded or stored by this page.</p>
        <Link href="/author">Back to Author Workspace ↗</Link>
      </section>
    </main>;
  }

  const supabase = await createServerClient();
  if (!supabase) redirect(`/auth?next=${encodeURIComponent(`/author/projects/${projectId}/versions`)}`);
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) redirect(`/auth?next=${encodeURIComponent(`/author/projects/${projectId}/versions`)}`);

  const { data: account, error: accountError } = await supabase
    .from("author_accounts").select("author_id")
    .eq("auth_user_id", userId).eq("account_status", "active").maybeSingle();
  if (accountError || !account?.author_id) notFound();

  const { data: project, error: projectError } = await supabase
    .from("manuscript_projects").select("id,title,language,status")
    .eq("id", projectId).eq("author_id", account.author_id).maybeSingle();
  if (projectError || !project) notFound();

  const { data: versions, error: versionsError } = await supabase
    .from("manuscript_versions")
    .select("id,version_number,original_filename,content_type,byte_size,sha256,upload_status,created_at")
    .eq("project_id", projectId)
    .eq("author_id", account.author_id)
    .order("created_at", { ascending: false });

  return (
    <main id="main-content" className="author-workspace">
      <header className="author-workspace-heading">
        <p className="eyebrow"><span /> AUTHOR STUDIO / VERSION HISTORY</p>
        <h1>{project.title}<br /><em>Version history.</em></h1>
        <p>{project.language} · {project.status.replaceAll("_", " ")}</p>
        <p className="local-storage-notice" role="note">This page displays metadata only. It does not upload, download, or expose manuscript files.</p>
      </header>
      <section className="author-project-list" aria-labelledby="version-history-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">REVISION RECORD</p><h2 id="version-history-heading">Recorded versions</h2></div>
          {!versionsError && <span>{versions?.length ?? 0} VERSIONS</span>}
        </div>
        {versionsError ? (
          <div className="author-empty-state">
            <h3>Version history is not enabled in this environment.</h3>
            <p>The metadata schema is still a review candidate. No production database change has been made.</p>
          </div>
        ) : versions?.length ? (
          <div className="author-project-grid">
            {versions.map((version) => (
              <article className="author-project-card" key={version.id}>
                <div className="author-project-card-top">
                  <span className="author-project-status">{version.upload_status}</span>
                  <span>Version {version.version_number}</span>
                </div>
                <h3>{version.original_filename}</h3>
                <p>{version.content_type} · {(version.byte_size / 1024 / 1024).toFixed(2)} MB</p>
                <p>Recorded {new Date(version.created_at).toLocaleString()}</p>
                <p>{version.sha256 ? "SHA-256 verified metadata recorded" : "No verified file digest recorded"}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="author-empty-state"><h3>No versions recorded</h3><p>Version metadata will appear here after the secure upload lifecycle is implemented and approved.</p></div>
        )}
      </section>
      <p><Link href="/author">← Back to Author Workspace</Link></p>
    </main>
  );
}
