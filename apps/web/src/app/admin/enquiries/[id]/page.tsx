import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";
import { QuoteDraftForm } from "../quote-draft-form";
import { QuoteSendControls } from "../quote-send-controls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Enquiry Details", description: "Private ORVANIA author enquiry details." };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Enquiry = { id: string; author_name: string; author_email: string; book_title: string; publishing_format: "ebook" | "audiobook" | "both"; project_brief: string; status: string; created_at: string };

function DetailMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return <main id="main-content" className="admin-inbox-page"><section className="admin-inbox-message" role="status"><p className="eyebrow">ORVANIA · PRIVATE ADMIN</p><h1>{title}</h1><p>{children}</p><Link href="/admin/enquiries">Back to enquiries</Link></section></main>;
}

export default async function AdminEnquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  if (!hasSupabaseEnvironment()) return <DetailMessage title="Admin access is not configured">Secure authentication and the commercial database must be configured before quote requests are exposed in preview mode.</DetailMessage>;
  const supabase = await createServerClient();
  if (!supabase) return <DetailMessage title="Admin access is temporarily unavailable">We could not connect to the secure account service. No enquiry data has been displayed.</DetailMessage>;
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) redirect("/auth?next=%2Fadmin%2Fenquiries");
  const { data: grant, error: grantError } = await supabase.from("admin_users").select("role").eq("user_id", userId).maybeSingle();
  if (grantError) return <DetailMessage title="Admin permissions could not be verified">Please contact the ORVANIA technical administrator. Enquiry records remain hidden.</DetailMessage>;
  if (!grant || !["admin", "editor"].includes(grant.role)) return <DetailMessage title="You do not have admin access">This private enquiry is available only to authorised ORVANIA administrators and editors.</DetailMessage>;
  const { data, error } = await supabase.from("publishing_quote_requests").select("id,author_name,author_email,book_title,publishing_format,project_brief,status,created_at").eq("id", id).maybeSingle();
  if (error) return <DetailMessage title="Enquiry could not be loaded">The commercial database may not be configured yet. No enquiry records have been changed.</DetailMessage>;
  if (!data) notFound();
  const enquiry = data as Enquiry;
  const { data: quote, error: quoteError } = await supabase.from("publishing_quotes").select("id,quote_number,status,subtotal_paise,tax_paise,total_paise,scope,terms,expires_at,created_at").eq("request_id", id).maybeSingle();
  const created = new Date(enquiry.created_at);
  const createdLabel = Number.isNaN(created.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(created);
  const formatLabel = enquiry.publishing_format === "both" ? "eBook + Audiobook" : enquiry.publishing_format === "ebook" ? "eBook" : "Audiobook";
  const suggestedNumber = "ORV-Q-" + id.replaceAll("-", "").slice(0, 8).toUpperCase();
  return (
    <main id="main-content" className="admin-inbox-page"><div className="admin-detail-wrap">
      <div className="admin-detail-nav"><Link className="admin-detail-back" href="/admin/enquiries">← All enquiries</Link><Link className="admin-detail-back" href="/admin/orders">Orders &amp; invoices →</Link></div>
      <header className="admin-inbox-heading"><p className="eyebrow">ORVANIA · PRIVATE ADMIN · ENQUIRY</p><h1>{enquiry.book_title}</h1><p>Submitted {createdLabel}</p></header>
      <section className="admin-detail-card" aria-labelledby="admin-detail-author">
        <div className="admin-enquiry-topline"><span className={"admin-enquiry-status status-" + enquiry.status}>{enquiry.status.replace("_", " ")}</span><span className="admin-enquiry-format">{formatLabel}</span></div>
        <h2 id="admin-detail-author">Author contact</h2>
        <dl className="admin-detail-grid"><div><dt>Name</dt><dd>{enquiry.author_name}</dd></div><div><dt>Email</dt><dd><a href={"mailto:" + encodeURIComponent(enquiry.author_email)}>{enquiry.author_email}</a></dd></div><div><dt>Publishing service</dt><dd>{formatLabel}</dd></div><div><dt>Enquiry reference</dt><dd><code>{enquiry.id}</code></dd></div></dl>
        <h2>Project brief</h2><p className="admin-enquiry-brief">{enquiry.project_brief || "No additional project brief supplied."}</p>
      </section>
      {quoteError ? <p className="admin-quote-error" role="alert">Existing quotation status could not be checked. Draft creation is disabled for safety.</p> : quote ? (
        <section className="admin-detail-card admin-existing-quote">
  <p className="eyebrow">QUOTATION PREVIEW · INTERNAL</p>
  <h2>{quote.quote_number}</h2>
  <p>Status: <strong>{quote.status}</strong></p>
  <dl className="admin-detail-grid">
    <div><dt>Subtotal</dt><dd>₹{(Number(quote.subtotal_paise) / 100).toFixed(2)}</dd></div>
    <div><dt>Tax</dt><dd>₹{(Number(quote.tax_paise) / 100).toFixed(2)}</dd></div>
    <div><dt>Total</dt><dd><strong>₹{(Number(quote.total_paise) / 100).toFixed(2)}</strong></dd></div>
    <div><dt>Valid until</dt><dd>{quote.expires_at ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(quote.expires_at)) : "No expiry set"}</dd></div>
  </dl>
  <h2>Included services</h2>
  <ul className="admin-quote-scope">{(Array.isArray(quote.scope) ? quote.scope : []).map((entry: { item?: string }, index: number) => <li key={index}>{typeof entry?.item === "string" ? entry.item : "Service item"}</li>)}</ul>
  <h2>Terms and conditions</h2>
  <p className="admin-enquiry-brief">{quote.terms || "No additional terms supplied."}</p>
  {quote.status === "draft" ? (
    <QuoteSendControls
      quoteId={quote.id}
      authorEmail={enquiry.author_email}
      bookTitle={enquiry.book_title}
      quoteNumber={quote.quote_number}
      totalPaise={Number(quote.total_paise)}
      scope={(Array.isArray(quote.scope) ? quote.scope : []).map((entry: { item?: string }) => typeof entry?.item === "string" ? entry.item : "Service item")}
      terms={quote.terms || ""}
      expiresAt={quote.expires_at}
    />
  ) : (
    <p className="admin-detail-notice">
      {quote.status === "sent"
        ? "Marked as sent. The author can review this quotation in their workspace. Email delivery was performed manually outside ORVANIA."
        : quote.status === "accepted"
          ? "The author accepted this quotation. The linked order and payment/invoice workflow are separate."
          : "This quotation is no longer in draft status. No further send action is available."}
    </p>
  )}
</section>
      ) : <QuoteDraftForm requestId={enquiry.id} suggestedNumber={suggestedNumber} />}
    </div></main>
  );
}
