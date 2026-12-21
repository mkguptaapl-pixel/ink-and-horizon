import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { routeContent, type RouteKey } from "@/lib/routes";
import { MoodDiscovery } from "@/components/mood-discovery";
import { MediaFormats } from "@/components/media-formats";
import { PublishingBriefBuilder } from "@/components/publishing-brief-builder";
import { PaidServices } from "@/components/paid-services";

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
      {slug[0] === "media" ? (
        <MediaFormats />
      ) : slug[0] === "services" ? (
        <PaidServices />
      ) : slug[0] === "bookstore" ? (
        <section className="catalogue-empty-state" aria-labelledby="catalogue-status-heading">
          <div className="catalogue-empty-copy">
            <p className="eyebrow">VERIFIED CATALOGUE</p>
            <h2 id="catalogue-status-heading">A book appears here only when it is truly released.</h2>
            <p>We are not listing draft projects, mock titles or sample content as published books. This catalogue will show an edition only after its publication status, release details and reader access have been verified.</p>
          </div>
          <div className="catalogue-status-panel" data-testid="catalogue-status" role="status">
            <span className="catalogue-status-mark" aria-hidden="true">—</span>
            <strong>No verified ORVANIA editions are available yet.</strong>
            <p>Titles will appear only after publication and release checks are complete.</p>
          </div>
          <div className="catalogue-sample-note">
            <div><strong>Want to see how reading works?</strong><p>The sample reader is a demonstration and is not a published book.</p></div>
            <Link className="button button-dark" href="/reader/sample-preview">Try the sample reader ↗</Link>
          </div>
        </section>
      ) : slug[0] === "moodverse" ? (
        <MoodDiscovery />
      ) : (
        <section className="feature-grid" aria-label="Section overview">
          {content.cards.map(([title, description], index) => (
            <article className="feature-card" key={title}>
              <span className="card-number">0{index + 1}</span>
              <h2>{title}</h2>
              <p>{description}</p>
            </article>
          ))}
        </section>
      )}
      {slug[0] === "packages" && <PublishingBriefBuilder />}
      {slug[0] === "author" && <section className="studio-shortcuts" aria-label="Author production tools">
        <h2>Start creating your book</h2>
        <Link className="button button-dark" href="/author/design">Open Book Design Studio ↗</Link>
        <Link className="button button-dark" href="/author/interior">Open Interior Formatter ↗</Link>
      </section>}
    </main>
  );
}
