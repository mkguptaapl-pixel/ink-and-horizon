# ORVANIA PUBLISHING — Page and Functionality Inventory

**Audit date:** 16 December 2026  
**Source baseline:** repository `main` as inspected on 16 December 2026  
**Scope:** static source inspection only. This is not a live-browser, hosted Supabase, penetration, accessibility or production acceptance test.

## 1. Routes and page inventory

| Route / asset | Purpose | Source-observed functionality | Backend dependency | Audit status |
|---|---|---|---|---|
| `/` / `index.html` | Public homepage | Navigation anchors, mobile menu toggle, English/Hindi text toggle, book-category filters, featured/sample book cards, author section, publishing enquiry form, public catalogue fetch | Supabase browser client reads published `books` and public `authors`; enquiry uses `mailto:` | Source inspected; hosted data and live interactions not fully verified |
| `/publishing-services.html` | Publishing services information | Static service/process/format/FAQ content, Home and submission links, dynamically inserted language toggle | None visible in page source | Source inspected; claims/pricing/terms need business/legal review |
| `/admin.html` | Admin/Editor catalogue portal | Supabase password sign-in, session restore, admin_users role lookup, Books/Authors tabs, create/edit, Admin-only Delete UI, refresh, sign-out | Supabase Auth and `admin_users`, `books`, `authors` tables with RLS | Source inspected; live auth and hosted authorization not verified by this audit |
| `/assets/orvania-logo.svg` | Brand asset | SVG logo | None | Path referenced by public/admin pages |
| `/CNAME` | Custom-domain configuration | Contains the configured custom hostname | Hosting provider/repository settings | Source exists; live DNS/HTTPS configuration requires external verification |

## 2. Homepage interaction inventory

| Element | Source behaviour | Important limitation / test needed |
|---|---|---|
| Brand link | Navigates to `#home` | Confirm route/anchor on live domain |
| Navigation links | Navigate to page sections or Publishing Services page | Check every anchor target and mobile menu close behaviour |
| Language button | Replaces text from `data-en` / `data-hi` attributes | Verify all text, document language, accessibility names and no missing translations |
| Mobile menu button | Toggles `open` class on navigation | Verify keyboard operation, focus handling and narrow viewports |
| Book filters | Filter current `.book-card` elements by `data-category` | Verify filter state after asynchronous catalogue cards are appended |
| Static book cards | Four cards are present in HTML, including featured/upcoming/sample content | Distinguish actual published books from illustrative/marketing cards; ensure not mistaken for live catalogue inventory |
| Public catalogue loader | Reads published books and public authors from Supabase; creates DOM nodes with `textContent` for record content | No explicit loading/empty state; errors only logged to console; live RLS and relation shape unverified; static cards remain alongside fetched cards |
| Publishing enquiry form | Browser validation and length checks; builds email draft using `mailto:mkgupta@gmail.com`? | No server submission, no stored enquiry, mail client may be unavailable; privacy and success messaging should be explicit |
| Toast | Displays brief status text before opening email draft | Message can imply email app will open, but cannot confirm that it did |
| Footer links | Navigate to page anchors and Services page | Check all targets and legal/privacy links are present (no full legal page routes observed) |

## 3. Publishing Services page inventory

- Static service descriptions and publishing process steps.
- Print/eBook, audiobook/video-book and market overview cards.
- FAQ addresses manuscript acceptance, sales guarantees, copyright and languages.
- CTA navigates to `index.html#publishing`.
- Language toggle is inserted by inline JavaScript and updates text with `innerHTML` from page-authored data attributes.
- No backend forms, author account actions, package checkout, price calculator or order status interface were observed in this page source.
- Pricing, service scope, distribution availability and contract language require owner/business/legal approval before being represented as binding offers.

## 4. Admin portal interaction inventory

| Element / flow | Source behaviour | Verification required |
|---|---|---|
| Supabase config | Reads browser-safe URL and publishable key from `supabase-config.js` | Confirm no service-role or provider secret is present in client files/build output |
| Login form | Calls Supabase `signInWithPassword` | Test invalid credentials, network failure, rate limiting, email verification and session handling |
| Role lookup | Reads current user's `admin_users` row; accepts `admin` or `editor`; signs out if absent/unknown | Verify with real JWTs and hosted RLS, not only mock role values |
| Session restore | Calls `getSession`; listens for auth state changes | Test expiry, refresh, revoked session and multiple tabs |
| Books tab | Loads `books`, renders records, loads Author options | Verify draft/public visibility and database error states |
| Authors tab | Loads `authors`, renders records | Verify private author records never leak to anonymous clients |
| Save button/form | Calls insert or update based on selected tab | Test duplicate submissions, validation, server errors, stale edits and concurrent updates |
| Edit buttons | Populate form from selected record | On current `main`, direct and delegated click handlers are both bound; PR #47 removes the duplicate delegated handler but remains Draft |
| Delete buttons | Rendered only for UI role `admin`; confirm then delete | UI visibility is not authorization; server RLS must independently deny Editor DELETE |
| Refresh | Reloads current tab records | Test loading, empty, error and repeated clicks |
| Cancel edit | Resets form and exits edit mode | Test switching tabs while editing and unsaved changes |
| Sign out | Calls Supabase signOut and shows login panel | Test credential fields clear, session ends and browser back does not expose dashboard |

## 5. Database objects observed in source

The checked-in `supabase-schema.sql` defines:

- `public.admin_users`: Auth user UUID and role (`admin` / `editor`).
- `public.authors`: name, bio, public visibility and timestamps.
- `public.books`: title, optional author foreign key, genre, draft/published status and timestamps.
- `public.is_orvania_admin()`: SECURITY DEFINER role helper, with a fixed `search_path`.
- RLS policies for self admin-grant read, public visible-author read, published-book read and role-gated writes.
- Table grants allow authenticated insert/update/delete on Authors and Books; RLS is therefore essential to enforce role boundaries.

**Known policy concern:** the current checked-in helper returns true for both Admin and Editor. The checked-in DELETE policies use that helper. Draft PR #38 proposes Admin-only DELETE restrictions. Do not apply to Production without review, backup/rollback plan, disposable regression evidence and explicit owner approval.

## 6. Dependencies and supply-chain review

- Admin page loads Supabase JS from jsDelivr using the major-version URL `@supabase/supabase-js@2`; no Subresource Integrity attribute was observed in the inspected tag.
- Google Fonts are loaded from Google Fonts on public pages.
- Playwright is used for browser automation in the development/test environment.
- A full lockfile/SBOM and dependency advisory review is not established by this page inventory.
- Consider pinning browser-delivered dependencies to a reviewed immutable version and integrity strategy, while testing cache/CSP compatibility before changing production.

## 7. Current automated test evidence

PR #47 latest reviewed head `9a85774259fb84d35cecf588141f79a341c048a9` completed GitHub Actions run #49721038134 with **26/26 Playwright tests passing** across Chromium desktop and mobile. Tests use mocked Supabase data; they do not verify hosted Auth or RLS. The login test verifies the form hides after sign-in and reappears after logout; Chromium autofill can restore a previously entered email, so empty-field assertions are not used as a browser-level acceptance test.

Covered source tests include:
- Admin vs Editor UI visibility in mocked data.
- Edit and Delete UI interactions using mocked Supabase.
- Login success/logout panel transitions.
- Books creation and Authors create/update/delete using mock data.
- Public homepage load and key sections.
- Local page links and Publishing Services route.
- Signed-out Admin portal view.
- Submission form required-field presence without submitting.

Not established by this run:
- Real hosted Supabase authentication, JWT claims, RLS or Storage rules.
- Live production write/delete operations.
- Secure manuscript upload/download.
- Payment, orders, royalties, password reset or MFA.
- Cross-author data isolation.
- Full WCAG accessibility, broad viewport matrix or production performance.

## 8. Immediate source-audit backlog

1. Integrate and review the duplicate Admin event-handler correction in PR #47; preserve one-action regression tests.
2. Add explicit tests that login email/password inputs are empty after sign-in and logout; include failed sign-in behaviour.
3. Resolve static sample cards versus database-driven published catalogue and add visible loading/empty/error states.
4. Replace or clearly label the `mailto:` enquiry flow only after secure server-side intake is ready.
5. Verify public catalogue RLS and private draft denial in a disposable hosted Supabase project.
6. Review and test Admin-only DELETE policies for both Books and Authors.
7. Add negative authorization tests for Editor and anonymous users at the database/API layer.
8. Add accessibility, dependency/SBOM, security-header and performance checks.
9. Verify hosting, DNS, HTTPS, deployment source and live route parity without making changes.
10. Keep manuscript upload disabled until quarantine, scanning, isolated processing and authorization are implemented and verified.

## 9. Explicit exclusions

This inventory does not claim that the live website was comprehensively crawled or tested, that production Supabase was modified, that any manuscript upload exists, or that the platform is release-ready. Source presence and mocked test success are not equivalent to production capability.

## Mandatory Supabase private-data review

Before adding or changing any Supabase-backed feature, enumerate every table, view, RPC/function and Storage bucket touched by the feature. For each object, document whether it contains private author, order, payment, manuscript, identity, contact or royalty data; confirm RLS is enabled on private tables; review grants and policies; and run role-based allow/deny tests including cross-author ID substitution. Never put the `service_role` key in frontend code or client bundles. Any privileged server-side credential must remain in a protected server environment. A UI-only permission check does not count as authorization evidence. Use synthetic data in a disposable hosted project, and do not mark the issue closed based only on mocks or local SQL.


## Latest Admin UI regression evidence — 16 December 2026

PR #47 remains Draft/open at head `9a85774259fb84d35cecf588141f79a341c048a9`. Exact-head workflow run [#49721038134](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49721038134) passed **26/26** Playwright tests across Chromium desktop and mobile. Coverage includes mocked Admin/Editor UI visibility, Books and Authors CRUD, one-confirmation Delete behaviour, login panel transitions and read-only public page checks. This is repository CI evidence only; no hosted Supabase or production verification is implied.


## Playwright execution model correction — 16 December 2026

The earlier Playwright configuration defaulted to GitHub Pages rather than the checked-out branch. This meant some CI runs were only smoke-testing the deployed site and did not verify the PR's changed UI. The corrected configuration now starts `scripts/serve-static.mjs` on loopback for local/loopback `BASE_URL` values and serves the checked-out repository. Non-loopback `BASE_URL` values are reserved for explicit external smoke tests.

Exact-head local browser evidence now includes:
- Public site redesign PR #1: 94 passed.
- Author portal PR #11: 114 passed.
- Manuscript workspace shell PR #14: 50 passed.
- Admin panel PR #47: 26 passed.
- Public catalogue PR #49: 20 passed.
- Enquiry inbox/security PR #43: 66 passed plus 12 Deno tests.
- Enquiry anti-abuse PR #45: 66 passed plus 12 Deno tests.
- Honeypot/rate-limit PR #46: 66 passed plus 15 Deno tests.

PR #33 also passed the synthetic full migration-chain/RLS workflow and 56 Playwright tests; PR #38 passed the focused PostgreSQL Admin-only DELETE RLS test. These are CI/ephemeral fixtures, not hosted Supabase verification. PR #41, #42 and #48 still require fresh exact-head evidence for their current branch states where CI did not rerun after test-target changes.

The release gate remains blocked on hosted disposable Supabase Auth/JWT/RLS/Storage testing, exact-route IP provenance, live canonical-domain manual verification, the enquiry form decision/connection, backup/restore and independent QA. Manuscript upload remains disabled.
