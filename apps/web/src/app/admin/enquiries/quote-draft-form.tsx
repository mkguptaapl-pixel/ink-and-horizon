"use client";

import { useActionState } from "react";
import { createQuoteDraftAction, type QuoteDraftState } from "./actions";

const initialState: QuoteDraftState = {};

export function QuoteDraftForm({ requestId, suggestedNumber }: { requestId: string; suggestedNumber: string }) {
  const [state, action, pending] = useActionState(createQuoteDraftAction, initialState);
  return (
    <form action={action} className="admin-quote-form" aria-labelledby="admin-quote-form-title">
      <input type="hidden" name="request_id" value={requestId} />
      <p className="eyebrow">COMMERCIAL WORKFLOW · DRAFT ONLY</p>
      <h2 id="admin-quote-form-title">Create quotation draft</h2>
      <p className="admin-detail-notice">Saving creates an internal draft only. It does not email the author, issue an invoice, create an order or collect payment.</p>
      <label>Quote reference<input name="quote_number" required minLength={4} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9_-]{3,39}" defaultValue={suggestedNumber} /></label>
      <div className="admin-quote-fields">
        <label>Subtotal (INR)<input name="subtotal" required inputMode="decimal" placeholder="e.g. 5000.00" pattern="(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?" /></label>
        <label>Tax amount (INR)<input name="tax" required inputMode="decimal" defaultValue="0.00" pattern="(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?" /></label>
      </div>
      <label>Services and deliverables (one per line)<textarea name="scope" required rows={4} maxLength={6000} placeholder={"eBook formatting\nEPUB quality check\nAudiobook mastering"} /></label>
      <label>Terms and conditions<textarea name="terms" rows={4} maxLength={5000} placeholder="Delivery assumptions, revision limits, client responsibilities..." /></label>
      <label>Draft expiry date (optional)<input type="date" name="expires_at" /></label>
      {state.error ? <p className="admin-quote-error" role="alert">{state.error}</p> : null}
      {state.success ? <p className="admin-quote-success" role="status">{state.success}</p> : null}
      <button className="admin-quote-submit" type="submit" disabled={pending}>{pending ? "Saving draft..." : "Save quotation draft"}</button>
    </form>
  );
}
