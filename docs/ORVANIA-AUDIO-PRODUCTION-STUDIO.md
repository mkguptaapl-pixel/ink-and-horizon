# ORVANIA Audio Production Studio

## Current prototype

The `audio-production-studio.html` page is a browser-only audiobook/audio-series planning workspace. It is linked from the author dashboard.

Current local capabilities:
- Project brief: title, format, language, target runtime, narration pace, producer and creative direction.
- Voice cast planning: narrator and character roles with written voice-direction descriptions.
- Pronunciation glossary for names, places and language variants.
- Chapter/episode session plan with word counts and estimated narration runtime.
- Performance, pause, pronunciation, licensed music/SFX and pickup cue sheet.
- Ten-item quality and rights checklist.
- Local JSON export of production metadata, voice roles, glossary, chapter sessions, cues and checklist state.

No audio is recorded, generated, played, cloned, uploaded or distributed. There is no TTS provider, voice cloning, narrator marketplace, audio file upload, storage, Supabase integration, payment or external API. All data is temporary browser-page state. The JSON brief excludes manuscript script and audio.

## Production workflow to implement later

1. **Rights and project intake** — confirm the author controls audio rights for the selected language, territory, term, exclusivity, adaptation, excerpts, promotional use and any underlying third-party material.
2. **Script preparation** — lock an immutable manuscript revision; prepare audio script with chapter boundaries, speaker labels, pronunciation and performance cues.
3. **Casting and consent** — record narrator/performer identity, written contract, permitted usage, territory, term, compensation, credit, reuse, derivative/synthetic use and explicit voice-data consent. Voice cloning or synthetic replication must be off by default and never occur without specific informed consent and documented rights.
4. **Recording** — schedule sessions, capture room tone and technical metadata, keep raw takes versioned and access-controlled, maintain backups and chain of custody.
5. **Editing and pickups** — track edit revisions, pickup requests, noise cleanup, pacing, breaths, continuity, chapter transitions and editor approval.
6. **Mastering and QC** — validate loudness, peak ceiling, sample rate, bit depth, channel layout, silence, clipping, encoding, chapter split and file naming against each distributor's current technical specification.
7. **Metadata and packaging** — author/narrator credits, language, series/episode numbering, descriptions, cover artwork, accessibility and territory-specific metadata.
8. **Final proof** — complete listen-through by editor and author, issue a versioned approval record and freeze the final master checksum.
9. **Distribution** — submit only after rights, technical validation, metadata, contract and release approvals; track provider acceptance, storefront availability, takedowns and revenue reports.

## Suggested entities

- `audio_project`: book/edition, format, language, owner, rights scope, target runtime and state.
- `audio_rights_record`: underlying rights, territory, term, exclusivity, media scope and evidence.
- `audio_script_revision`: immutable source revision, checksum, chapter mapping and script-prep approval.
- `audio_cast_role`: narrator/character role, voice direction and approved performer.
- `performer_agreement`: signed terms, usage permissions, compensation, credit and consent version.
- `voice_consent_record`: recording, synthetic generation and model-training purposes separately consented; no bundled consent.
- `pronunciation_entry`: term, phonetic guidance, language and approval status.
- `recording_session`: studio, performer, date, engineer, equipment chain and raw take manifest.
- `audio_asset`: immutable raw/edit/master file, checksum, codec, technical metadata, rights and storage version.
- `audio_edit_revision`: editor, change log, source/master relationship and pickup references.
- `audio_qc_report`: deterministic technical checks, thresholds, result, tool version and human review.
- `audio_release`: approved package, distributor, territory, release date, takedown and external IDs.
- `audio_usage_ledger`: usage, provider/model, costs, revenue and reconciliation metadata.

## Security and operational controls

- Tenant-level RLS and server-side role checks for scripts, performer data, raw takes, contracts and masters.
- Separate access roles for author, producer, narrator, recording engineer, editor, rights manager, finance and release approver.
- Signed, time-limited access to private media; no public object buckets for raw takes or unreleased masters.
- Malware and media validation on every upload; strict file-size, duration, codec, sample-rate, archive and metadata limits.
- Isolated media processing with no ambient credentials, bounded CPU/memory/time, patched codecs and generated derivative files.
- Immutable checksums and version links for source, takes, edits, masters and release package.
- Consent records and rights contracts must be independently revocable/expirable where applicable; distribution and synthetic-use permissions are separate scopes.
- No voiceprint/voice-cloning model training or synthetic voice generation without explicit, informed, purpose-specific consent and rights review.
- Avoid logging audio content, full scripts, personal performer details or secrets. Define retention and deletion for raw takes and derived files.
- Keep rights approval, final QC, author/editor proof and distribution release as distinct audited actions.

## Activation gates

- Legal review of audio adaptation rights and performer agreements.
- Approved consent and synthetic-voice policy.
- Secure private media storage, RLS and role-based access tests.
- Malware/media validation and isolated transcoding pipeline.
- Distributor-specific technical profiles and repeatable QC tests.
- Versioned edit, pickup, master and release manifests.
- Finance, revenue reporting and royalty reconciliation.
- Human editorial/author listen-through and explicit release approval.

## Current release boundary

The prototype is not an audio production or distribution service. Checklist completion is a local planning signal only; it is not evidence of rights clearance, technical acceptance, performer consent or authority to publish. No production systems, database schema, DNS or deployment have been changed.
