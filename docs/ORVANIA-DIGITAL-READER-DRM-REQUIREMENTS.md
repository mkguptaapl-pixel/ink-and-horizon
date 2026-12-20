# ORVANIA — Protected Digital Library & Website-Only Reader

**Status:** Product requirement / architecture proposal  
**Owner decision:** Requested by product owner on 2026-12-20  
**Applies to:** eBooks, audiobooks and video books

## 1. Product requirement

Readers may save purchased or licensed digital books for offline use on their own authorised device, but they must open and play/read that content only inside the ORVANIA website experience (including an installed ORVANIA PWA running the same website origin). Do not provide a normal, reusable EPUB, PDF, MP3, M4B, MP4 or other plaintext media file to the reader for external apps.

The product must support:
- Online reading/listening/viewing through the ORVANIA reader.
- Optional encrypted offline storage on an authorised device.
- Reopening offline content through the ORVANIA website/PWA after a valid licence has been issued.
- Entitlement expiry, refunds, account suspension and publisher rights changes.
- Revocation and device/session management.
- Accessible playback and reading controls that do not expose a normal source file.

## 2. Important security truth

No browser-only system can guarantee that a determined user will never copy content. A reader can potentially capture a screen, record audio, film a display, inspect a compromised device, or extract data after it has been decrypted for rendering. Therefore ORVANIA must not promise absolute copy-proof protection.

The target is to prevent ordinary file downloads and casual opening in external reader/media apps, raise the cost of extraction, enforce licences, and make unauthorised redistribution traceable where lawful.

## 3. Content delivery architecture

### eBooks
- Keep the publisher's master EPUB/PDF private in object storage; never publish a permanent public storage URL.
- Convert EPUB to validated, structured reading content for the ORVANIA web reader. Keep chapter/resource payloads encrypted at rest and deliver them through authenticated, short-lived requests.
- For offline reading, package encrypted chapters/assets in IndexedDB or another browser-managed origin store. Keep licence/key material separate from the content package; do not store a reusable plaintext book file.
- Decrypt only the minimum content needed for the active reading view. Do not expose export, print-to-PDF or original-file download controls for protected editions.
- Apply copy/selection restrictions as deterrents, not as a security guarantee. Preserve accessibility features such as screen-reader support and adjustable typography.
- PDF should be rendered in a controlled viewer or converted into protected reading pages; never expose the original PDF URL for a protected edition.

### Audiobooks
- Store audio masters privately. Package audio as encrypted, short-lived segments rather than downloadable MP3/M4B files.
- Online playback should use authenticated streaming with expiring playback grants.
- Offline audio requires a supported DRM/licence path and encrypted segment cache. If a browser/device cannot securely support offline audio DRM, clearly offer online-only playback on that device rather than silently saving unprotected audio.
- Keep chapter navigation, playback speed, sleep timer, bookmarks and progress inside the ORVANIA player.

### Video books
- Use adaptive HLS/DASH streaming with encrypted segments and a browser DRM path (for example, EME with supported CDMs such as Widevine/PlayReady/FairPlay, according to device/browser support).
- Do not expose direct MP4 download links for protected editions.
- Offline video is available only on devices/browser combinations that support the required persistent DRM licence. Otherwise restrict to online streaming.
- Use signed, short-lived manifests/segment access and server-side entitlement checks.

## 4. Licence and device model

Every digital entitlement should record:
- Reader account and purchased/licensed edition.
- Content/edition version and publisher rights.
- Permitted device count and registered device/browser identity.
- Online/offline permissions and licence expiry.
- Last licence renewal, revocation state and refund/chargeback status.
- Optional territory and concurrent-stream limits where contractually required.

Proposed defaults (business settings, not hard-coded):
- Reader may register a small configurable number of devices.
- Offline licence is time-limited and periodically renewed online.
- Refund, chargeback, account closure or rights withdrawal can revoke future access.
- Provide a self-service device list and revoke-device action.
- Offline content must become unavailable after its licence lease expires; do not claim instantaneous revocation while a device is offline.

## 5. Website/PWA behaviour

- The reader is a first-party ORVANIA web application, installable as a PWA where supported.
- Offline files are stored only as encrypted origin-managed data (e.g. IndexedDB/Cache Storage), never as user-facing media files in Downloads.
- The service worker may cache the reader shell and encrypted content packages only; it must not cache account secrets, long-lived bearer tokens or unencrypted media.
- Require account authentication and a valid licence before acquiring content and before renewing offline licences.
- Use CSP, secure cookies, TLS, signed short-lived access grants, rate limits, audit events and strict per-reader authorisation.
- Do not put DRM secrets, service-role keys or content-decryption master keys in client bundles or source control.

## 6. User experience and edge cases

- Clearly label titles as Online only or Offline available for this device.
- Show download-for-offline progress, storage use, licence expiry and last successful sync.
- Explain when a device/browser does not support protected offline playback.
- Support removing an offline copy and revoking a device.
- Keep reading/listening/viewing progress synchronised when the reader reconnects; resolve conflicting progress safely.
- Do not delete a reader's offline content before confirming the action.
- Purchases, refunds and licence states must be based on verified backend/payment events, never client-side success flags.

## 7. Acceptance criteria

1. A protected edition never exposes a permanent public URL to its original EPUB/PDF/MP3/M4B/MP4 master.
2. Browser network responses and local storage contain no reusable plaintext source book/media file.
3. A saved offline copy opens only through the ORVANIA reader/PWA under a valid licence.
4. Attempting to open the encrypted package in common external reader/media apps does not yield a readable/playable book.
5. Unauthenticated users and readers without an entitlement cannot fetch protected content or licence material.
6. Reader A cannot use Reader B's entitlement, device registration or offline licence.
7. Revoked/expired licences block new online access and block offline access after the lease expires and the client next enforces it.
8. Unsupported devices are online-only; the app never falls back to unprotected downloads.
9. DRM, licence, device, playback and offline-sync events are auditable without logging raw content or secrets.
10. Document the limits: screenshots, screen recording, camera capture and compromised endpoints cannot be fully prevented.

## 8. Delivery sequence and dependencies

1. Rights and product policy: define device limit, offline lease, refund/chargeback and geographic restrictions.
2. Threat model and format inventory: choose EPUB/PDF processing, streaming formats and browser/device support matrix.
3. Backend: digital entitlement, device registry, licence service, private object storage, signed access grants and audit events.
4. eBook reader: online protected rendering first; then encrypted offline chapter packages.
5. Audio/video: online segmented streaming first; then evaluate DRM/offline support per target browser and device.
6. Security and QA: cross-account tests, expired/revoked licence tests, network/storage inspection, offline tests, accessibility tests and supported-device matrix.
7. Release: only enable formats and offline claims after end-to-end tests on supported real devices.

## 9. Explicit non-goals

- Do not promise that all readers can save every format offline on every browser/device.
- Do not offer a normal downloadable copy for a protected edition.
- Do not claim screenshots or screen recording are impossible.
- Do not build a native DRM bypass or export/decryption tool.
- Do not enable DRM by UI-only toggles; it requires backend licensing, protected storage, playback integration and real-device tests.
