export const ALLOWED_PUBLISHING_FORMATS = new Set(["ebook", "audiobook", "both"]);

export type QuoteEnquiry = {
  authorName: string;
  authorEmail: string;
  bookTitle: string;
  publishingFormat: "ebook" | "audiobook" | "both";
  projectBrief: string;
  privacyConsent: true;
  website: string;
};

export function validateQuoteEnquiry(value: unknown):
  | { ok: true; value: QuoteEnquiry }
  | { ok: false; reason: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, reason: "invalid_body" };
  }
  const input = value as Record<string, unknown>;
  const required = ["authorName", "authorEmail", "bookTitle", "publishingFormat", "projectBrief"];
  if (required.some((key) => typeof input[key] !== "string")) {
    return { ok: false, reason: "invalid_fields" };
  }

  const authorName = (input.authorName as string).trim();
  const authorEmail = (input.authorEmail as string).trim().toLowerCase();
  const bookTitle = (input.bookTitle as string).trim();
  const publishingFormat = (input.publishingFormat as string).trim();
  const projectBrief = (input.projectBrief as string).trim();
  const website = typeof input.website === "string" ? input.website.trim() : "";

  if (authorName.length < 2 || authorName.length > 100) return { ok: false, reason: "invalid_name" };
  if (authorEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) {
    return { ok: false, reason: "invalid_email" };
  }
  if (bookTitle.length < 1 || bookTitle.length > 180) return { ok: false, reason: "invalid_title" };
  if (!ALLOWED_PUBLISHING_FORMATS.has(publishingFormat)) return { ok: false, reason: "invalid_format" };
  if (projectBrief.length > 2000) return { ok: false, reason: "brief_too_long" };
  if (input.privacyConsent !== true) return { ok: false, reason: "consent_required" };

  return {
    ok: true,
    value: {
      authorName,
      authorEmail,
      bookTitle,
      publishingFormat: publishingFormat as QuoteEnquiry["publishingFormat"],
      projectBrief,
      privacyConsent: true,
      website,
    },
  };
}

export function parseAllowedOrigins(raw: string): Set<string> {
  const origins = new Set<string>();
  for (const item of raw.split(",")) {
    const value = item.trim();
    if (!value) continue;
    try {
      const parsed = new URL(value);
      const isLocalHttp = parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
      if ((parsed.protocol === "https:" || isLocalHttp) &&
          parsed.origin === value && parsed.pathname === "/" &&
          !parsed.search && !parsed.hash) {
        origins.add(parsed.origin);
      }
    } catch {
      // Invalid origins are ignored; wildcard CORS is never accepted.
    }
  }
  return origins;
}
