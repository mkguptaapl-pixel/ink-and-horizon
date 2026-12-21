import type { Metadata } from "next";
import { QuoteEnquiryForm } from "@/components/quote-enquiry-form";

export const metadata: Metadata = {
  title: "Request a Publishing Quote",
  description: "Request a written quotation for ORVANIA eBook and audiobook publishing services.",
};

export default function EnquiryPage() {
  return (
    <main id="main-content" className="author-workspace">
      <section className="author-workspace-heading">
        <p className="eyebrow"><span /> FOR AUTHORS · PHASE 1</p>
        <h1>Bring your book<br /><em>to readers.</em></h1>
        <p>Start with a clear conversation. Tell us whether you need eBook publishing, audiobook production or both. We will review your enquiry and provide a written quotation before work begins.</p>
      </section>
      <QuoteEnquiryForm />
    </main>
  );
}
