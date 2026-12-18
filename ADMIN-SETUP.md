# ORVANIA PUBLISHING — Supabase Admin Setup

The repository contains a protected admin portal at /admin.html. It supports Supabase email/password sign-in and admin/editor access checks for catalogue records.

## Important security model
- The browser uses only the Supabase project URL and anon/publishable key. These are public project identifiers, not passwords.
- Never place a Supabase service_role key, secret, database password, or personal access token in GitHub files or browser code.
- Database Row Level Security (RLS) controls access. A signed-in user must have an authorised row in public.admin_users to use the admin workspace.
- The admin portal is not active until the Supabase project schema, policies and authorised admin account are configured.
- The public homepage performs read-only queries for published books and public author profiles. UI tests use mock data and do not need to change production records.

## Setup (one time)
1. Open https://supabase.com/ and create or select the intended project. Keep the database password private; do not send it in chat.
2. In Supabase, open SQL Editor → New query. Review supabase-schema.sql, then apply it only to the intended project after confirming the target project reference.
3. Open Authentication → Users → Add user. Create the admin account using a strong, unique password.
4. Copy the user's UUID from Authentication → Users.
5. In SQL Editor, add the user to public.admin_users with the intended role, replacing the placeholder UUID:
   
       insert into public.admin_users (user_id, role)
       values ('PASTE-USER-UUID-HERE', 'admin');

   This grant is intentionally manual. Visitors cannot grant themselves admin access.
6. Open Project Settings → API (or Data API / API Keys, depending on the dashboard version). Copy only the Project URL and the anon / publishable key. Never copy a service-role or secret key.
7. Configure supabase-config.js with the intended project URL and anon/publishable key. Do not commit private keys.
8. Open https://orvaniaglobal.com/admin.html after deployment and sign in with the authorised admin account.

## Current portal scope
- Admin login/logout via Supabase Auth.
- Checks the signed-in user's role through admin_users.
- Books: add, edit and delete, subject to database grants and RLS.
- Authors: add, edit and delete, subject to database grants and RLS.
- Public visitors can read only published books and public author profiles through the read-only catalogue queries and database policies.
- All writes are controlled by Supabase grants and RLS, not by hiding frontend buttons.

## Current limitations
- The public enquiry form currently opens a pre-filled email draft. It does not submit to a backend, upload manuscripts or create a database record.
- Manuscript upload, order/payment management, password-reset UI, MFA, audit history, staff invitations and royalty statements are not part of this basic portal.
- GitHub Pages/custom static hosting serves the public interface. Supabase provides authentication and database services.
- A website UI test or successful admin login does not replace a review of production RLS, storage policies and access grants.

Do not paste service-role keys or account passwords into chat. Never run test fixture seeding or live security tests against the production project.
