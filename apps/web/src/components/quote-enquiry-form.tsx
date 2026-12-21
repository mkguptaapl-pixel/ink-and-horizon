"use client";

import { useRef, useState, type FormEvent } from "react";

type SubmissionState = "idle" | "pending" | "success" | "error";

export function QuoteEnquiryForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<SubmissionState>("idle");
  const [message, setMessage] = useState("");

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "pending") return;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (!supabaseUrl || !publishableKey) {
      setState("error");
      setMessage("The enquiry service is not configured yet. Please try again later.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const payload = {
      authorName: String(form.get("authorName") ?? ""),
      authorEmail: String(form.get("authorEmail") ?? ""),
      bookTitle: String(form.get("bookTitle") ?? ""),
      publishingFormat: String(form.get("publishingFormat") ?? ""),
      projectBrief: String(form.get("projectBrief") ?? ""),
      privacyConsent: form.get("privacyConsent") === "on",
      website: String(form.get("website") ?? ""),
    };

    setState("pending");
    setMessage("");
    try {
      const endpoint = new URL("/functions/v1/phase1-quote-enquiry", supabaseUrl);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: publishableKey,
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) throw new Error("Too many enquiries were sent from this connection. Please try again after 15 minutes.");
        if (response.status === 400) throw new Error("Please check the details and privacy consent, then try again.");
        throw new Error("We could not submit your enquiry right now. Please try again later.");
      }
      if (result.accepted !== true) throw new Error("We could not confirm your enquiry. Please try again.");
      formRef.current?.reset();
      setState("success");
      setMessage("Your enquiry has been received. ORVANIA will review the project details and share the next steps.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "We could not submit your enquiry right now.");
    }
  }

  return (
    <section className="author-project-create quote-enquiry-card" aria-labelledby="quote-enquiry-title">
      <div>
        <p className="eyebrow">START YOUR PUBLISHING PROJECT</p>
        <h2 id="quote-enquiry-title">Tell us about your book.</h2>
        <p>Share a few details to request a written quotation for eBook or audiobook publishing. ORVANIA will confirm scope, deliverables, price and timeline before any work begins.</p>
        <p className="orvania-auth-footnote">Please do not upload or send an unpublished manuscript with this enquiry. Secure manuscript submission is a separate step after project review.</p>
      </div>
      <form ref={formRef} className="quote-enquiry-form" onSubmit={submitEnquiry}>
        <label htmlFor="quote-author-name">Your name</label>
        <input id="quote-author-name" name="authorName" autoComplete="name" minLength={2} maxLength={100} required />

        <label htmlFor="quote-author-email">Email address</label>
        <input id="quote-author-email" name="authorEmail" type="email" autoComplete="email" maxLength={254} required />

        <label htmlFor="quote-book-title">Book title</label>
        <input id="quote-book-title" name="bookTitle" maxLength={180} required />

        <label htmlFor="quote-publishing-format">What would you like to publish?</label>
        <select id="quote-publishing-format" name="publishingFormat" defaultValue="ebook" required>
          <option value="ebook">eBook publishing</option>
          <option value="audiobook">Audiobook publishing</option>
          <option value="both">Both eBook and audiobook</option>
        </select>

        <label htmlFor="quote-project-brief">Tell us about the project <span className="optional-label">(optional)</span></label>
        <textarea id="quote-project-brief" name="projectBrief" rows={4} maxLength={2000} placeholder="Language, approximate word count, current manuscript status or the support you need." />

        <div className="quote-enquiry-honeypot" aria-hidden="true">
          <label htmlFor="quote-website">Leave this field empty</label>
          <input id="quote-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <label className="quote-consent">
          <input type="checkbox" name="privacyConsent" required />
          <span>I agree that ORVANIA may use these details to respond to my publishing enquiry. I have not included confidential manuscript content.</span>
        </label>

        {message && <p className={state === "error" ? "author-form-error" : "author-form-success"} role={state === "error" ? "alert" : "status"}>{message}</p>}
        <button className="button button-dark author-create-button" type="submit" disabled={state === "pending"}>
          {state === "pending" ? "Submitting enquiry…" : "Request a written quotation ↗"}
        </button>
      </form>
    </section>
  );
}
