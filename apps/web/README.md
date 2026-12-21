# ORVANIA Publishing Platform — Next.js application

This application is the account-based platform implementation. It is developed separately from the existing root-level static website until production deployment is explicitly approved.

## Local development

Requires Node.js 22 or later. The app can be installed and started without purchasing a service or AI subscription.

For cloud sign-in and cloud-backed author records only, optionally copy \`.env.example\` to \`.env.local\` and add the URL and publishable key for an ORVANIA test Supabase project on its free plan. Never use a service-role or secret key in browser-exposed variables. Without these optional values, cloud account features show a setup notice; local-only tools and the Agent Office browser task board remain local. Do not enable paid Supabase upgrades or metered billing.

Run:

\`\`\`bash
cd apps/web
npm install
npm run dev
\`\`\`

Open http://localhost:3000.

## Verification

\`\`\`bash
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
\`\`\`

## Implemented routes

- \`/\` — public editorial homepage
- \`/bookstore\` — discovery preview
- \`/media\` — audio and video book preview
- \`/moodverse\` — mood-led discovery preview
- \`/packages\` — publishing services preview
- \`/academy\` — author learning preview
- \`/auth\` — invitation-based email/password sign in
- \`/author\` — authenticated author workspace and cloud-backed manuscript project metadata
- \`/author/design\` — local cover design studio
- \`/author/interior\` — local manuscript formatting studio
- \`/reader\` — reader library preview
- \`/checkout\` — commerce preview (payments disabled)
- \`/admin\` — operations preview

## Account and data boundaries

- Authentication uses Supabase SSR cookie sessions. Server-side identity checks use verified claims; database reads and writes run as the signed-in user and are constrained by Supabase RLS.
- Author access is invitation-based. A valid sign-in alone does not grant author workspace access; an active \`author_accounts\` mapping is required.
- Author project records are stored in \`public.manuscript_projects\`. The author ownership policy is enforced by Supabase RLS.
- Manuscript file upload, malware scanning, cloud-linked design editing, reader entitlements, protected media, checkout, payments and admin authorization are not enabled by this change.
- The app shows an explicit setup notice when Supabase environment variables are absent. It never reports browser-local storage as cloud persistence.

## Deployment boundary

The Next.js app is not deployed. Do not point the production domain or change DNS from this branch. The existing GitHub Pages workflow and root static website remain untouched. No production Supabase schema or data has been changed by this implementation.
