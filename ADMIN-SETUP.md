# ORVANIA PUBLISHING — Supabase Admin Setup

The repository contains the catalogue Admin portal at `/admin.html` and a separate Admin-only author enquiry inbox at `/admin-enquiries.html`. The inbox requires the additional migration `supabase/migrations/20261216000500_admin_public_enquiry_inbox.sql` after the secure intake migration. It is a code draft until the complete migration chain is validated on a dedicated disposable Supabase project and an authorised release is approved.

## Important security model
- The browser uses only the Supabase project URL and anon/publishable key. These are public project identifiers, not passwords.
- Never place a Supabase `service_role`, secret, database password, or personal access token in GitHub files or browser code.
- Database Row Level Security (RLS) is enabled by the SQL script. Only a user explicitly listed in `public.admin_users` can change books/authors.
- The admin portal is not active until you configure your own Supabase project and grant your account admin access.

## Setup (one time)
1. Open https://supabase.com/ and create a project. Save the database password privately; do not send it in chat.
2. In Supabase, open **SQL Editor → New query**. Open this repository file `supabase-schema.sql`, copy all of it into the editor, and click **Run**.
3. Open **Authentication → Users → Add user**. Create your admin account using your own email and a strong unique password. Confirm/create the user as prompted.
4. In Authentication → Users, copy the user's UUID (not the email).
5. Return to SQL Editor and run this query, replacing the UUID with the one you copied:
   ```sql
   insert into public.admin_users (user_id, role)
   values ('PASTE-USER-UUID-HERE', 'admin');
   ```
   This grant is intentionally manual. Visitors cannot grant themselves admin access.
6. Open **Project Settings → API** (or **Data API / API Keys**, depending on the dashboard version). Copy the **Project URL** and the **anon / publishable key**. Never copy a service_role or secret key.
7. In GitHub, open `supabase-config.js`, click Edit, replace:
   - `https://YOUR-PROJECT.supabase.co` with your Project URL
   - `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` with the anon/publishable key
   Save the commit.
8. Open `https://mkguptaapl-pixel.github.io/ink-and-horizon/admin.html`, sign in with the admin email/password, and test adding a draft book and author.

## What the current portal does
- Admin login/logout via Supabase Auth.
- Checks the signed-in user's grant in `admin_users`.
- Books: add, edit, delete; draft/published status.
- Authors: add, edit, delete; public/hidden profile.
- Public visitors can read only published books and public authors through the database API.
- All writes are blocked by RLS unless the signed-in user is an admin/editor.

## Current limitations
- This first stage does not yet connect the existing homepage book cards to the database; it manages records in Supabase. Homepage catalogue sync is a later step.
- Manuscript upload, order/payment management, password reset UI, MFA, audit history and staff invitation are not included yet.
- The public enquiry form is not yet connected to the new server-side intake path; it must not be described as a live database submission until the Edge Function and migrations are deployed and verified.
- The enquiry inbox migration is not applied to the connected Supabase project. Do not run it against production as part of this draft.
- GitHub Pages is static hosting. Supabase provides the authentication and database security.

If you later want to remove an admin, delete their row from `public.admin_users` in the Supabase SQL Editor. Do not delete their Auth account unless you also intend to disable their Supabase login entirely.
