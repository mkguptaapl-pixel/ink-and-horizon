"use client";

import { useActionState } from "react";
import { createInvoiceDraftAction, issueInvoiceAction, type InvoiceActionState } from "./actions";

type Invoice = { id: string; invoice_number: string; status: string; subtotal_paise: number; tax_paise: number; total_paise: number; due_at: string | null; recipient_snapshot: Record<string, unknown> };
type PaymentAttempt = { id: string; provider_order_id: string; status: string; amount_paise: number; currency: string; provider_payment_id: string | null; captured_at: string | null; created_at: string };
type Order = { id: string; order_number: string; status: string; currency: string; subtotal_paise: number; tax_paise: number; total_paise: number; created_at: string; quote_number: string; book_title: string; author_name: string; author_email: string; invoice: Invoice | null; payment_attempts: PaymentAttempt[] };

const initial: InvoiceActionState = {};
const money = (paise: number) => "₹" + (Number(paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(value));

function CreateDraft({ order }: { order: Order }) {
  const [state, action, pending] = useActionState(createInvoiceDraftAction, initial);
  const suggested = "ORV-I-" + order.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  return <form action={action} className="admin-invoice-form">
    <input type="hidden" name="order_id" value={order.id} />
    <label>Invoice number<input name="invoice_number" defaultValue={suggested} maxLength={40} required pattern="[A-Za-z0-9][A-Za-z0-9_-]{3,39}" /></label>
    <label>Payment due date (optional)<input type="date" name="due_at" /></label>
    <button className="admin-quote-submit" type="submit" disabled={pending}>{pending ? "Creating draft…" : "Create invoice draft"}</button>
    {state.error && <p className="admin-quote-error" role="alert">{state.error}</p>}
    {state.success && <p className="admin-quote-success" role="status">{state.success}</p>}
  </form>;
}

function IssueDraft({ invoice }: { invoice: Invoice }) {
  const [state, action, pending] = useActionState(issueInvoiceAction, initial);
  return <form action={action} className="admin-invoice-form">
    <input type="hidden" name="invoice_id" value={invoice.id} />
    <label className="admin-invoice-confirm"><input type="checkbox" name="confirm_issue" value="yes" required /> I have reviewed the invoice recipient, amount, tax treatment and due date, and authorise issuance.</label>
    <button className="admin-quote-submit" type="submit" disabled={pending}>{pending ? "Issuing…" : "Issue invoice"}</button>
    {state.error && <p className="admin-quote-error" role="alert">{state.error}</p>}
    {state.success && <p className="admin-quote-success" role="status">{state.success}</p>}
  </form>;
}

export function AdminOrders({ orders }: { orders: Order[] }) {
  if (!orders.length) return <section className="admin-inbox-empty"><h2>No accepted orders yet.</h2><p>Orders will appear here after an author accepts a quotation.</p></section>;
  return <section className="admin-order-list">
    {orders.map((order) => <article className="admin-order-card" key={order.id}>
      <div className="admin-enquiry-topline"><span className="admin-enquiry-status">{order.status.replaceAll("_", " ")}</span><span>{dateLabel(order.created_at)}</span></div>
      <h2>{order.book_title}</h2>
      <p className="admin-enquiry-author">{order.author_name} · {order.author_email}</p>
      <dl className="admin-detail-grid">
        <div><dt>Order</dt><dd>{order.order_number}</dd></div><div><dt>Accepted quote</dt><dd>{order.quote_number}</dd></div>
        <div><dt>Subtotal</dt><dd>{money(order.subtotal_paise)}</dd></div><div><dt>Tax (as quoted)</dt><dd>{money(order.tax_paise)}</dd></div>
        <div><dt>Total</dt><dd><strong>{money(order.total_paise)}</strong></dd></div><div><dt>Invoice</dt><dd>{order.invoice ? order.invoice.invoice_number + " · " + order.invoice.status : "Not created"}</dd></div>
      </dl>
      {order.payment_attempts.length > 0 && <div className="admin-invoice-existing">
        <h3>Payment reconciliation</h3>
        {order.payment_attempts.map((attempt) => <p key={attempt.id}>
          <strong>{attempt.status.toUpperCase()}</strong> · {money(attempt.amount_paise)} · {attempt.provider_order_id}
          {attempt.provider_payment_id ? " · Payment " + attempt.provider_payment_id : ""}
          {attempt.captured_at ? " · Captured " + dateLabel(attempt.captured_at) : ""}
        </p>)}
      </div>}
      {order.invoice ? <div className="admin-invoice-existing">
        <h3>{order.invoice.invoice_number}</h3>
        <p>Status: <strong>{order.invoice.status}</strong> · Total: <strong>{money(order.invoice.total_paise)}</strong></p>
        <p>Recipient: {String(order.invoice.recipient_snapshot.author_name ?? order.author_name)} · {String(order.invoice.recipient_snapshot.author_email ?? order.author_email)}</p>
        {order.invoice.due_at && <p>Due date: {dateLabel(order.invoice.due_at)}</p>}
        {order.invoice.status === "draft" ? <IssueDraft invoice={order.invoice} /> : <p className="admin-detail-notice">Issued invoices are visible to the linked author. Email/PDF delivery and payment collection remain separate.</p>}
      </div> : order.status === "awaiting_payment" ? <CreateDraft order={order} /> : <p className="admin-detail-notice">Only orders awaiting payment can receive an invoice.</p>}
    </article>)}
  </section>;
}
