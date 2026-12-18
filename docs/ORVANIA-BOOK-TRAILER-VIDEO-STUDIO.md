# ORVANIA Book Trailer & Video Production Studio

## Current prototype

The `book-trailer-video-studio.html` page is a browser-only storyboard and production-brief workspace linked from the author dashboard.

Current capabilities:
- Book/project title, author, genre/mood and core reader hook.
- Target runtime, aspect ratio, frame rate, resolution and output/channel notes.
- Scene builder with title, duration, visual/camera direction, narration/dialogue, on-screen text, transition and sound cue.
- Scene ordering controls, removal and timeline metrics.
- Approximate narration word count and voiceover timing.
- Rights and release checklist for book excerpts, visuals, music/SFX, performer consent, synthetic media, claims, captions and final approval.
- Local JSON production-brief export.

The sample storyboard contains original demonstration scene descriptions. It does not use book manuscript text or external media. All data is temporary browser state. No images, videos, audio, music, narration or subtitles are generated, recorded, uploaded, stored or published.

## Production deliverable scope

A real trailer package may include:
- Creative brief, approved synopsis, target readers, channel objective and call-to-action.
- Script/narration with locked text and source book version references.
- Shot list, storyboard frames, camera movement, scene duration, transitions and caption-safe zones.
- Licensed/original artwork and footage, including creator/source, usage territory, term, medium and evidence.
- Voiceover session, performer contract, pronunciation guide and explicit recording/use consent.
- Music/SFX cue sheet with licence proof, attribution and permitted platforms.
- Master, vertical, square and landscape cutdowns; caption/subtitle files; thumbnail/poster; accessible transcript; social descriptions.
- Versioned review proofs, author approval, rights approval, technical QC and release record.

## Proposed workflow

`draft_brief → script_development → storyboard_review → rights_check → asset_acquisition → voice_recording → edit_in_progress → captions_and_accessibility → technical_qc → author_review → rights_approval → release_approved`

Revision requests must create a new immutable storyboard/script/master version. A final master must be linked to its source script, asset licences, renderer/editor version, checksum and approval record.

## Suggested data entities

- `video_project`: work/edition, owner, objective, channel, audience, budget ceiling and lifecycle.
- `video_brief`: core hook, creative direction, runtime, aspect ratio, frame rate, resolution and deliverables.
- `video_script_revision`: immutable script, source-version link, narration, captions and checksum.
- `video_scene`: sequence, duration, visual direction, camera, transition, voiceover, text overlay and audio cue.
- `video_asset`: image/footage/audio source, creator, checksum, licence, usage territory, term and approved uses.
- `performer_agreement`: narrator/actor identity, recording permission, usage scope, credit, territory and compensation.
- `synthetic_media_consent`: separate explicit consent for voice/image synthesis, models, purposes, term and revocation.
- `video_render_job`: renderer version, input manifest, queue status, idempotency key, resource limits and usage.
- `video_master`: output file, checksum, codec, dimensions, frame rate, loudness and technical metadata.
- `video_qc_report`: audio/video checks, captions, safe areas, brand, output version and reviewer.
- `video_approval`: author/editor/rights approver, decision, comments, source version and timestamp.
- `video_distribution_release`: destination channel, territory, scheduled/publication status, external ID and takedown history.

## Rights, consent and privacy

- Require documented rights for all book excerpts, quotations, photography, illustration, stock footage, fonts, music, sound effects, logos and locations.
- Performer recording rights are distinct from rights to synthetic voice replication. Voice cloning or synthetic replication must remain off by default and require specific informed, purpose-based consent and rights review.
- Do not infer a person's consent from possession of a recording or a public video.
- Use only approved source content; manuscript text and user-supplied assets are untrusted.
- Keep unreleased scripts, assets and masters in private object storage with RLS and short-lived access.
- Malware-scan and validate uploaded media. Isolate codec/transcoding work in a sandbox with file/duration/pixel/resource limits.
- Avoid logging raw scripts, unpublished manuscript content, private asset URLs or performer personal information.
- Maintain takedown, expiry, revocation and replacement processes when licences or consents end.

## Technical QA requirements

A production pipeline should validate:
- Canvas dimensions, aspect ratio, frame rate, duration, codec/container and platform-specific constraints.
- Audio loudness, true peak, clipping, sample rate, channels and silence boundaries.
- Caption/subtitle timing, spelling, reading speed, safe areas and accessibility.
- Image/video resolution, colour space, frame interpolation, aspect crops and black frames.
- Fonts, trademarks, brand marks, rights attribution and legal disclosures.
- Correct title/author/ISBN/metadata and approved call-to-action.
- Final author/rights review against exact output checksum.

## Release gates

1. Rights-cleared book copy, synopsis, excerpts and marketing claims.
2. Approved script, storyboard and production specifications.
3. Written rights evidence for all visuals, music, SFX, fonts and logos.
4. Performer agreements and explicit consent for recording and any permitted synthetic usage.
5. Secure private asset workflow, malware checks and isolated rendering infrastructure.
6. Versioned edit history, deterministic master render, checksums and technical QC.
7. Caption/subtitle and accessibility review.
8. Author/editor and rights-owner approval of the exact final master.
9. Human approval of each destination/channel, territory and release timing.
10. Monitoring, takedown, correction and rights-expiry procedures.

## Current release boundary

This prototype does not generate or render video, use a voice/image provider, create media files, upload assets, publish to social channels, contact a performer, charge for production or certify rights. A completed checklist is not permission to publish. No production database, account, DNS, provider credential or live deployment has been changed.
