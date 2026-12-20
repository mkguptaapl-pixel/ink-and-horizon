import Link from "next/link";

const journeys = [
  { number: "01", title: "Discover stories", text: "Find books by author, genre, language and the feeling you are looking for.", href: "/bookstore", link: "Explore the bookstore" },
  { number: "02", title: "Create your book", text: "Bring your manuscript, cover, interior and publishing journey into one workspace.", href: "/author", link: "Explore Author Studio" },
  { number: "03", title: "Experience more", text: "Explore the future of reading, listening and watching stories across formats.", href: "/media", link: "Explore media editions" },
];

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> INDEPENDENT STORIES. CONNECTED EXPERIENCES.</p>
          <h1>Stories beyond<br /><em>pages.</em></h1>
          <p className="hero-description">A considered publishing home for the people who write stories and the people who love to discover them.</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/bookstore">Discover books <span>↗</span></Link>
            <Link className="text-link" href="/packages">Publish with ORVANIA <span>→</span></Link>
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
        <div className="hero-index"><span>01 / 04</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>
      <section className="intro-section">
        <div><p className="eyebrow">A HOME FOR EVERY CHAPTER</p><h2>From first draft<br />to <em>forever read.</em></h2></div>
        <p className="intro-copy">ORVANIA brings publishing services, thoughtful book design and new ways to experience stories into one connected destination. Built to grow with every author, every reader and every edition.</p>
      </section>
      <section className="journeys-section">
        <div className="section-heading"><div><p className="eyebrow">EXPLORE ORVANIA</p><h2>One story. <em>Many ways in.</em></h2></div><span>THE ORVANIA EXPERIENCE</span></div>
        <div className="journey-grid">
          {journeys.map((item) => <article className="journey-card" key={item.number}><span className="card-number">{item.number}</span><h3>{item.title}</h3><p>{item.text}</p><Link href={item.href}>{item.link} <span>↗</span></Link></article>)}
        </div>
      </section>
      <section className="closing-section"><p className="eyebrow">YOUR STORY DESERVES A WORLD</p><h2>Make room for<br /><em>what comes next.</em></h2><Link className="button button-light" href="/packages">Begin your publishing journey <span>↗</span></Link></section>
    </main>
  );
}
