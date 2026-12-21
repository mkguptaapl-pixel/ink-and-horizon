export const routeContent = {
  bookstore: {
    eyebrow: "Discover digital editions",
    title: "Find your next eBook or audiobook.",
    description: "Explore authorised digital editions from ORVANIA authors. Each title will clearly show whether an eBook, audiobook or both are available.",
    cards: [
      ["eBooks", "Reader-ready digital editions with clear language, format and sample details."],
      ["Audiobooks", "Author-approved narrated editions with chapter and voice information."],
      ["Edition availability", "Only titles with confirmed publishing and distribution rights will be offered."]
    ]
  },
  media: {
    eyebrow: "Listen",
    title: "Audiobooks made for listening.",
    description: "ORVANIA's launch focus includes audiobook production and authorised digital audiobook editions.",
    cards: [["Audiobook production", "Script preparation, pronunciation review, narration, editing and mastering."], ["Chapter delivery", "Organised chapter files, agreed audio formats and final quality checks."], ["Author approval", "Narration samples and final audio are reviewed before delivery or distribution."]]
  },
  moodverse: {
    eyebrow: "Discover by feeling",
    title: "What are you in the mood to read?",
    description: "A future mood-led discovery space for stories by atmosphere, pace and emotional tone.",
    cards: [["Quiet & reflective", "For slower, thoughtful reading."], ["Courage & wonder", "For journeys, discovery and possibility."], ["Mystery & momentum", "For layered clues and page-turning plots."]]
  },
  "3d-world": {
    eyebrow: "Explore the experience",
    title: "A more immersive world of books.",
    description: "Preview the connected Author Studio and Reader Bookstore vision as ORVANIA's publishing tools evolve.",
    cards: [["Author Studio", "A connected workspace for each book project."], ["Reader Bookstore", "A considered home for discovering and enjoying stories."], ["Book previews", "Visual previews are not a substitute for final print proofs."]]
  },
  packages: {
    eyebrow: "Publishing with clarity",
    title: "eBook and audiobook publishing services.",
    description: "Choose the digital edition you want to create. ORVANIA will review your project and provide a written quotation with scope, deliverables and timeline before work begins.",
    cards: [["eBook publishing", "Manuscript assessment, editing options, EPUB formatting, cover preparation, metadata and quality checks."], ["Audiobook publishing", "Script and pronunciation review, narration planning, recording or voice production, editing, mastering and chapter delivery."], ["Clear quotation and approval", "Every project starts with a written quote and author approval. No unapproved work or hidden charges."]]
  },
  checkout: {
    eyebrow: "Secure payments",
    title: "Secure online payment.",
    description: "After you accept a written quotation, ORVANIA will provide a secure payment link for the approved amount. The payment gateway is being prepared; no payment will be collected in this preview.",
    cards: [["Approved quote", "Review the exact service scope, amount, currency and terms before paying."], ["Protected gateway", "Payments will be handled by an approved provider through its secure hosted checkout."], ["Verified confirmation", "An order will be marked paid only after server-side payment verification, not a browser redirect."]]
  },
  academy: {
    eyebrow: "Learn & grow",
    title: "A thoughtful space for authors.",
    description: "Guides and learning resources for writing, preparing, publishing and reaching readers.",
    cards: [["Prepare your manuscript", "Practical guidance before a book enters production."], ["Understand publishing", "Learn about formats, metadata, proofs and distribution."], ["Build your readership", "Explore sustainable ways to connect with readers."]]
  },
  checkout: {
    eyebrow: "Orders & access",
    title: "Clear orders. Secure access.",
    description: "Checkout and payment processing are not enabled in this preview. No payment will be collected here.",
    cards: [["Order summary", "Review edition, quantity and pricing before purchase."], ["Payment security", "Payment activation requires verified provider accounts and signed webhooks."], ["Digital access", "Reader entitlements will follow confirmed fulfilment."]]
  },
  admin: {
    eyebrow: "Operations",
    title: "Publishing operations, with accountability.",
    description: "A future role-scoped console for publishing, editorial, design, media, support and finance teams.",
    cards: [["Team permissions", "Eight planned roles with server-side permission checks."], ["Production queues", "Track work only after real workflow services are connected."], ["Audit trail", "Sensitive actions will require authorization and auditable records."]]
  }
} as const;

export type RouteKey = keyof typeof routeContent;
