"use client";

import { useActionState } from "react";
import { markQuoteSentAction, type SendQuoteState } from "./actions";

const initialState: SendQuoteState = {};

export function QuoteSendControls({
  quoteId,
  authorEmail,
  bookTitle,
  quoteNumber,
  totalPaise,
  scope,
  terms,
  expiresAt,
}: {
  quoteId: string;
  authorEmail: string;
  bookTitle: string;
  quoteNumber: string;
  totalPaise: number;
  scope: string[];
  terms: string;
  expiresAt: string | null;
}) {
  const [state, action, pending] = useActionState(markQuoteSentAction, initialState);
  const expiry = expiresAt
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(expiresAt))
    : "No expiry date specified";
  const body = [
    "Dear author,",
    "",
    "Please find your ORVANIA publishing quotation below.",
    "Book: " + bookTitle,
    "Quote reference: " + quoteNumber,
    "Total (INR): ₹" + (totalPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    "Valid until: " + expiry,
    "",
    "Included services:",
    ...scope.map((item) => "- " + item),
    "",
    "Terms and conditions:",
    terms || "No additional terms supplied.",
    "",
    "Please sign in to your ORVANIA author workspace to review and accept this quotation.",
    "",
    "Regards,",
    "ORVANIA Publishing Team",
  ].join("\n");
  const mailto = "mailto:" + authorEmail
    + "?subject=" + encodeURIComponent("ORVANIA publishing quotation " + quoteNumber)
    + "&body=" + encodeURIComponent(body);

  return (
    <section className="admin-quote-send-controls" aria-labelledby="admin-send-quote-heading">
      <p className="eyebrow">AUTHOR COMMUNICATION · MANUAL EMAIL</p>
      <h2 id="admin-send-quote-heading">Send this quotation to the author</h2>
      <p className="admin-detail-notice">Open a prepared email, review it and send it from your own email account. ORVANIA does not send or store email through this screen.</p>
      <a className="admin-quote-email-link" href={mailto}>Open prepared email to {authorEmail} ↗</a>
      <form action={action}>
        <input type="hidden" name="quote_id" value={quoteId} />
        <label className="admin-quote-confirm-label">
          <input type="checkbox" name="confirm_email_sent" value="yes" required />
          I have personally sent the quotation email to the author shown above.
        </label>
        <button className="admin-quote-submit" type="submit" disabled={pending}>
          {pending ? "Updating quotation…" : "Confirm email sent · Publish to author workspace"}
        </button>
        {state.error ? <p className="admin-quote-error" role="alert">{state.error}</p> : null}
        {state.success ? <p className="admin-quote-success" role="status">{state.success}</p> : null}
      </form>
    </section>
  );
}
