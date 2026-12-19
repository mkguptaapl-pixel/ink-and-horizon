# ORVANIA PUBLISHING — Supabase Admin Setup

The repository contains a protected admin portal at /admin.html. It supports Supabase email/password sign-in, catalogue management and (after the author-enquiry migration is deployed) a private author-enquiry inbox.

## Important security model
- The browser uses only the Supabase project URL and anon/publishable key. These are public project identifiers, not passwords.
- Never place a Supabase secret/service-role key, database password, or personal access token in GitHub files or browser code.
- Database Row Level Security (RLS) controls access. A signed-in user must have an authorised row in public.admin_users to use the admin workspace.
- Author enquiry records are inserted only by the server-side submit-author-enquiry Edge Function. The public browser cannot read the enquiry table.
- The author-enquiry migration must be applied before its admin tab can work. It is not applied automatically by this repository update.
- The public homepage reads published books and public author profiles. UI tests use mock data and do not change production records.

## Existing admin setup
1. Confirm the exact Supabase project reference in the Dashboard before making any change.
2. Review supabase-schema.sql. Do not re-run an initial schema script blindly on an existing database.
3. Create the intended Auth user in Authentication → Users.
4. Grant the user admin/editor role in public.admin_users using the SQL instructions in the schema/setup documentation.
5. Configure supabase-config.js with the project URL and browser-safe anon/publishable key only.
6. Open /admin.html and sign in with the authorised account.

## Author enquiry workflow — test project first
Read docs/AUTHOR-ENQUIRY-WORKFLOW.md before deploying the new feature.

- Apply supabase/migrations/20261218000100_author_enquiries.sql to the approved disposable ORVANIA-IP-TEST project first.
- Deploy supabase/functions/submit-author-enquiry only after setting its server-side environment.
- Configure ORVANIA_ALLOWED_ORIGINS with exact approved origins.
- Configure ORVANIA_RATE_LIMIT_SALT as a private random value (at least 32 characters).
- Supabase provides SUPABASE_URL and SUPABASE_SECRET_KEYS to hosted Edge Functions. Older projects may expose SUPABASE_SERVICE_ROLE_KEY. Never paste these values into chat or commit them.
- The Edge Function checks the supplied apikey against the project's SUPABASE_PUBLISHABLE_KEYS (or legacy SUPABASE_ANON_KEY), validates the Origin, validates fields and consent, checks a honeypot, and applies rate limits.
- Admin/editor roles can read enquiry records and update only the status. The database trigger updates updated_at. No client-side delete access is provided.
- The enquiry feature does not upload manuscripts or send automated emails yet.

## Current portal scope
- Admin login/logout through Supabase Auth.
- Checks the signed-in user's role through admin_users.
- Books: add, edit and delete, subject to database grants and RLS.
- Authors: add, edit and delete, subject to database grants and RLS.
- Author enquiries: view the latest 100 records and change their status (new, in review, responded, closed or spam), once the migration has been deployed.
- Public visitors can read only published books and public author profiles through read-only catalogue queries and database policies.

## Remaining limitations
- The privacy notice at privacy.html is a draft and must receive business/legal review before the online enquiry endpoint is enabled for real authors.
- Confirm ORVANIA's legal operating name, privacy contact, retention/deletion period, data processors and any cross-border processing disclosures before launch.
- No CAPTCHA/Turnstile integration is included yet. Current anti-abuse controls are baseline protections, not a guarantee against sophisticated bots.
- No automatic acknowledgement or notification email is sent. Staff must check the Admin Portal.
- Manuscript upload, orders/payments, MFA, audit history, staff invitations and royalty statements are not part of this basic portal.
- A successful UI test does not replace review of production RLS, storage policies, database grants or deployed Edge Function secrets.

Never paste service-role/secret keys or account passwords into chat. Do not run fixture seeding, migrations or live security tests against the production project without a separate reviewed change and explicit approval.
