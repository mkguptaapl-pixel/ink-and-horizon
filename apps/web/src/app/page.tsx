import Link from "next/link";

const journeys = [
  { number: "01", title: "eBook publishing", text: "Turn your manuscript into a polished, reader-ready digital edition with formatting, cover and quality checks.", href: "/packages", link: "Explore eBook services" },
  { number: "02", title: "Audiobook publishing", text: "Bring your story to listeners through narration planning, chapter production, audio editing and mastering.", href: "/media", link: "Explore audiobook services" },
  { number: "03", title: "For authors", text: "Understand the process, request a written quotation and manage your publishing project with ORVANIA.", href: "/enquiry", link: "Start an author enquiry" }
];

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> EBOOKS. AUDIOBOOKS. YOUR STORY.</p>
          <h1>Publish your<br /><em>eBook or audiobook.</em></h1>
          <p className="hero-description">Professional digital publishing support for authors — from a carefully prepared manuscript to a polished edition readers can enjoy.</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/packages">Explore publishing <span>↗</span></Link>
            <Link className="text-link" href="/author">For authors <span>→</span></Link>
          </div>
        </div>
        <div className="hero-art" aria-label="Editorial book-inspired artwork">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="book-object">
            <div className="book-spine" />
            <div className="book-cover">
              <span className="cover-kicker">A WORLD OF</span>
              <strong>UNWRITTEN<br />WORLDS</strong>
              <span className="cover-rule" />
              <small>ORVANIA EDITIONS</small>
            </div>
          </div>
          <span className="art-caption">THE ART OF THE STORY · EST. MMXXVI</span>
        </div>
        <div className="hero-index"><span>01 / 02</span><span>EXPLORE DIGITAL PUBLISHING ↓</span></div>
      </section>
      <section className="intro-section">
        <div><p className="eyebrow">FROM MANUSCRIPT TO DIGITAL EDITION</p><h2>Your words.<br />A lasting <em>edition.</em></h2></div>
        <p className="intro-copy">ORVANIA begins with two focused services: eBook publishing and audiobook publishing. Each project follows a clear scope, written quotation, author approval and defined delivery process.</p>
      </section>
      <section className="journeys-section">
        <div className="section-heading"><div><p className="eyebrow">OUR LAUNCH SERVICES</p><h2>Two formats. <em>One publishing partner.</em></h2></div><span>PHASE 1 · DIGITAL PUBLISHING</span></div>
        <div className="journey-grid">
          {journeys.map((item) => <article className="journey-card" key={item.number}><span className="card-number">{item.number}</span><h3>{item.title}</h3><p>{item.text}</p><Link href={item.href}>{item.link} <span>↗</span></Link></article>)}
        </div>
      </section>
      <section className="closing-section"><p className="eyebrow">YOUR STORY DESERVES TO BE HEARD</p><h2>Make your next<br /><em>edition happen.</em></h2><Link className="button button-light" href="/packages">Begin your publishing journey <span>↗</span></Link></section>
    </main>
  );
}
