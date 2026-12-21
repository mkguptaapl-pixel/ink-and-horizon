import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { routeContent, type RouteKey } from "@/lib/routes";

export function generateStaticParams() {
  return Object.keys(routeContent).map((slug) => ({ slug: [slug] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const content = routeContent[slug[0] as RouteKey];
  return content ? { title: content.title, description: content.description } : {};
}

export default async function PlatformPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const content = routeContent[slug[0] as RouteKey];
  if (!content || slug.length !== 1) notFound();

  return (
    <main id="main-content" className="inner-page">
      <section className="inner-hero">
        <p className="eyebrow"><span /> {content.eyebrow.toUpperCase()}</p>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
        <span className="preview-note">PLATFORM FOUNDATION · PREVIEW</span>
      </section>
      <section className="feature-grid" aria-label="Section overview">
        {content.cards.map(([title, description], index) => (
          <article className="feature-card" key={title}>
            <span className="card-number">0{index + 1}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </section>
      {slug[0] === "packages" && <section className="studio-shortcuts" aria-label="Secure payment information">
        <h2>Ready to start your project?</h2>
        <p>Request a written quotation for eBook or audiobook publishing. Work begins only after you approve the scope, deliverables, timeline and price.</p>
        <Link className="button button-dark" href="/enquiry">Request a publishing quote ↗</Link>
        <Link className="text-link" href="/checkout">How secure payment works →</Link>
      </section>}
      {slug[0] === "author" && <section className="studio-shortcuts" aria-label="Author production tools">
        <h2>Start creating your book</h2>
        <Link className="button button-dark" href="/author/design">Open Book Design Studio ↗</Link>
        <Link className="button button-dark" href="/author/interior">Open Interior Formatter ↗</Link>
      </section>}
    </main>
  );
}
