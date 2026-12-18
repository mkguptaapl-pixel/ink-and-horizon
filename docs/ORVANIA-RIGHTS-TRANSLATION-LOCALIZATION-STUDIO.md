# ORVANIA Rights, Licensing & Translation Studio

## Current prototype

The `rights-translation-localization-studio.html` page is a browser-only planning workspace linked from the author dashboard.

Capabilities:
- Work and rights brief: title, author/claimed rights holder, source language, work type and user-described rights control.
- Rights matrix: territory, language, format/medium, exclusivity, status, term end and evidence/review note.
- Translation project planning: target language, translator/vendor placeholder, source word count, quoted rate/currency, delivery date, cultural/style brief, workflow stage and indicative word-rate estimate.
- Translation glossary/termbase: source phrase, proposed/approved equivalent and context/restrictions.
- Human rights and translation quality checklist.
- Local JSON dossier export.

All project data remains temporary page state. No contracts, manuscripts, identity documents, translator files, payment data or private contact details are uploaded or stored. The system performs no legal search, contract validation, copyright analysis or translation.

## Rights data is not legal clearance

A user-entered status such as "Cleared — evidence checked" means only that a user chose that label. It is not evidence that the tool reviewed the underlying agreement. The application must not infer copyright ownership from author identity, publication history, ISBN, territory or a completed checklist.

For each right, a real production system should capture:
- Right type: print, ebook, audiobook, podcast/serial, translation, adaptation, dramatic, film/TV, merchandising, excerpts and promotional use.
- Work/edition and source version to which the grant applies.
- Rights holder and verified authority to grant.
- Language(s), country/territory, medium/format, term, start/end date and exclusivity.
- Sublicensing, assignment, adaptation, derivative works and distribution channel scope.
- Advance/royalty/fee, currency, statements, audit rights, payment triggers and tax handling.
- Publication deadline, minimum exploitation, reversion, termination and notice requirements.
- Third-party licences and carve-outs.
- Executed contract reference, immutable checksum, authorised reviewer, date and audit event.

Agreements must be reviewed by qualified rights/legal personnel. The platform should present exact contract references and issues but never automatically determine legal ownership or interpret ambiguity as a granted right.

## Translation workflow

Suggested stages:
`briefing → source_locked → translator_selection → due_diligence → contract_review → translation → bilingual_editing → author_review → proofread → metadata_review → approved_for_release`

A new source manuscript revision should create a new translation job/version. Do not silently overwrite translator work or treat old translation memory as approved for a new source revision.

The production translation brief should specify:
- Source and target language, locale, writing system and reading direction.
- Audience, market, tone, register, genre and reading level.
- Author voice, point of view, character voice and dialogue conventions.
- Names, place names, cultural terms, idioms, dates, measures and currency rules.
- What may be adapted and what must remain unchanged.
- Glossary/termbase, style guide, sample chapters and reference materials.
- Translator qualification, confidentiality, copyright ownership/licence, credit, permitted subcontractors and revision rounds.
- Bilingual editor/proofreader, author review, typesetting proof and final acceptance.

Human translators and editors are responsible for contextual quality. A glossary is a terminology aid, not a substitute for full translation. No machine translation or AI provider is connected by the prototype.

## Suggested data entities

- `work_rights_profile`: work, rights owner, source version and chain-of-title status.
- `rights_grant`: right type, territory, language, medium, exclusivity, term, reversion and permitted scope.
- `rights_party`: rights holder, agent, publisher, co-owner and verified authority evidence.
- `rights_agreement`: executed agreement, version/checksum, effective dates, governing provisions and reviewer.
- `third_party_permission`: content/asset, owner, allowed use, territory, term and evidence.
- `translation_project`: source version, target language/locale, brief, translator, stage and delivery milestones.
- `translator_profile`: qualifications, language pairs, references, conflict declarations and onboarding state.
- `translator_agreement`: confidentiality, deliverables, copyright transfer/licence, credit, fee and permitted use.
- `translation_revision`: immutable source and target versions, checksums, editor and review status.
- `translation_term`: source term, target equivalent, language pair, context, approval and version.
- `translation_issue`: source anchor, proposed correction, reason, severity, disposition and reviewer.
- `rights_audit_event`: who recorded/reviewed/approved a right, what changed, source evidence and timestamp.

## Security, privacy and governance

- Enforce tenant/author isolation and role-based permissions for authors, rights managers, translators, editors, administrators and finance staff.
- Translators should access only the assigned source revision and permitted supporting materials; no cross-author browsing.
- Store contracts and manuscripts in private object storage; signed, time-limited access, malware scanning, file-type validation, encryption and retention rules apply.
- Record a contract reference/checksum and access events; do not expose unrestricted contract URLs in reports.
- Minimise personal data for translators and counterparties. Keep sensitive identity/banking details in a separate, restricted finance/vendor onboarding service.
- Require dual approval for high-risk rights grants, territory expansions, exclusive grants, sublicensing and termination.
- Keep legal approval, editorial translation approval, commercial quote approval and edition release as distinct events.
- No automatic contract generation, signature, sublicensing, payment, royalty accounting or rights clearance from AI output.

## Indicative translation quote model

The prototype's cost estimate is:
`source word count × user-entered quoted rate per source word`

It omits editing, bilingual review, proofreading, typesetting, project management, minimum fees, taxes, rights fees, rush fees, exchange-rate effects and other charges unless the user includes them in the quote. It is not a vendor offer or approved budget. Totals must remain grouped by currency; do not sum currencies without a documented conversion source/date.

## Release gates

1. Chain-of-title and co-author/agent/publisher authority review.
2. Executed rights agreements checked for language, medium, format, territory, term, exclusivity, sublicensing and reversion.
3. Third-party content/asset rights checked for each planned use.
4. Translator selection and due diligence; signed confidentiality and IP agreement.
5. Author-approved translation brief, style guide and versioned termbase.
6. Independent bilingual edit, author review, proofreading and typeset proof.
7. Translation title, credits, edition metadata, cover, marketing copy and territory price reviewed.
8. Qualified legal/rights review and final authorised publishing release.
9. Immutable evidence pack and audit trail retained.

## Current release boundary

The prototype does not provide legal advice, determine copyright ownership, clear a territory, create/sign contracts, commission a translator, translate a manuscript, pay invoices or publish an edition. No production database, DNS, provider account, credential, payment or live deployment has been changed.
