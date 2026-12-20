# ORVANIA Publishing Platform — Next.js foundation

This isolated application is the first implementation slice of the ORVANIA master product brief. It does not replace the existing root-level static website.

## Local development

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

## Routes in this foundation

- `/` — public editorial homepage
- `/bookstore` — discovery
- `/media` — audio and video books
- `/moodverse` — mood-led discovery
- `/3d-world` — immersive experience preview
- `/packages` — publishing services
- `/academy` — author learning
- `/auth` — account entry point (not connected)
- `/author` — author workspace preview
- `/reader` — reader library preview
- `/checkout` — commerce preview (payments disabled)
- `/admin` — operations preview

## Important boundaries

This is a navigable, responsive frontend foundation only. Authentication, private manuscript upload, AI generation, audio/video rendering, reader entitlements, checkout, payments, production data and admin authorization are not connected. Those capabilities must not be represented as active until their backend, security and end-to-end tests exist.

The app is not deployed. Do not point the production domain or change DNS from this branch. The existing GitHub Pages workflow and root static website remain untouched.
