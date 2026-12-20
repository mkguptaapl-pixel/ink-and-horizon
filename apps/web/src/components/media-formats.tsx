import Link from "next/link";

const formats = [
  { title: "Audiobooks", label: "LISTEN", description: "Chapter-based narration, playback speed, transcripts and synced listening progress are planned for released audio editions.", status: "No released audiobook editions yet." },
  { title: "Video books", label: "WATCH", description: "Illustrated stories, motion comics and cinematic adaptations with captions and accessible playback are planned for verified video editions.", status: "No released video-book editions yet." },
];

export function MediaFormats() {
  return (
    <section className="media-formats" aria-labelledby="media-formats-heading">
      <div className="media-formats-intro">
        <p className="eyebrow">READ · LISTEN · WATCH</p>
        <h2 id="media-formats-heading">One story world.<br /><em>More ways to experience it.</em></h2>
        <p>Explore the formats ORVANIA is building for readers and authors. We show availability only when a real edition and its access are verified.</p>
      </div>
      <div className="media-format-grid">
        {formats.map((format, index) => (
          <article className="media-format-card" key={format.title}>
            <span className="card-number">0{index + 1}</span>
            <p className="eyebrow">{format.label}</p>
            <h3>{format.title}</h3>
            <p>{format.description}</p>
            <p className="media-format-status" role="status">{format.status}</p>
          </article>
        ))}
      </div>
      <div className="media-next-steps">
        <div><strong>Already have an ORVANIA edition?</strong><p>Your reader dashboard will show editions after purchase and entitlement verification.</p></div>
        <Link className="button button-dark" href="/reader">Open reader library ↗</Link>
        <Link className="text-link" href="/packages">Explore publishing services</Link>
      </div>
      <p className="media-preview-disclosure">Audio streaming, video streaming, media uploads, production processing, payments and DRM licences are not active in this preview. No playable media is being represented as available.</p>
    </section>
  );
}
