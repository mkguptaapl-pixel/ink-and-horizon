"use client";

import Link from "next/link";
import { useActionState } from "react";
import { acceptQuoteAction, createProjectAction, type AcceptQuoteState } from "@/app/author/actions";
import { signOutAction } from "@/app/auth/actions";
import { AuthorPaymentCheckout } from "./author-payment-checkout";

type BookProject = {
  id: string;
  title: string;
  language: string;
  genre: string | null;
  status: string;
  updated_at: string;
};

type AuthorInvoice = {
  id: string;
  invoice_number: string;
  status: string;
  currency: string;
  subtotal_paise: number;
  tax_paise: number;
  total_paise: number;
  issued_at: string | null;
  due_at: string | null;
  created_at: string;
};

type AuthorQuote = {
  id: string;
  quote_number: string;
  status: string;
  subtotal_paise: number;
  tax_paise: number;
  total_paise: number;
  scope: unknown;
  terms: string;
  expires_at: string | null;
  created_at: string;
};

const initialState: import("@/app/author/actions").CreateProjectState = {};
const initialAcceptState: AcceptQuoteState = {};

function AuthorQuoteCard({ quote }: { quote: AuthorQuote }) {
  const [state, action, pending] = useActionState(acceptQuoteAction, initialAcceptState);
  const scope = Array.isArray(quote.scope) ? quote.scope as Array<{ item?: string }> : [];
  const money = (paise: number) => "₹" + (Number(paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <article className="author-quote-card">
      <div className="author-project-card-top">
        <span className="author-project-status">{quote.status === "accepted" ? "ACCEPTED" : "AWAITING YOUR RESPONSE"}</span>
        <span>{quote.quote_number}</span>
      </div>
      <h3>Publishing quotation</h3>
      <dl className="author-quote-amounts">
        <div><dt>Subtotal</dt><dd>{money(quote.subtotal_paise)}</dd></div>
        <div><dt>Tax</dt><dd>{money(quote.tax_paise)}</dd></div>
        <div><dt>Total</dt><dd>{money(quote.total_paise)}</dd></div>
      </dl>
      <h4>Included services</h4>
      {scope.length ? <ul>{scope.map((item, index) => <li key={index}>{typeof item?.item === "string" ? item.item : "Service item"}</li>)}</ul> : <p>Service details are available in your quotation.</p>}
      <h4>Terms and conditions</h4>
      <p className="author-quote-terms">{quote.terms || "No additional terms supplied."}</p>
      <p className="author-quote-expiry">{quote.expires_at ? "Valid until " + new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(quote.expires_at)) : "No expiry date specified"}</p>
      {quote.status === "sent" ? (
        <form action={action} className="author-quote-accept-form">
          <input type="hidden" name="quote_id" value={quote.id} />
          <label><input type="checkbox" name="accept_terms" value="yes" required /> I have reviewed the services, amount and terms above, and I agree to accept this quotation.</label>
          <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Accepting quotation…" : "Accept quotation"}</button>
          {state.error && <p className="author-form-error" role="alert">{state.error}</p>}
          {state.success && <p className="author-form-success" role="status">{state.success}</p>}
        </form>
      ) : (
        <p className="local-storage-notice" role="status">You accepted this quotation. ORVANIA must issue the invoice and payment instructions separately; no payment has been collected here.</p>
      )}
    </article>
  );
}

export function AuthorWorkspace({
  authorName,
  email,
  projects,
  quotes,
  quotesUnavailable = false,
  invoices = [],
  invoicesUnavailable = false,
}: {
  authorName: string;
  email: string;
  projects: BookProject[];
  quotes: AuthorQuote[];
  quotesUnavailable?: boolean;
  invoices?: AuthorInvoice[];
  invoicesUnavailable?: boolean;
}) {
  const [state, action, pending] = useActionState(createProjectAction, initialState);

  return (
    <main id="main-content" className="author-workspace">
      <header className="author-workspace-heading">
        <div className="author-heading-row">
          <div>
            <p className="eyebrow"><span /> AUTHOR STUDIO</p>
            <h1>Your author<br /><em>workspace.</em></h1>
          </div>
          <form action={signOutAction}>
            <button className="author-signout-button" type="submit">Sign out</button>
          </form>
        </div>
        <p>Welcome, {authorName}. Give every book its own place and follow its progress from manuscript to publication.</p>
        {email && <p className="author-account-email">{email}</p>}
        <p className="local-storage-notice" role="note">Projects are stored in your ORVANIA account. Manuscript file uploads and cloud-linked design editing are not enabled yet.</p>
      </header>

      <section className="author-project-create" aria-labelledby="create-project-heading">
        <div>
          <p className="eyebrow">A NEW CHAPTER</p>
          <h2 id="create-project-heading">Create a book project</h2>
          <p>Start with a working title. You can refine the book details as your project develops.</p>
        </div>
        <form action={action}>
          <label htmlFor="new-project-title">Book title</label>
          <input id="new-project-title" name="title" maxLength={180} placeholder="Enter your book title" required />
          <label htmlFor="new-project-language">Book language</label>
          <select id="new-project-language" name="language" defaultValue="English">
            <option>English</option><option>Hindi</option><option>Hinglish</option><option>Marathi</option><option>Gujarati</option><option>Bengali</option><option>Tamil</option><option>Telugu</option><option>Malayalam</option><option>Kannada</option><option>Punjabi</option><option>Other</option>
          </select>
          <label htmlFor="new-project-genre">Genre <span className="optional-label">(optional)</span></label>
          <input id="new-project-genre" name="genre" maxLength={80} placeholder="e.g. Literary fiction, fantasy, memoir" />
          <button className="button button-dark author-create-button" type="submit" disabled={pending}>
            {pending ? "Saving project…" : "Create book project"} <span aria-hidden="true">↗</span>
          </button>
          {state.error && <p className="author-form-error" role="alert">{state.error}</p>}
          {state.success && <p className="author-form-success" role="status">{state.success}</p>}
        </form>
      </section>

      <section className="author-project-list" aria-labelledby="author-quotes-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">YOUR COMMERCIAL WORKFLOW</p><h2 id="author-quotes-heading">Publishing quotations</h2></div>
          <span>{quotes.length} {quotes.length === 1 ? "QUOTE" : "QUOTES"}</span>
        </div>
        {quotesUnavailable ? (
          <div className="author-empty-state"><p>Your quotations could not be loaded securely. Please refresh or contact ORVANIA support.</p></div>
        ) : quotes.length === 0 ? (
          <div className="author-empty-state"><p>There are no quotations ready for your review yet. Draft quotations remain private until ORVANIA formally sends them.</p></div>
        ) : (
          <div className="author-project-grid">{quotes.map((quote) => <AuthorQuoteCard key={quote.id} quote={quote} />)}</div>
        )}
      </section>

      <section className="author-project-list" aria-labelledby="author-invoices-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">PAYMENT DOCUMENTS</p><h2 id="author-invoices-heading">Your invoices</h2></div>
          <span>{invoices.length} {invoices.length === 1 ? "INVOICE" : "INVOICES"}</span>
        </div>
        {invoicesUnavailable ? (
          <div className="author-empty-state"><p>Your invoices could not be loaded securely. Please refresh or contact ORVANIA support.</p></div>
        ) : invoices.length === 0 ? (
          <div className="author-empty-state"><p>No issued invoices are available yet. ORVANIA will publish an invoice here after your quotation has been accepted and the invoice has been formally issued.</p></div>
        ) : (
          <div className="author-project-grid">{invoices.map((invoice) => (
            <article className="author-quote-card" key={invoice.id}>
              <div className="author-project-card-top"><span className="author-project-status">{invoice.status.toUpperCase()}</span><span>{invoice.invoice_number}</span></div>
              <h3>Publishing invoice</h3>
              <dl className="author-quote-amounts">
                <div><dt>Subtotal</dt><dd>₹{(Number(invoice.subtotal_paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd></div>
                <div><dt>Tax</dt><dd>₹{(Number(invoice.tax_paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd></div>
                <div><dt>Total</dt><dd>₹{(Number(invoice.total_paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd></div>
              </dl>
              <p className="author-quote-expiry">{invoice.issued_at ? "Issued " + new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(invoice.issued_at)) : "Issued date unavailable"}{invoice.due_at ? " · Due " + new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(invoice.due_at)) : ""}</p>
              {invoice.status === "issued" ? (
                <AuthorPaymentCheckout invoiceId={invoice.id} invoiceNumber={invoice.invoice_number} />
              ) : (
                <p className="local-storage-notice">This invoice is marked paid in ORVANIA. Downloadable PDF receipt is not enabled yet.</p>
              )}
            </article>
          ))}</div>
        )}
      </section>

      <section className="author-project-list" aria-labelledby="your-projects-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">YOUR WORK</p><h2 id="your-projects-heading">Your book projects</h2></div>
          <span>{projects.length} {projects.length === 1 ? "PROJECT" : "PROJECTS"}</span>
        </div>
        {projects.length === 0 ? (
          <div className="author-empty-state"><h3>No projects yet</h3><p>Your next book can begin with a working title. Create your first project above.</p></div>
        ) : (
          <div className="author-project-grid">
            {projects.map((project) => (
              <article className="author-project-card" key={project.id}>
                <div className="author-project-card-top"><span className="author-project-status">{project.status.replaceAll("_", " ")}</span><span>Updated {new Date(project.updated_at).toLocaleDateString()}</span></div>
                <h3>{project.title}</h3>
                <p>{project.language}{project.genre ? " · " + project.genre : ""}</p>
                <div className="author-project-actions">
                  <Link href="/author/design">Cover studio ↗</Link>
                  <Link href="/author/interior">Interior studio ↗</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
