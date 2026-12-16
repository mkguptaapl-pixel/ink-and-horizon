import { createPublicEnquiryHandler } from "./handler.ts";
import { isClientIpTrustEnabled } from "./validation.ts";

Deno.serve(createPublicEnquiryHandler({
  allowedOrigins: Deno.env.get("ALLOWED_ORIGINS") ?? "",
  supabaseUrl: Deno.env.get("SUPABASE_URL") ?? "",
  serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  hmacSecret: Deno.env.get("RATE_LIMIT_HMAC_SECRET") ?? "",
  clientIpTrustConfirmed: isClientIpTrustEnabled(Deno.env.get("CLIENT_IP_HEADER_TRUST_CONFIRMED")),
}));
