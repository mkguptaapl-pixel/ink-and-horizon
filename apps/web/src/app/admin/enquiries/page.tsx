import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Admin Enquiry Inbox",
  description: "Private ORVANIA publishing enquiries for authorised administrators.",
};

type Enquiry = {
  id: string;
  author_name: string;
  author_email: string;
  book_title: string;
  publishing_format: "ebook" | "audiobook" | "both";
  project_brief: string;
  status: "new" | "in_review" | "quoted" | "closed" | "withdrawn";
  created_at: string;
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
}

function AccessMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return <main id="main-content" className="admin-inbox-page"><section className="admin-inbox-message" role="status"><p className="eyebrow">ORVANIA · PRIVATE ADMIN</p><h1>{title}</h1><p>{children}</p></section></main>;
}

export default async function AdminEnquiriesPage() {
  if (!hasSupabaseEnvironment()) {
    return <AccessMessage title="Admin access is not configured">Secure authentication and the commercial database must be configured before quote requests are exposed in preview mode.</AccessMessage>;
  }

  const supabase = await createServerClient();
  if (!supabase) return <AccessMessage title="Admin access is temporarily unavailable">We could not connect to the secure account service. No enquiry data has been displayed.</AccessMessage>;

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) redirect("/auth?next=%2Fadmin%2Fenquiries");

  // RLS limits this grant lookup to the signed-in user's own admin_users row.
  // Never trust a role supplied by a browser or URL parameter.
  const { data: grant, error: grantError } = await supabase.from("admin_users").select("role").eq("user_id", userId).maybeSingle();
  if (grantError) return <AccessMessage title="Admin permissions could not be verified">Please contact the ORVANIA technical administrator. Enquiry records remain hidden.</AccessMessage>;
  if (!grant || !["admin", "editor"].includes(grant.role)) {
    return <AccessMessage title="You do not have admin access">This private inbox is available only to authorised ORVANIA administrators and editors.</AccessMessage>;
  }

  const { data, error } = await supabase.from("publishing_quote_requests")
    .select("id,author_name,author_email,book_title,publishing_format,project_brief,status,created_at")
    .order("created_at", { ascending: false }).limit(100);

  if (error) return <AccessMessage title="Enquiries could not be loaded">The commercial database may not be configured yet. No enquiry records have been changed.</AccessMessage>;

  const enquiries = (data ?? []) as Enquiry[];
  return (
    <main id="main-content" className="admin-inbox-page">
      <header className="admin-inbox-heading">
        <p className="eyebrow">ORVANIA · PRIVATE ADMIN</p>
        <h1>Author <em>enquiries.</em></h1>
        <p>Review incoming eBook and audiobook publishing requests. This first release is read-only; no request status or quotation can be changed here.</p>
        <Link className="admin-detail-back" href="/admin/orders">Orders &amp; invoices →</Link>
        <div className="admin-inbox-summary"><strong>{enquiries.length}</strong><span>latest requests shown · maximum 100</span></div>
      </header>
      {enquiries.length === 0 ? (
        <section className="admin-inbox-empty"><h2>No enquiries yet.</h2><p>New author requests submitted through the public enquiry form will appear here.</p></section>
      ) : (
        <section className="admin-enquiry-list" aria-label="Author quote requests">
          {enquiries.map((enquiry) => (
            <article className="admin-enquiry-card" key={enquiry.id}>
              <div className="admin-enquiry-topline">
                <span className={"admin-enquiry-status status-" + enquiry.status}>{enquiry.status.replace("_", " ")}</span>
                <time dateTime={enquiry.created_at}>{formatDate(enquiry.created_at)}</time>
              </div>
              <div className="admin-enquiry-main">
                <div><h2>{enquiry.book_title}</h2><p className="admin-enquiry-author">{enquiry.author_name} · <a href={"mailto:" + encodeURIComponent(enquiry.author_email)}>{enquiry.author_email}</a></p></div>
                <span className="admin-enquiry-format">{enquiry.publishing_format === "both" ? "eBook + Audiobook" : enquiry.publishing_format === "ebook" ? "eBook" : "Audiobook"}</span>
              </div>
              {enquiry.project_brief ? <p className="admin-enquiry-brief">{enquiry.project_brief}</p> : <p className="admin-enquiry-brief muted">No additional project brief supplied.</p>}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
