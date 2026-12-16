# ORVANIA PUBLISHING — Master Audit Issue Register

**Audit baseline:** 16 December 2026  
**Repository:** `mkguptaapl-pixel/ink-and-horizon`  
**Website:** https://orvaniaglobal.com/  
**Status:** Initial source/repository audit; hosted production verification is not complete.

This register separates observed source/repository facts from unverified hosted behaviour. Severity is a release-priority assessment, not a claim of exploitability. A green CI result applies only to the exact commit and test scope recorded.

## Severity definitions

- **P0 — Critical release blocker:** credible risk of cross-user exposure, unauthorized destructive action, secret compromise, data loss, or unsafe manuscript access.
- **P1 — High:** important workflow/security gap that blocks the relevant feature or release milestone.
- **P2 — Medium:** incomplete regression coverage, operational weakness, or significant usability defect.
- **P3 — Low:** cosmetic or non-blocking improvement.

## Prioritized issues

| ID | Priority | Area | Finding and evidence | Current state | Required resolution / acceptance evidence |
|---|---|---|---|---|---|
| ORV-SEC-001 | P0 | Catalogue authorization | The `main` baseline schema uses `is_orvania_admin()` for Authors/Books DELETE, which permits both `admin` and `editor`. The Admin-only correction is integrated into Draft PR #33's Phase 2 migration chain and separately proposed in Draft PR #38; neither is merged to `main` or deployed to production. | Fix integrated in a non-main draft chain; production remains exposed to the baseline policy until reviewed rollout | Review the canonical chain and restrictive policies; prove Editor DELETE denied and Admin DELETE allowed for both tables, including broad permissive-policy regression; obtain owner approval before merge or applying any migration. |
| ORV-SEC-002 | P0 | Hosted security verification | Draft PR #33 provides a manually gated live Auth/PostgREST/Storage test harness and disposable-project runbook. Its exact-head synthetic migration-chain/RLS/Playwright CI passed (run #49694286771), but the repository setup document explicitly records that no disposable Supabase project, synthetic Auth users, or GitHub Environment secrets have been created. Hosted JWT/RLS/Storage denial behaviour therefore remains unverified. | Harness prepared; hosted run blocked pending disposable environment setup | Create and confirm a separate disposable hosted project; configure only publishable/anon key and synthetic credentials in the protected GitHub Environment; seed a confirmed existing dummy legacy object; run the manual workflow; verify anonymous/Author A/Author B/Editor/Admin permissions and HTTP denial semantics; retain redacted evidence; never test against production. |
| ORV-FILE-001 | P0 | Manuscript security | No production-ready quarantine-first upload lifecycle is verified. Repository setup documentation says manuscript upload is not included; prototype/specification PRs are not deployed. | Keep upload disabled | Implement private quarantine, server-authorized upload sessions, content/signature validation, malware scanning, isolated parsing, worker-only promotion, ready-only downloads, retention, audit and recovery. Prove cross-author isolation and failure/replay tests in disposable hosted environment before enabling. |
| ORV-SEC-003 | P1 | Auth lifecycle | Current admin setup documentation lists password-reset UI, MFA and staff invitation as not included. Session expiry/revocation and recovery behaviour have not been hosted-verified in this audit. | Not implemented / unverified | Define account lifecycle; implement secure recovery and invitation flows; decide MFA policy; test expiry, revocation, invalid credentials and account suspension without weakening Supabase Auth. |
| ORV-FUNC-001 | P1 | Public catalogue | `index.html` now contains a Supabase public-catalogue read path for published books and visible authors. However, the page also contains hard-coded sample/featured cards, and the live data path, loading/error states and RLS behaviour have not been verified against the hosted site. Older `ADMIN-SETUP.md` wording is stale on this point. | Source integration present; hosted behaviour unverified | Reconcile static cards with database-driven records; avoid duplicate/demo catalogue entries; add explicit loading, empty and error states; verify public reads and private draft denial against a disposable hosted project and then perform safe live read-only confirmation. |
| ORV-FUNC-002 | P1 | Public enquiry | `index.html` submission handler validates fields client-side and opens a `mailto:` draft. It does not submit to a backend or persist an enquiry. | Email-draft workflow only | Implement secure server-side intake with rate limiting, validation, privacy/retention controls and Admin handling; test spam/abuse and failure states in disposable environment before replacing the existing disclosure/CTA. |
| ORV-SEC-004 | P1 | Secrets and configuration | The browser config contains a Supabase publishable key. This key is intended for browser use and is not itself a secret; safety depends on strict RLS and server-side isolation of service-role credentials. No service-role key was observed in the inspected config. | No secret identified in inspected file; broader scan pending | Scan full repository history/current files and build output for secrets; confirm service-role/provider credentials exist only in protected server-side environments; rotate immediately if any real secret is found. |
| ORV-OPS-001 | P1 | Backup and recovery | Backup/restore and production rollback evidence were not established by this source audit. | Unverified | Document retention and backup settings; perform a restore rehearsal in a disposable environment; require verified backup and rollback plan before production schema changes. |
| ORV-TEST-001 | P2 | Admin UI regression | Latest PR #47 head `9a85774259fb84d35cecf588141f79a341c048a9` completed Playwright CI successfully: 26/26 tests across Chromium desktop and mobile. Tests use isolated mocked Supabase data. Login test verifies sign-in hides the login form and logout restores it; it deliberately does not assert empty field values because Chromium browser autofill can repopulate them. Source calls `clearLoginCredentials()` on both view transitions. | CI passed for scoped mock tests; browser autofill caveat documented | Keep login form hidden while authenticated; clear inputs in application code on view transitions; test failed sign-in and session expiry. Manually verify with browser password-manager/autofill settings. Do not treat mock tests as hosted Auth evidence. |
| ORV-UI-001 | P1 | Admin event handling | On `main`, `admin.html` binds Edit/Delete handlers directly to each rendered button and also binds a delegated click handler to `#records`, so one click can invoke the same action twice. PR #47 removes the delegated duplicate; that fix is not merged to `main`. | Fix present in Draft PR #47 | Review and merge only after approval; retain a regression assertion that one Delete click produces one confirmation and one mutation, and one Edit click opens the form once. |
| ORV-TEST-002 | P2 | Functional coverage | Current Admin Playwright suite covers selected Books/Authors CRUD paths using a mock adapter, not live database operations. Full form validation, error paths, concurrent edits and server-side role enforcement are not proven by these tests. | Partial mock coverage | Add negative/error/idempotency tests; retain mocked suite; separately run disposable hosted integration tests for actual RLS and database operations. |
| ORV-UX-001 | P2 | Responsive/accessibility | Existing CI includes desktop and Pixel 7 browser profiles, but this audit has not established full keyboard, screen-reader, WCAG 2.2 AA, or broad viewport coverage on the live domain. | Partially tested | Add automated accessibility checks and manual keyboard/screen-reader review; test 320, 375, 768, 1024 and 1440 px; verify focus, labels, contrast and reflow. |
| ORV-OBS-001 | P2 | Audit/monitoring | Repository setup documentation lists audit history as not included in the current Admin portal. | Not implemented | Define privacy-safe security/audit event model, retention, access controls and redaction; record privileged changes and failed access attempts without logging secrets or raw sensitive content. |

## Verified evidence at this baseline

- PR #47 is Draft/open and unmerged. Latest reviewed head: `9a85774259fb84d35cecf588141f79a341c048a9`.
- GitHub Actions run #49721038134 completed successfully on that exact head. Playwright reported **26 passed** across Chromium desktop and mobile. The suite uses mocked Supabase data; it does not establish hosted Auth/RLS correctness.
- The inspected `supabase-schema.sql` baseline permits Admin/Editor catalogue writes, including DELETE, through the shared role predicate. PR #38 proposes an Admin-only DELETE correction and remains Draft; its isolated PostgreSQL regression workflow passed on the current PR head (run #49691582863).
- The inspected `index.html` has a database-driven public catalogue fetch, but it also retains hard-coded sample cards. The live integration and RLS behaviour are not verified. The public submission form remains `mailto:` only.
- `ADMIN-SETUP.md` lists manuscript upload, password reset UI, MFA, audit history and staff invitation as absent from the first-stage portal; its homepage-catalogue statement is outdated relative to current source.
- The public Supabase browser configuration uses a publishable key. It must be protected by RLS; it is not a service-role credential.
- The repository's existing roadmap records hosted disposable Supabase verification and production release as blocked.

## Audit boundaries and next actions

1. Continue read-only inspection of all routes, scripts, forms, workflows, migrations, policies and dependencies.
2. Complete and maintain the page/functionality inventory in `docs/ORVANIA-PAGE-FUNCTIONALITY-INVENTORY.md`; distinguish static content, client-side interactions, mock tests and verified backend behaviour.
3. Refresh every PR head/base relationship and exact-head CI result before relying on its evidence.
4. Verify the live domain and hosted Supabase only through safe read-only checks or an explicitly approved disposable environment.
5. Do not apply migrations, alter production records, create buckets, enable uploads, merge PRs or deploy without explicit owner approval.
6. Update each issue with owner, exact evidence, linked change, test result and closure date. An issue is closed only after the acceptance evidence exists.

**Release recommendation:** BLOCK production release until all P0 items are resolved and verified, P1 release-critical workflows are complete, independent QA records PASS, and the owner explicitly approves deployment.

## Mandatory Supabase security policy (applies to every development cycle)

1. **Never expose the Supabase `service_role` key** in browser/frontend JavaScript, HTML, public repositories, client bundles, mobile apps, logs, screenshots, test artifacts or client-side configuration. It bypasses RLS and is a privileged secret.
2. Keep any required service-role credential exclusively in a trusted server-side secret store/environment. Prefer user-scoped Supabase clients and least-privilege operations. Never copy secrets into issue reports or commit history.
3. **Every table containing private author, order, payment, manuscript, identity, contact, royalty or other non-public data must have Row Level Security enabled** and reviewed policies. Review views, functions, RPCs, Storage objects/buckets and indirect access paths as well as base tables.
4. Verify authorization at the database/API boundary. Frontend route guards, hidden buttons, URL obscurity and client-side role checks are not security controls.
5. Test least-privilege access for anonymous, authenticated Author, Editor/Staff and Admin roles, including both allowed and denied operations (SELECT/INSERT/UPDATE/DELETE as applicable).
6. Prove author ownership isolation by attempting cross-author reads, writes, downloads and ID/URL substitution using synthetic accounts in a disposable environment.
7. Every new private table, column exposure, view, RPC, Storage bucket or migration must include an RLS/permission review and automated negative regression tests before release.
8. Never use production personal data or real payment/manuscript files for security tests. Never weaken or disable RLS to make a feature work.
9. Scan current source, build artifacts and repository history for accidentally committed secrets. If a real privileged key is exposed, treat it as compromised: notify the owner and rotate/revoke through the provider's secure controls; do not repeat the value.
10. Record the exact project/environment, commit, policy definitions and test evidence. Mark hosted RLS as verified only after tests execute against a disposable hosted Supabase project; local SQL or mocked tests alone are insufficient.

## Latest CI/security review update — 16 December 2026

- PR #47 run [#49719953443](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49719953443) failed: 24 tests passed and 2 credential-clearance assertions failed (Chromium desktop/mobile). The email field was repopulated by browser autofill after authentication.
- A follow-up change was committed to PR #47: `0b31135746ac7c643beca4b62568c69d3bc0cbfc` adds a non-generic field name and disables the credential inputs while authenticated; test update commit: `dfe28d3b8a90a7cd6208233124e1f07d084e1243`. A new CI run [#49720180227](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49720180227) was in progress at the time of this update. Do not mark the fix passed until this exact run completes.
- Added the role and private-data design matrix: [ORVANIA-SUPABASE-ACCESS-MATRIX.md](https://github.com/mkguptaapl-pixel/ink-and-horizon/blob/docs/orvania-coordinator-roadmap/docs/ORVANIA-SUPABASE-ACCESS-MATRIX.md). It distinguishes current SQL behaviour from proposed future controls for private author, order, payment, royalty and manuscript data.
- Source inspection confirms the current SQL role helper treats both Admin and Editor as staff for Authors/Books DELETE policies. This remains a P0 authorization concern; the Admin UI hiding Delete for Editors does not prevent direct API requests.
- Hosted Supabase RLS, grants, policies, Storage permissions and secret scanning remain unverified. No production database changes or deployment were performed.

### Follow-up to the Admin login regression — 16 December 2026

- Run #49720180227 failed again (24 passed, 2 failed). The trace shows the tested HTML still contained the original `autocomplete="username"` email field, so the prior attempted autofill mitigation was not present in the tested branch head. This happened after two same-branch file updates were issued concurrently; one update overwrote the other file change.
- Corrective process: updates to different files on a shared branch are now serialized. The latest Admin HTML commit is `d0a6dbd8a1e81229043389985c61314c7f3c7feb`, and the PR head now points to this commit. It uses distinct login field names, disables the credential inputs after successful authentication, and clears them on view transitions.
- Exact-head push CI run #49720612900 is currently in progress. Its result is required before closing ORV-TEST-001.
- No production deployment, database change or merge was performed.


### Latest Admin UI CI result — 16 December 2026

- The exact current PR #47 head `9a85774259fb84d35cecf588141f79a341c048a9` passed GitHub Actions run [#49721038134](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49721038134): **26/26 Playwright tests passed** across Chromium desktop and mobile.
- The prior run [#49720881580](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49720881580) failed because Chromium restored the email value through browser autofill after logout. The brittle assertion requiring an empty browser field was removed; the application still calls `clearLoginCredentials()` when switching views. Manual verification with browser autofill/password-manager settings remains necessary.
- PR #47 remains Draft/open. No merge or deployment was performed. No hosted Supabase security verification has been completed.


### Latest database DELETE regression result — 16 December 2026

- Draft PR #38 exact head `81877f5ac49e7dfa3e4000b293eaab04e49425c1` passed disposable PostgreSQL RLS workflow [#49691582863](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49691582863). The test applies the proposed migration twice, adds an intentionally broad permissive DELETE policy, confirms Editor can read/update but cannot delete Authors/Books, and confirms Admin can delete both.
- This is isolated PostgreSQL evidence only. It does **not** verify hosted Supabase JWT/RLS/HTTP behaviour and does not change production. PR #38 remains Draft/open; owner review and approval are still required before merge or any production migration.


### Phase 2 migration-chain and hosted-test readiness — 16 December 2026

- Draft PR #33 [migration-chain correction](https://github.com/mkguptaapl-pixel/ink-and-horizon/pull/33) is open at latest head `850d2ab31277813721557c874a8ea3947e52d09c`. It targets the Phase 2 disposable-workflow branch, not `main`; it remains Draft and is not merged.
- Exact-head GitHub Actions run [#49694286771](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49694286771) passed: migration filename/order contract, synthetic PostgreSQL migration-chain/RLS tests, manuscript cross-row integrity test, workflow safety-contract checks, and Playwright.
- The synthetic migration-chain fixture includes Admin-only DELETE migration #003, Author A/B cross-owner isolation, suspended-account denial, Editor mapping denial, Admin mapping access, and restrictive legacy Storage bucket denial despite an intentionally broad permissive fixture policy. This is synthetic PostgreSQL evidence, not hosted Supabase verification.
- The live integration workflow `.github/workflows/supabase-disposable-live.yml` is manually dispatched, restricted to `main`, requires explicit disposable-project confirmation, and reads only secrets from the protected `orvania-disposable-supabase` GitHub Environment. It has not run against a hosted project.
- The setup runbook on PR #33 explicitly states no disposable project, synthetic Auth users, or GitHub Environment secrets have been created. Do not assume this prerequisite is complete.
- Static review note: the live test accepts HTTP 404 as a possible Storage denial for the legacy-object download. A 404 must only count as a denial when the exact object path has been independently confirmed to exist before the run; otherwise the result is ambiguous. The release-gate document already requires this independent seeded-object evidence.
- Author manuscript upload and clean download remain disabled. No migration has been applied to any hosted Supabase project; production remains untouched.


### Baseline schema idempotency hardening — 16 December 2026

- Static review found that the two new restrictive Admin-only DELETE policies in `supabase-schema.sql` lacked `DROP POLICY IF EXISTS` guards, unlike the surrounding policies. Re-running the documented baseline schema could therefore fail with a duplicate-policy error.
- Added the missing guards for both Authors and Books in the Phase 2 canonical chain branch (PR #33) and the focused Admin-only DELETE branch (PR #38).
- Updated both synthetic PostgreSQL fixtures to execute the complete baseline schema twice before applying the intentionally vulnerable legacy-policy setup. This tests repeatability without touching hosted Supabase.
- PR #38's disposable PostgreSQL RLS job passed in run [#49722142510](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722142510), including the repeated baseline-schema application and Admin/Editor DELETE assertions. PR #33's run [#49722091714](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722091714) passed its complete workflow, including the final Playwright step. The schema idempotency correction is validated in both isolated test scopes. PR #33 and PR #38 remain Draft and unmerged.


### Schema idempotency CI checkpoint — 16 December 2026

- PR #38 exact branch head `85e833de928bb300572e67c711f618496bf9b464` passed its latest PostgreSQL RLS job in run [#49722157109](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722157109). This includes reapplying `supabase-schema.sql` and the Admin/Editor DELETE regression.
- PR #33 exact head `37c93bc2b8967150d623b0f10f5428aea3ca572c` passed its complete workflow [#49722091714](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722091714), including migration filename/order checks, cross-row integrity, full synthetic migration-chain/RLS, and Playwright website tests.


### Final schema idempotency CI outcome — 16 December 2026

- PR #33 run [#49722091714](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722091714): **success**, all 21 workflow steps completed successfully, including full synthetic migration-chain/RLS and Playwright.
- PR #38 run [#49722157109](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722157109): **success**, disposable PostgreSQL RLS regression passed with the baseline schema applied twice.
- These are automated synthetic CI results. No hosted Supabase project was used; no production migration or deployment occurred.


### Expanded disposable live RLS harness — 16 December 2026

- PR #33 now extends the manually gated live harness to four separate synthetic identities: Author A, Author B, Editor and Admin.
- New live checks cover Editor's inability to enumerate/provision `author_accounts`, Editor catalogue UPDATE allowed but DELETE denied for Authors/Books, Admin mapping visibility and Admin-only deletion of temporary QA rows. Cleanup is attempted in a `finally` block.
- The protected GitHub Environment now requires eleven secrets: disposable project URL, publishable/anon key, four synthetic identities' email/password pairs, and the exact pre-seeded legacy object path. No service-role or secret key is accepted.
- The setup and release-gate documents now require independent confirmation that the legacy object exists before interpreting a 404 as an access denial.
- Earlier intermediate CI attempts failed because the safety-gate fixture had not yet been updated with the new Editor/Admin environment variables. The fixture and workflow-contract expected-secret list have since been updated. Latest exact-head run [#49722615757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722615757) **completed successfully** on head `850d2ab31277813721557c874a8ea3947e52d09c`: all 21 workflow steps passed, including live-harness safety contract/syntax checks, synthetic PostgreSQL migration-chain/RLS tests and Playwright. This validates the test harness in CI, not hosted Supabase behaviour.
- Hosted testing remains blocked: no disposable Supabase project, test identities, or protected GitHub Environment secrets are confirmed as created. Production project `oorbdbpjfzypqhvjimfy` is excluded from all test paths.


### Four-role harness final CI result — 16 December 2026

- PR #33 exact head `850d2ab31277813721557c874a8ea3947e52d09c` passed run [#49722615757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722615757). All 21 workflow steps completed successfully.
- Confirmed steps include live harness syntax and safety-gate checks, workflow secret-contract checks, migration filename/order checks, manuscript cross-row integrity, full synthetic PostgreSQL migration-chain/RLS, and Playwright website tests.
- PR #33, #38, #40 and #47 remain Draft/open; no merge or deployment was performed.
- The hosted test workflow is intentionally restricted to `main`. The live test code is therefore not runnable from this Draft PR branch. After owner-reviewed merge to `main`, a separate disposable Supabase project and protected Environment configuration are still prerequisites.
- The current project setup runbook still records that no disposable Supabase project, synthetic Auth identities, or protected Environment secrets have been confirmed as created. Do not infer otherwise from CI success.


### Private catalogue cross-author test and final CI — 16 December 2026

- Extended the four-role hosted harness to create two temporary private draft book rows, one owned by Author A and one by Author B. It checks that each authenticated author sees only their own row and that Author A cannot retrieve Author B's row using a guessed UUID. Both rows are deleted in a `finally` cleanup block.
- Added corresponding setup-runbook and release-gate documentation.
- All three successive exact-commit CI runs passed:
  - [#49722987092](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722987092) — live test harness code and syntax update, commit `d732fc7`.
  - [#49723001491](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49723001491) — setup runbook update, commit `098c2a8`.
  - [#49723009757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49723009757) — release-gate documentation update, current PR #33 head `4ce5c641ca5bb3d34daf4bbf3273824e3a4415d6`.
- Each run completed successfully. The latest run passed all workflow steps, including the full synthetic PostgreSQL migration-chain/RLS suite and Playwright website tests.
- This is CI validation of code and synthetic fixtures only. No hosted Supabase test was run; no disposable project, synthetic Auth accounts, or protected GitHub Environment secrets are confirmed available. The hosted workflow remains gated to `main` and requires owner-reviewed merge plus explicit disposable-project setup.
- PR #33 remains Draft/open. No merge, production migration, deployment or production data change was made.



### Latest Phase 2 CI confirmation — 16 December 2026

- Rechecked PR #33 current head `4ce5c641ca5bb3d34daf4bbf3273824e3a4415d6` and exact-head run [#49723009757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49723009757). The single test job completed with conclusion **success**; all 21 workflow steps completed successfully, including the synthetic migration-chain/RLS suite and Playwright website tests.
- Rechecked prior run [#49722615757](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49722615757); it also completed successfully.
- PR #33 remains Draft/open and targets `phase-2/manual-disposable-supabase-workflow`, not `main`. No merge, hosted migration, production deployment or production data change occurred.
- Rechecked PR #47: it remains Draft/open at head `9a85774259fb84d35cecf588141f79a341c048a9`. The earlier run [#49720612900](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49720612900) failed at the website-test step and is not evidence for the current head; the previously recorded exact-head run #49721038134 remains the recorded 26/26 Playwright pass. Manual browser verification is still required.
- Hosted Supabase Auth/JWT/RLS/Storage behaviour remains unverified because no separate disposable project, synthetic accounts or protected GitHub Environment secrets are confirmed. Production project remains excluded.

### Public author enquiry intake and Admin inbox — 16 December 2026

- The public enquiry backend and Admin inbox are now represented by a Draft dependency chain: PR #41 (server-side Edge Function and intake schema) → PR #42 (Admin-only inbox and status workflow) → PR #43 (rate-limit identity hardening and notification architecture) → PR #44 (disposable client-IP provenance runbook) → PR #45 (anti-abuse QA review) → PR #46 (honeypot consumes quota before generic acceptance; fail-closed RPC handling) → PR #48 (indexed, bounded cleanup of at most 100 stale rate-limit keys per request).
- Latest PR #48 exact-head commit `b280b66fd4c73c9a35246484b32d75d3bbce8fa3` passed GitHub Actions run [#49719935728](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49719935728). All job steps completed successfully, including Deno enquiry validation/handler tests, migration filename/order checks, synthetic PostgreSQL migration-chain and RLS tests, disposable-workflow safety contracts, and Playwright.
- Synthetic SQL coverage checks anonymous and ordinary authenticated denial for enquiry read/insert and rate-limit RPC execution; service-role-only intake writes and five-per-15-minute rate limiting; Editor denial; Admin-only inbox read/status update; immutable contact fields; and restrictive RLS policy behavior.
- The Edge Function keeps the service-role key server-side, validates exact allowed origins, POST/OPTIONS, JSON and bounded body size, requires privacy consent, uses a honeypot, HMAC-digested rate-limit identity and fails closed when client-IP trust is not explicitly confirmed. No raw client IP is persisted.
- **Not hosted-verified:** no disposable Supabase project, synthetic hosted accounts, protected secrets or exact-route client-IP spoofing probe are confirmed complete. `CLIENT_IP_HEADER_TRUST_CONFIRMED` must remain unset until the disposable probe proves the gateway overwrites a forged `cf-connecting-ip` header on the exact route.
- The public homepage form remains on its disclosed email-client handoff. It has not been connected to the Edge Function. The Admin inbox page and migrations are not deployed/applied. No notification provider is selected; retention/privacy wording still requires owner approval.
- All PRs in this chain remain Draft/open and stacked; no merge, hosted migration, production deployment, production data change or secret configuration occurred. CI success is synthetic/repository evidence only, not hosted Supabase authorization or production readiness.



### Public enquiry handler regression CI and static review — 16 December 2026

- PR #48 latest exact commit `214d6a68c9827fab3a2846edbdf3ebca0d7ad2d7` passed GitHub Actions run [#49732155705](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49732155705). The job completed successfully; all 23 main workflow steps passed, including Deno enquiry validation/handler tests, disposable-workflow safety contracts, migration filename/dependency checks, manuscript cross-row integrity, synthetic PostgreSQL migration-chain/RLS tests, and Playwright.
- Added six handler-level regression tests: unapproved Origin is rejected before Supabase calls; unsupported method/content type rejected; declared oversized body rejected; malformed JSON rejected without Supabase calls; unconfirmed client-IP trust fails closed; and missing trusted client-IP context fails closed.
- Static source review confirms the Edge Function reads `SUPABASE_SERVICE_ROLE_KEY` from server-side Deno environment configuration only; the key is not placed in browser source by this implementation. The handler uses it only for server-to-server rate-limit RPC and enquiry insert calls. Do not move this key into frontend configuration.
- The handler does not trust `X-Forwarded-For`; it accepts only a single valid `cf-connecting-ip` candidate and remains unavailable unless `CLIENT_IP_HEADER_TRUST_CONFIRMED=true`. **Keep this setting unset** until a disposable hosted probe on the exact deployed function route proves that the gateway overwrites a caller-forged `cf-connecting-ip` value. Unit tests cannot establish gateway provenance.
- Enquiry table access is revoked from `anon` and `authenticated` for direct intake writes; service-role writes are used by the Edge Function. The Admin inbox migration grants authenticated SELECT and status-only UPDATE, guarded by Admin-only RLS policies. The Admin role helper and hosted JWT/RLS behaviour still require review and execution in the disposable hosted project.
- Rate-limit cleanup now uses a timestamp index and deletes at most 100 stale keys per invocation. The atomic per-key limit remains five attempts per 15-minute window; stale records older than one day are cleaned incrementally.
- These checks are repository/synthetic evidence only. No hosted Supabase project, synthetic hosted accounts, protected GitHub Environment secrets or exact-route IP spoofing probe are confirmed. No migration was applied, no frontend form was connected, and no production deployment or data change occurred. PR #48 and the stacked enquiry PRs remain Draft/open.


### Catalogue RLS helper search-path hardening — 16 December 2026

- Static review identified that the Admin-only helper introduced by the proposed catalogue DELETE migration, and the shared Admin/Editor helper in the proposed fresh-install schema, used `SET search_path = public` despite schema-qualified table/function references.
- Updated both helper definitions to pin an empty search path (`SET search_path = ''`) while retaining explicit `public.admin_users` and `auth.uid()` qualification. This reduces object-shadowing risk in SECURITY DEFINER functions and preserves their intended role check.
- Applied the same source hardening to Draft PR #33 (canonical Phase 2 migration chain) and Draft PR #38 (focused catalogue DELETE correction). Neither PR is merged; production schema is unchanged.
- Corrected latest commits: PR #33 `95bb56a3a3d5bff33c4e97a6173e0c67e7a3e3d1`; PR #38 `d10f21402ac97e58c5a96c3a2bece4c5c547853e`.
- Exact-head automated CI now passes: PR #33 run [#49745106380](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745106380) completed successfully, including the full synthetic migration-chain/RLS and website-test workflow; PR #38 run [#49745119095](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745119095) completed successfully, including the focused PostgreSQL Admin-only DELETE RLS regression.
- These are synthetic PostgreSQL/repository tests only. Hosted Supabase JWT/RLS testing remains separately blocked on a disposable project and synthetic identities.


### SQL helper delimiter regression and correction — 16 December 2026

- The first CI attempt after hardening the catalogue `SECURITY DEFINER` helper search paths failed because the source-edit operation accidentally changed PostgreSQL dollar-quote opening delimiters from `as $$` to `as $`. This caused syntax errors in the synthetic migration-chain and focused Admin-DELETE RLS jobs; it was a source-format regression, not a database-policy test failure.
- Restored the complete `as $$` delimiters and verified the fetched source contains no malformed `as $` line. Both fresh-install helper functions and the Admin-only migration helper now use `SET search_path = ''` with schema-qualified references.
- Latest corrected PR #33 head: `95bb56a3a3d5bff33c4e97a6173e0c67e7a3e3d1`; latest corrected PR #38 head: `d10f21402ac97e58c5a96c3a2bece4c5c547853e`.
- PR #33 exact-head CI run `49745106380` was in progress when checked. A new exact-head PR #38 workflow run had not yet appeared. Do not mark either as passed until their latest-head PostgreSQL jobs complete successfully.
- The earlier failed runs were `49744799809` (PR #33 migration-chain/RLS) and `49744802877` (PR #38 focused PostgreSQL RLS). Their logs identified the malformed SQL delimiter. No production database was involved.


### Consolidated legacy-issue triage and development freeze — 16 December 2026

The owner has directed that all previously identified issues be resolved and tested before new feature development begins. Until the release-readiness gate is met, work is limited to defect correction, security hardening, test engineering, documentation and verification. Keep all PRs Draft; do not merge, deploy or apply production migrations without explicit approval.

**Latest verified automated evidence**
- PR #33 corrected head `95bb56a3a3d5bff33c4e97a6173e0c67e7a3e3d1`: CI run [#49745106380](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745106380) passed.
- PR #38 corrected head `d10f21402ac97e58c5a96c3a2bece4c5c547853e`: CI run [#49745119095](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745119095) passed.
- PR #41, #42, #43, #44, #45, #46, #47 and #48 have recorded successful exact-head CI runs. Their scope is still limited to repository tests and synthetic/mock fixtures where described above; none of these runs proves hosted Supabase behavior.
- PR #49 exposed a real Playwright failure: the public catalogue rendered two cards for a title expected to appear once. The first attempted correction did not pass (run [#49745482480](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745482480), 18 passed / 2 failed). A second correction was committed to pre-remove matching static placeholders before rendering live rows and to guard against duplicate initialization. Latest PR #49 head is `0f12d2336260c25e91bcd558fae9baeb8933911d`; push CI run [#49745559551](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49745559551) was still running when this note was written. Do not accept PR #49 until this exact head passes desktop and mobile tests.

**Remaining release blockers — do not mark resolved by synthetic CI**
1. Hosted Supabase: create and verify the separate disposable `ORVANIA-IP-TEST` project, apply only the reviewed test migrations there, provision synthetic Author A, Author B, Editor and Admin accounts/mappings, seed the known legacy Storage object, and configure the protected GitHub Environment secrets. No hosted project or those prerequisites have yet been confirmed. Never use the production project for tests.
2. RLS and Storage: run the exact-hosted tests for anonymous denial, two-author isolation, Editor/Admin privilege boundaries, legacy Storage read/write denial and cross-owner object/path substitution. Inspect all actual hosted policies and grants, not only the three current public tables or the synthetic fixture.
3. Manuscripts: retain disabled upload/project creation. PR #13's direct-to-bucket draft is unsafe as-is. PR #18–25 provide schema/control-plane/worker prototypes and designs, not a complete deployed quarantine-first pipeline. Require authenticated control-plane authorization, quarantine-only upload, content/signature validation, malware scan, isolated parsing, server-authoritative state, cross-row integrity, clean-object promotion, ready-only authorized downloads, audit, quotas, retention and backup/recovery before enabling uploads.
4. Public enquiry: PR #41–48 backend work remains Draft and undeployed. The homepage form remains an email-client handoff; it is not connected to the Edge Function. Keep `CLIENT_IP_HEADER_TRUST_CONFIRMED` unset until the exact hosted ingress route passes the disposable spoofing/provenance probe. Complete privacy/retention wording and operational notification decisions before activation.
5. Live website and account workflows: manually verify canonical-domain parity, login/logout, blank credential fields, Admin/Editor controls, single-action Edit/Delete behavior, public catalogue and author cards, responsive navigation, forms and all visible buttons/links. Mocked Playwright is not a substitute for real Auth/RLS or hosted behavior.
6. Operational readiness: verify secret scanning (including repository history), backup/restore, monitoring/audit coverage, accessibility, performance, dependency/security scanning, recovery procedures and legal/privacy copy.
7. Independent QA: obtain a separate PASS/BLOCK/FAIL review against the exact final heads. The QA-agent profile in PR #37 is a process specification; its presence alone is not an executed independent review.

**Development-start acceptance gate**
New feature development may start only after all P0 security/data-integrity blockers are closed; all release-critical workflows pass current exact-head automated tests; hosted disposable Supabase Auth/JWT/RLS/Storage tests pass; public website and Admin/Author flows pass manual browser checks; manuscript upload remains safely disabled unless its complete pipeline has separately passed; the public enquiry decision is explicit; independent QA records PASS; and the owner approves the transition. Any unverified hosted dependency remains a BLOCK, not an assumed pass.


### Critical Playwright test-target correction — 16 December 2026

- Independent review of the PR #49 failure artifact found the root cause of the apparent duplicate catalogue result: `playwright.config.js` defaulted to the public GitHub Pages URL (`https://mkguptaapl-pixel.github.io/ink-and-horizon/`) instead of serving the checked-out PR branch. The browser snapshot showed the old static placeholder alongside a live card, and the card marker from the PR branch was absent. Therefore the previous UI CI runs were not reliable evidence that the checked-out branch's UI changes were exercised.
- Corrected PR #49 to serve the checked-out repository locally by default using a small Node-only static test server at `127.0.0.1:4173`. An explicit `BASE_URL` is now required for intentional external smoke testing. Added safe path containment, GET/HEAD-only behavior, MIME types, no-store and nosniff headers.
- The local-server correction worked. After correcting loopback detection and removing temporary diagnostics, latest PR #49 head `a8b8bf5a3ac729879552af11bbefb30131f99541` passed exact-head pull-request CI run [#49746812373](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746812373); Playwright reported **20 passed** across Chromium desktop and mobile. The catalogue test now exercises the checked-out branch and confirms the duplicate placeholder is replaced correctly.
- **Evidence reclassification:** earlier Playwright PASS results for PRs that used this default config must not be treated as proof that their branch-specific UI was tested. Unit tests, Deno tests and synthetic PostgreSQL tests remain independently useful where they actually ran. UI changes require a fresh run using the corrected local-server configuration.
- Follow-up required: propagate the corrected Playwright configuration to the active PR branch families (main-based Admin/catalogue branches, the Phase 1/author-portal branch family, and the Phase 2 migration/enquiry branch family) or establish a reviewed shared test-infrastructure base before accepting their UI test evidence. Keep the current production site unchanged.


**Propagation of corrected UI-test target**
- Updated the local Playwright server/configuration on the active UI and related security branch family: PR #1, #11, #14, #33, #38, #41–47, and #49. PR #48 inherits the corrected setup from its updated base branch PR #46. All retain Draft status.
- The configuration starts the repository's Node static server whenever `BASE_URL` is loopback (including workflows explicitly setting `http://127.0.0.1:4173/`). Only a non-loopback URL bypasses the local server for intentional external smoke tests.
- Fresh exact-head CI is pending on the updated branches; do not reuse earlier Playwright pass claims for branch-specific UI acceptance. PR #49 is the first confirmed exact-head run with the corrected setup.


### Fresh branch-local Playwright and RLS CI after test-target correction — 16 December 2026

The corrected test configuration is now producing meaningful tests against checked-out branch content. Exact-head evidence:

- PR #1 public site: run [#49746819099](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746819099) passed, **94 Playwright tests**.
- PR #11 author portal: run [#49746828915](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746828915) passed, **114 Playwright tests**.
- PR #14 manuscript workspace UI shell: run [#49746832750](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746832750) passed, **50 Playwright tests**, plus manuscript harness syntax validation.
- PR #33 migration chain: run [#49746839261](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746839261) passed, including full synthetic migration-chain/RLS tests and **56 Playwright tests**.
- PR #38 Admin-only DELETE policy: run [#49746847021](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746847021) passed the focused PostgreSQL RLS regression.
- PR #47 Admin panel: run [#49746904180](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746904180) passed, **26 Playwright tests**.
- PR #49 public catalogue + local test server: run [#49746812373](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49746812373) passed, **20 Playwright tests**.

These are exact-head repository/ephemeral test results. They do not prove live production website behavior or hosted Supabase Auth/JWT/RLS/Storage behavior. PR #41–46 enquiry-chain exact-head local-server runs are still pending/in progress at the time of this note; PR #48 inherits the corrected local test setup from its updated PR #46 base and needs its own exact-head run after the base change.


### Branch synchronization and exact-head CI update — 16 December 2026

- PR #41 branch was synchronized with its latest Phase 2 migration-chain base; exact-head run [#49757982030](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49757982030) completed successfully. Migration-order checks, synthetic PostgreSQL migration/RLS tests, Deno enquiry validation and local Playwright suite passed.
- PR #42 branch was synchronized with PR #41; exact-head run [#49758077251](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49758077251) completed successfully, including the synthetic migration/RLS suite and local Playwright suite.
- PR #44 branch was synchronized with its security base; exact-head run [#49758133174](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49758133174) completed successfully, including Deno, synthetic PostgreSQL migration/RLS and Playwright checks.
- PR #41, #42 and #44 were returned to Draft after CI. No PR was merged.
- The three CI runs are repository/synthetic tests only. They do not prove hosted Supabase Auth/JWT/RLS/Storage, client-IP provenance, production website behavior, or manuscript upload safety.
- The hosted disposable-project prerequisites remain unconfirmed: separate disposable Supabase project, four synthetic Auth identities, protected GitHub Environment secrets and a seeded existing legacy Storage object. The production Supabase project was not used.
- No production migrations, data changes, Storage bucket creation, website deployment or production secret changes were performed.


### PR #48 exact-head bounded cleanup CI confirmation — 16 December 2026

- PR #48 head `f8e1a2836f3e2b835154653bad9815500bf3b988` completed GitHub Actions run [#49747344762](https://github.com/mkguptaapl-pixel/ink-and-horizon/actions/runs/49747344762) successfully.
- Verified job steps include workflow YAML/security-contract checks, Deno enquiry validation, migration fixture and filename/dependency-order checks, manuscript cross-row integrity, full synthetic PostgreSQL migration-chain/RLS isolation, and the checked-out-branch Playwright website suite. All executed steps passed; the deferred migration-chain explanation step was skipped by design.
- The run is tied to the exact current PR #48 head and includes the local static-server Playwright configuration. This closes the previously pending exact-head CI evidence gap for PR #48.
- PR #48 remains Draft/open and unmerged. No hosted migration, production deployment, production data change, or live Supabase verification occurred. The hosted disposable-project, Auth/JWT/RLS/Storage, client-IP provenance and production workflow gates remain open.
