import Link from "next/link";

const formats = [
  {
    id: "ebook",
    title: "eBooks",
    eyebrow: "READ",
    description: "A demonstration reader is available so you can preview the reading layout and chapter controls.",
    formats: "Sample preview only · no released eBook editions",
    status: "Sample preview available",
  },
  {
    id: "audio",
    title: "Audiobooks",
    eyebrow: "LISTEN",
    description: "Audiobook editions are planned, with chapter-based listening and accessible transcripts as future capabilities.",
    formats: "Audio playback and narration are not connected",
    status: "Not yet available",
  },
  {
    id: "video",
    title: "Video books",
    eyebrow: "WATCH",
    description: "Video-book editions are planned for illustrated stories and motion comics with captions and accessible playback.",
    formats: "Video rendering and streaming are not connected",
    status: "Not yet available",
  },
];

export const metadata = {
  title: "Your ORVANIA Library",
  description: "A reader portal for ORVANIA editions, with current availability clearly identified."
};

export default function ReaderLibraryPage() {
  return (
    <main id="main-content" className="reader-page">
      <section className="reader-hero">
        <p className="eyebrow"><span /> YOUR PRIVATE READING SPACE</p>
        <h1>Your ORVANIA <em>library.</em></h1>
        <p>One home for the stories you will read, hear and watch. Released editions will appear here when catalogue and account access are connected.</p>
        <div className="reader-hero-meta"><span>READ AT YOUR PACE</span><span>LISTEN ANYWHERE</span><span>WATCH YOUR WAY</span></div>
      </section>

      <section className="reader-library-panel" aria-labelledby="library-heading">
        <div>
          <p className="eyebrow"><span /> READER DASHBOARD</p>
          <h2 id="library-heading">Your shelf, <em>your stories.</em></h2>
          <p className="reader-muted">No verified editions are currently available. Sign-in, purchases and entitlement syncing are not connected in this preview.</p>
        </div>
        <div className="reader-empty">
          <span className="reader-empty-mark" aria-hidden="true">O</span>
          <h3>Your library is ready for its first story.</h3>
          <p>Your personal shelf will populate after verified editions, account sign-in and purchase entitlements are integrated.</p>
          <Link className="button button-dark" href="/reader/sample-preview">Try the sample reader ↗</Link>
          <Link className="text-link" href="/bookstore">Explore the bookstore</Link>
        </div>
      </section>

      <section className="reader-formats" aria-label="ORVANIA reading formats">
        {formats.map((format, index) => (
          <article className="reader-format-card" key={format.id}>
            <span className="card-number">0{index + 1}</span>
            <p className="reader-format-eyebrow">{format.eyebrow}</p>
            <span className={format.id === "ebook" ? "reader-format-status reader-format-status-preview" : "reader-format-status"}>{format.status}</span>
            <h2>{format.title}</h2>
            <p>{format.description}</p>
            <small>{format.formats}</small>
          </article>
        ))}
      </section>

      <section className="reader-protection" aria-labelledby="protection-heading">
        <div>
          <p className="eyebrow"><span /> CONTENT ACCESS</p>
          <h2 id="protection-heading">Your editions stay <em>inside ORVANIA.</em></h2>
          <p>Our planned protected-reader system is designed to avoid ordinary EPUB, PDF, MP3 or MP4 downloads. Access will be checked against your account and a content licence.</p>
        </div>
        <ul>
          <li><strong>Online access</strong><span>Read, listen and watch through the ORVANIA website when the edition is available to your account.</span></li>
          <li><strong>Protected offline access</strong><span>Planned for supported devices after encrypted storage and licence services are integrated.</span></li>
          <li><strong>Access control</strong><span>Account/device limits, licence expiry and revocation are planned server-side controls.</span></li>
        </ul>
        <p className="reader-caveat">Offline playback, DRM licences and media streaming are not active in this preview. Browser-based protection can discourage casual copying but cannot guarantee prevention of screenshots, screen recording or every form of extraction.</p>
      </section>
    </main>
  );
}
