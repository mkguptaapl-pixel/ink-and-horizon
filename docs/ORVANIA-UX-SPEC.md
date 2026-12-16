# ORVANIA PUBLISHING — UX and Experience Specification

**Status:** Product/UX specification for review; not a claim that all screens are implemented.  
**Language:** Public website and application UI are English-only for the current release baseline.

## Product experience principles
- Author-first, transparent, calm and professional; present ORVANIA as an international publishing house, not a cluttered AI tool directory.
- Show exactly what a service includes, excludes, costs, delivery assumptions, revision limits and what the author must provide.
- Never promise guaranteed sales, bestseller status, media coverage or unverified distribution.
- Never make a backend action look complete when it is only a prototype or mail-client handoff.
- Preserve author control: original manuscripts are immutable; AI findings are suggestions; publication, cover and proof require explicit approval.

## Personas and primary jobs
| Persona | Primary job | Main entry |
|---|---|---|
| Visitor / prospective author | Understand services, packages, trust, process and costs; submit an enquiry | Public website |
| Invited author | Sign in, manage profile, view own books/manuscripts, track service and production status | Unified sign-in → Author workspace |
| Admin | Manage catalogue, author access, service requests, orders and operational exceptions | Same sign-in → role-routed Admin workspace |
| Editor / operations staff | Review assigned work and update allowed non-destructive records | Same sign-in → role-routed staff workspace |
| Reader | Discover books and understand format, language, availability and content details | Public catalogue |

## Sitemap
Home; Books/Catalogue; Authors; Publishing Services; Packages & Pricing; How It Works; About ORVANIA; FAQs; Contact; Privacy Policy; Terms; Refund/Cancellation; Rights/Permissions; Sign in; Author workspace; Admin workspace; Staff workspace.

## Core journeys
### Prospective author
1. Home → Publishing Services.
2. Compare packages and standalone services.
3. Review process, deliverables, timelines, exclusions and FAQs.
4. Submit enquiry with consent and privacy notice.
5. Receive a clear confirmation or a clear mail-client handoff until a real backend form is deployed.

### Invited author
1. Sign in through the unified branded sign-in.
2. Server verifies authentication and an active author-account mapping.
3. Open Author Dashboard with only the author's own records.
4. Create a manuscript project; upload remains disabled until quarantine-first backend is production-ready.
5. View status, findings and service milestones; accept/reject suggested changes individually.
6. Approve cover, print proof, order and final deliverables explicitly.

### Admin / Editor
1. Use the same sign-in page.
2. Role is resolved from trusted database state, never URL or browser input.
3. Admin receives destructive permissions; Editor receives only explicit read/insert/update capabilities.
4. Sensitive actions show confirmation, reason and audit result.
5. A denied action must leave data unchanged and show a safe message.

## Author dashboard information architecture
- Overview: next action, open requests, manuscript status, production milestones.
- My Books: title, edition, formats, metadata and publication status.
- Manuscripts: project/version list, upload status, review report, immutable originals.
- Services: enquiries, quotes, package selection and work orders.
- Production: specifications, proofs, approval history, print/fulfilment status.
- Sales & Royalties: statement periods, gross sales, deductions and net payable.
- AI Studio: available tools, quota, usage and approval queue.
- Profile & Security: contact details, sessions, consent, support and account requests.

Hide unavailable modules or show them as clearly labelled planned/disabled; do not use dead buttons.

## Interaction and state requirements
Every data-driven component must have loading, empty, success, error and permission-denied states. Mutating actions need confirmation and a visible result. Forms must validate inline and preserve safe input on recoverable failure. Long-running jobs show queued/processing/retry/failed/completed states and a correlation/reference ID.

## Visual system direction
- Editorial publishing aesthetic: restrained typography, generous whitespace, clear hierarchy and book-cover imagery.
- Use a consistent spacing scale, typography scale, focus ring, border radius, neutral surface palette and one restrained accent.
- Keep primary CTA consistent; destructive actions visually distinct and never adjacent to ordinary save actions.
- Ensure book cover and product imagery have meaningful alt text; decorative imagery uses empty alt.
- Do not make the logo the main navigation's only accessible label.

## Accessibility and responsive acceptance
- Keyboard navigation for every control; visible focus.
- Semantic headings, landmarks, form labels and error association.
- WCAG 2.2 AA target for contrast, focus, reflow and accessible names.
- No horizontal overflow at 320, 375, 768, 1024 and 1440 px.
- Tables have clear headers and mobile alternatives.
- Status is not conveyed by colour alone.
- Motion respects reduced-motion preference.

## MVP vs later
**MVP:** public site, service catalogue, contact/enquiry, unified sign-in, author dashboard shell, secure profile and catalogue management.  
**Later:** manuscript AI, cover studio, print calculator, audiobook/video, marketplace, rights exchange, reader community and analytics—only after their backend, rights, cost and support models pass review.

## UX acceptance checklist
- A visitor can find services, packages, process, contact and legal information in two navigation steps or fewer.
- A prospective author can understand package differences without contacting support.
- Author and Admin use one branded sign-in; role routing is secure server-side.
- Every visible button has a real, tested action or is clearly disabled/planned.
- Every data screen handles loading/empty/error/denied states.
- Mobile and keyboard flows are usable.
