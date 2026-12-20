export const routeContent = {
  bookstore: {
    eyebrow: "Discover",
    title: "Find the story that finds you.",
    description: "Explore a growing catalogue of independent voices, thoughtful fiction and stories across languages and genres.",
    cards: [
      ["Browse the catalogue", "Explore titles, authors and available formats."],
      ["Choose your format", "See eBook, print, audiobook and video-book availability when each edition is released."],
      ["Read a sample", "Preview content where a sample has been made available by the publisher."]
    ]
  },
  media: {
    eyebrow: "Stories in every format",
    title: "Books that you can hear and watch.",
    description: "A home for audiobook and video-book experiences, built around author-approved editions.",
    cards: [["Audiobooks", "Chapter-based listening, language and voice details."], ["Video books", "Illustrated stories, motion comics and cinematic adaptations."], ["Production status", "Media production tools will appear when their processing services are connected."]]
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
    title: "The right support for your next book.",
    description: "Explore publishing support, understand what each service includes and prepare a manuscript enquiry.",
    cards: [["Editorial & production", "Manuscript preparation, editing and book production."], ["Cover & interior design", "Visual identity, typography and print layout."], ["Audio & video editions", "Production planning for accessible, multi-format storytelling."]]
  },
  academy: {
    eyebrow: "Learn & grow",
    title: "A thoughtful space for authors.",
    description: "Guides and learning resources for writing, preparing, publishing and reaching readers.",
    cards: [["Prepare your manuscript", "Practical guidance before a book enters production."], ["Understand publishing", "Learn about formats, metadata, proofs and distribution."], ["Build your readership", "Explore sustainable ways to connect with readers."]]
  },
  auth: {
    eyebrow: "Your ORVANIA account",
    title: "Your publishing journey, in one place.",
    description: "Account registration and secure sign-in will be enabled after the authentication service and security checks are connected.",
    cards: [["Author access", "A future secure workspace for book projects and approvals."], ["Reader access", "A future personal library for licensed editions."], ["Account safety", "Authentication is not active in this preview."]]
  },
  author: {
    eyebrow: "Author workspace",
    title: "Bring every part of your book together.",
    description: "A project-centred workspace for manuscripts, design, production, approvals and publishing progress.",
    cards: [["My projects", "Organise each book and its editions."], ["Manuscripts", "Prepare files, revisions and editorial feedback."], ["Design & production", "Move from cover and interior concepts to approved proofs."]]
  },
  reader: {
    eyebrow: "Reader library",
    title: "Your next favourite story starts here.",
    description: "A future reading room for eBooks, audiobooks and video books that you are licensed to access.",
    cards: [["My library", "A personal shelf for eligible editions."], ["Continue your story", "Reading, listening and viewing progress across devices."], ["Saved for later", "Bookmarks and reading lists in one place."]]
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
