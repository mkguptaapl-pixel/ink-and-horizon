"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";

type CheckoutSession = { key_id: string; order_id: string; amount: number; currency: string; payment_attempt_id: string; mode: "test" };
type CheckoutResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type CheckoutOptions = {
  key: string; amount: number; currency: string; name: string; description: string; order_id: string;
  handler: (response: CheckoutResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
  theme?: { color?: string };
};

declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => { open: () => void };
  }
}

export function AuthorPaymentCheckout({ invoiceId, invoiceNumber }: { invoiceId: string; invoiceNumber: string }) {
  const router = useRouter();
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function startCheckout() {
    const RazorpayConstructor = window.Razorpay;
    if (!scriptReady || !RazorpayConstructor) {
      setError("Secure checkout is still loading. Please wait a moment and try again.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const createResponse = await fetch("/api/payments/razorpay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ invoice_id: invoiceId }),
      });
      const session = await createResponse.json() as CheckoutSession | { error?: string };
      if (!createResponse.ok || !("key_id" in session)) throw new Error("error" in session ? session.error : "Sandbox checkout could not be started.");
      const checkout = new RazorpayConstructor({
        key: session.key_id,
        amount: session.amount,
        currency: session.currency,
        name: "ORVANIA",
        description: "Invoice " + invoiceNumber,
        order_id: session.order_id,
        theme: { color: "#203a46" },
        handler: async (result) => {
          try {
            const verifyResponse = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                payment_attempt_id: session.payment_attempt_id,
                razorpay_order_id: result.razorpay_order_id,
                razorpay_payment_id: result.razorpay_payment_id,
                razorpay_signature: result.razorpay_signature,
              }),
            });
            const verified = await verifyResponse.json() as { message?: string; error?: string };
            if (!verifyResponse.ok) throw new Error(verified.error ?? "Checkout verification failed.");
            setMessage(verified.message ?? "Checkout signature verified. Waiting for final payment confirmation.");
            router.refresh();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Payment status could not be verified.");
          }
        },
        modal: { ondismiss: () => setMessage("Checkout closed. No payment confirmation has been received.") },
      });
      checkout.open();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sandbox checkout is unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="author-payment-checkout">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" onLoad={() => setScriptReady(true)} onError={() => setError("Razorpay Checkout could not be loaded. Please try again later.")} />
      <button type="button" className="button button-dark" disabled={!scriptReady || busy} onClick={startCheckout}>
        {busy ? "Preparing secure checkout…" : scriptReady ? "Pay invoice (sandbox test)" : "Loading secure checkout…"}
      </button>
      <p className="local-storage-notice">Sandbox/test mode only. A payment is recorded as paid only after ORVANIA receives and verifies Razorpay&apos;s signed capture webhook.</p>
      {error && <p className="author-form-error" role="alert">{error}</p>}
      {message && <p className="author-form-success" role="status">{message}</p>}
    </div>
  );
}
