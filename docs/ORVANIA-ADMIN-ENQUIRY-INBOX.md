# ORVANIA Admin Author Enquiry Inbox

## Scope
This slice adds an Admin-only enquiry inbox page at `/admin-enquiries.html`, linked from the existing Admin workspace. It does not deploy the page, apply migrations, connect the public website form, or send email notifications.

## Access model
- The browser session must be authenticated through Supabase Auth.
- The page checks the signed-in user's `public.admin_users` grant and requires role exactly `admin`. Editors are denied before the inbox is shown.
- PostgreSQL RLS independently enforces the same Admin-only rule for reads and status updates. The UI role check is not treated as a security boundary.
- Restrictive RLS policies ensure a future broad permissive policy cannot expose enquiry records to Editors.
- The browser receives SELECT access to enquiry rows only for Admins and column-level UPDATE permission for `status` only.
- Author name, email, book title, publishing type, message and timestamps cannot be changed by a browser session. No browser role can insert or delete enquiry records.
- The service-role key remains confined to the Edge Function. It must never appear in static assets.

## Inbox behaviour
- Lists the newest 500 enquiries; refresh reloads the list.
- Search filters the loaded rows by author name, email, book title and message.
- Status filters: New, In review, Responded and Closed.
- Admin may change only the workflow status.
- All user-supplied values are inserted into the page as text, not HTML.
- No attachments or manuscript files are accepted.
- No email/SMS notification, reply composer, export, deletion or retention automation is included.

## Database migration
Apply `supabase/migrations/20261216000500_admin_public_enquiry_inbox.sql` only after the existing enquiry intake migration `20261216000400_public_enquiry_intake.sql` and after testing the full chain on a dedicated disposable Supabase project.

The migration grants authenticated SELECT and column-level UPDATE(status), then constrains both operations with permissive and restrictive Admin-only RLS policies. Existing anonymous/authenticated direct write denial and service-role intake remain unchanged.

## Verification
The disposable PostgreSQL fixture includes:
- Anonymous read and update denied.
- Editor cannot read enquiries or update status, even when broad permissive fixture policies are added.
- Editor cannot change contact fields.
- Admin can read enquiries and change status.
- Admin cannot change contact fields through the browser role.
- Status changes persist.

Playwright coverage uses isolated mocked data and checks Admin access, Editor denial, status changes, search/filter behaviour and safe text rendering. These tests do not replace a disposable hosted Supabase Auth/RLS validation.

## Release gates still open
1. Run the complete PR workflow and resolve every failure.
2. Apply the migration to a dedicated disposable Supabase project and test actual Auth/JWT/RLS behaviour.
3. Confirm privacy notice, retention/deletion schedule, authorised Admin accounts and operational response process.
4. Only after owner approval, connect the public enquiry form and deploy the Edge Function/migrations.
5. Do not represent email notifications or live enquiry intake as active until separately implemented and verified.
