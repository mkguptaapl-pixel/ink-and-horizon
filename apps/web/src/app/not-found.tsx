import Link from "next/link";

export default function NotFound() {
  return <main id="main-content" className="inner-page not-found"><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>This page is still<br /><em>unwritten.</em></h1><p>The page you are looking for does not exist in this preview.</p><Link className="button button-dark" href="/">Return home ↗</Link></main>;
}
