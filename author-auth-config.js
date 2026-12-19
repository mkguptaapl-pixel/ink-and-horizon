/*
 * Isolated author-authentication configuration.
 * This is deliberately disabled until the disposable Supabase project has
 * been migrated, configured and tested. Never place a service_role key here.
 * A Supabase publishable/anon key is browser-visible by design and must rely
 * on RLS for authorization.
 */
window.ORVANIA_AUTHOR_AUTH_CONFIG = Object.freeze({
  enabled: false,
  projectRef: "amxedgyomoyylifblzxv",
  url: "https://amxedgyomoyylifblzxv.supabase.co",
  publishableKey: ""
});
