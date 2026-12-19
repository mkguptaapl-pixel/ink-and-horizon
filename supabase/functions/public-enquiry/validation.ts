export const ALLOWED_TYPES = new Set([
  "Print book",
  "Ebook",
  "Audiobook",
  "Video book",
  "Not sure yet",
]);

export type EnquiryInput = {
  authorName: string;
  authorEmail: string;
  bookTitle: string;
  publishingType: string;
  bookNote: string;
  privacyConsent: boolean;
  website?: string;
};

/**
 * Extract a candidate address from the Cloudflare header. This header is not
 * a universal Supabase Edge Function trust contract: only enable it after a
 * disposable probe confirms gateway overwrite behaviour on the exact route.
 * Never fall back to caller-controlled X-Forwarded-For.
 */
function isIpLiteral(value: string): boolean {
  if (value.includes(":")) {
    try {
      new URL(`http://[${value}]/`);
      return true;
    } catch {
      return false;
    }
  }
  const octets = value.split(".");
  return octets.length === 4 && octets.every((octet) =>
    /^\d{1,3}$/.test(octet) && Number(octet) >= 0 && Number(octet) <= 255
  );
}

export function isClientIpTrustEnabled(value: string | null): boolean {
  return value === "true";
}

export function trustedClientIp(headers: Headers): string | null {
  const candidate = (headers.get("cf-connecting-ip") ?? "").trim();
  if (!candidate || candidate.length > 64 || candidate.includes(",") || !isIpLiteral(candidate)) {
    return null;
  }
  return candidate;
}

export function validateEnquiry(value: unknown):
  | { ok: true; value: EnquiryInput }
  | { ok: false; reason: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, reason: "invalid_body" };
  }
  const input = value as Record<string, unknown>;
  const fields = ["authorName", "authorEmail", "bookTitle", "publishingType", "bookNote"];
  if (fields.some((field) => typeof input[field] !== "string")) {
    return { ok: false, reason: "invalid_fields" };
  }

  const authorName = (input.authorName as string).trim();
  const authorEmail = (input.authorEmail as string).trim().toLowerCase();
  const bookTitle = (input.bookTitle as string).trim();
  const publishingType = (input.publishingType as string).trim();
  const bookNote = (input.bookNote as string).trim();
  const website = typeof input.website === "string" ? input.website.trim() : "";

  if (authorName.length < 2 || authorName.length > 100) return { ok: false, reason: "invalid_name" };
  if (authorEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) {
    return { ok: false, reason: "invalid_email" };
  }
  if (bookTitle.length < 1 || bookTitle.length > 160) return { ok: false, reason: "invalid_title" };
  if (!ALLOWED_TYPES.has(publishingType)) return { ok: false, reason: "invalid_type" };
  if (bookNote.length > 1200) return { ok: false, reason: "message_too_long" };
  if (input.privacyConsent !== true) return { ok: false, reason: "consent_required" };

  return {
    ok: true,
    value: { authorName, authorEmail, bookTitle, publishingType, bookNote, privacyConsent: true, website },
  };
}

export function parseAllowedOrigins(raw: string): Set<string> {
  return new Set(raw.split(",").map((origin) => origin.trim()).filter(Boolean));
}


/**
 * Apply the atomic per-client quota before deciding whether a validated
 * enquiry is eligible for persistence. Honeypot submissions consume quota
 * but are accepted silently and never persisted.
 *
 * A rejected quota returns a non-persistable result. Provider failures are
 * intentionally allowed to throw so the HTTP handler can fail closed.
 */
export async function authorizeEnquiry(
  input: EnquiryInput,
  consumeRateLimit: () => Promise<boolean>,
): Promise<{ allowed: boolean; shouldPersist: boolean }> {
  const allowed = await consumeRateLimit();
  if (!allowed) return { allowed: false, shouldPersist: false };
  return { allowed: true, shouldPersist: !input.website };
}
