import Link from "next/link";

const formats = [
  {
    id: "ebook",
    title: "eBooks",
    eyebrow: "READ",
    description: "A calm, adjustable reading space for supported digital editions, with chapter navigation, bookmarks and reading progress.",
    formats: "EPUB · reflowable text · accessible editions",
  },
  {
    id: "audio",
    title: "Audiobooks",
    eyebrow: "LISTEN",
    description: "Chapter-based listening with playback controls, narration choices, sleep timer and synced listening progress.",
    formats: "Chapter audio · narration · transcripts",
  },
  {
    id: "video",
    title: "Video books",
    eyebrow: "WATCH",
    description: "Cinematic story editions, illustrated books and motion comics with captions and accessible playback.",
    formats: "16:9 · 9:16 · captions · subtitles",
  },
];

export const metadata = {
  title: "Your ORVANIA Library",
  description: "Read, listen to and watch your ORVANIA editions in one protected reader.",
};

export default function ReaderLibraryPage() {
  return (
    <main id="main-content" className="reader-page">
      <section className="reader-hero">
        <p className="eyebrow"><span /> YOUR PRIVATE READING SPACE</p>
        <h1>Your ORVANIA <em>library.</em></h1>
        <p>One home for the stories you read, hear and watch. Your purchased editions will open inside the ORVANIA experience.</p>
        <div className="reader-hero-meta"><span>READ AT YOUR PACE</span><span>LISTEN ANYWHERE</span><span>WATCH YOUR WAY</span></div>
      </section>

      <section className="reader-library-panel" aria-labelledby="library-heading">
        <div>
          <p className="eyebrow"><span /> READER DASHBOARD</p>
          <h2 id="library-heading">Your shelf, <em>your stories.</em></h2>
          <p className="reader-muted">Your purchased and entitled books will appear here after you sign in.</p>
        </div>
        <div className="reader-empty">
          <span className="reader-empty-mark" aria-hidden="true">O</span>
          <h3>Your library is ready for its first story.</h3>
          <p>Discover an edition and it will be added to your personal shelf.</p>
          <Link className="button button-dark" href="/reader/sample-preview">Try the sample reader ↗</Link>
          <Link className="text-link" href="/bookstore">Explore the bookstore</Link>
        </div>
      </section>

      <section className="reader-formats" aria-label="ORVANIA reading formats">
        {formats.map((format, index) => (
          <article className="reader-format-card" key={format.id}>
            <span className="card-number">0{index + 1}</span>
            <p className="reader-format-eyebrow">{format.eyebrow}</p>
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
