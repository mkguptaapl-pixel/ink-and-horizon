import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabaseEnvironment } from "@/lib/supabase/env";
import { createServerClient } from "@/lib/supabase/server";
import { AdminOrders } from "./invoice-workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders & Invoices", description: "Private ORVANIA order and invoice operations." };

export default async function AdminOrdersPage() {
  if (!hasSupabaseEnvironment()) return <main className="admin-inbox-page"><section className="admin-inbox-message"><h1>Admin access is not configured</h1><p>Secure account and database configuration is required.</p></section></main>;
  const supabase = await createServerClient();
  if (!supabase) redirect("/auth?next=%2Fadmin%2Forders");
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claims?.claims?.sub === "string" ? claims.claims.sub : null;
  if (claimsError || !userId) redirect("/auth?next=%2Fadmin%2Forders");
  const { data: grant, error: grantError } = await supabase.from("admin_users").select("role").eq("user_id", userId).maybeSingle();
  if (grantError || !grant || !["admin", "editor"].includes(grant.role)) return <main className="admin-inbox-page"><section className="admin-inbox-message"><h1>Admin access required</h1><p>Only authorised administrators and editors can manage orders and invoices.</p></section></main>;
  const { data: rows, error } = await supabase.from("publishing_orders").select("id,order_number,status,currency,subtotal_paise,tax_paise,total_paise,created_at,author_id,quote_id").order("created_at", { ascending: false }).limit(100);
  if (error) return <main className="admin-inbox-page"><section className="admin-inbox-message"><h1>Orders unavailable</h1><p>Order records could not be loaded securely. No data was changed.</p></section></main>;
  const orders = rows ?? [];
  const quoteIds = orders.map((row) => row.quote_id);
  const authorIds = [...new Set(orders.map((row) => row.author_id))];
  const [{ data: quotes }, { data: authors }, { data: invoices }, { data: paymentAttempts }] = await Promise.all([
    quoteIds.length ? supabase.from("publishing_quotes").select("id,quote_number,request_id").in("id", quoteIds) : Promise.resolve({ data: [] }),
    authorIds.length ? supabase.from("authors").select("id,name").in("id", authorIds) : Promise.resolve({ data: [] }),
    supabase.from("publishing_invoices").select("id,order_id,invoice_number,status,subtotal_paise,tax_paise,total_paise,due_at,recipient_snapshot").in("order_id", orders.map((row) => row.id)),
    orders.length ? supabase.from("publishing_payment_attempts").select("id,order_id,provider_order_id,provider_payment_id,status,amount_paise,currency,captured_at,created_at").in("order_id", orders.map((row) => row.id)).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const requestIds = (quotes ?? []).map((row) => row.request_id);
  const { data: requests } = requestIds.length ? await supabase.from("publishing_quote_requests").select("id,book_title,author_name,author_email").in("id", requestIds) : { data: [] };
  const prepared = orders.map((order) => {
    const quote = (quotes ?? []).find((item) => item.id === order.quote_id);
    const request = (requests ?? []).find((item) => item.id === quote?.request_id);
    const author = (authors ?? []).find((item) => item.id === order.author_id);
    const invoice = (invoices ?? []).find((item) => item.order_id === order.id) ?? null;
    return { ...order, quote_number: quote?.quote_number ?? "—", book_title: request?.book_title ?? "Book title unavailable", author_name: request?.author_name ?? author?.name ?? "Author", author_email: request?.author_email ?? "", invoice, payment_attempts: (paymentAttempts ?? []).filter((attempt) => attempt.order_id === order.id) };
  });
  return <main id="main-content" className="admin-inbox-page">
    <header className="admin-inbox-heading"><p className="eyebrow">ORVANIA · PRIVATE ADMIN</p><Link className="admin-detail-back" href="/admin/enquiries">← Author enquiries</Link><h1>Orders &amp; <em>invoices.</em></h1><p>Review accepted publishing orders, create private invoice drafts and issue invoices after checking the commercial details.</p><div className="admin-inbox-summary"><strong>{orders.length}</strong><span>orders shown · maximum 100</span></div></header>
    <AdminOrders orders={prepared as never} />
  </main>;
}
