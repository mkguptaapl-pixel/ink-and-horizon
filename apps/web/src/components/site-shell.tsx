import Link from "next/link";

const navigation = [
  { href: "/bookstore", label: "Discover books" },
  { href: "/moodverse", label: "By mood" },
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Publishing" },
  { href: "/media", label: "Audio & video" },
  { href: "/author", label: "For authors" },
  { href: "/office", label: "Agent Office" },
  { href: "/reader", label: "For readers" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="ORVANIA Publishing home">
          <span className="wordmark-mark">O</span>
          <span>ORVANIA <small>PUBLISHING</small></span>
        </Link>
        <nav className="primary-nav" aria-label="Primary">
          {navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </nav>
        <Link className="account-link" href="/auth">Account <span aria-hidden="true">↗</span></Link>
      </header>
      {children}
      <footer className="site-footer">
        <div>
          <Link className="footer-brand" href="/">ORVANIA</Link>
          <p>Stories beyond pages.</p>
        </div>
        <div className="footer-links">
          <Link href="/bookstore">Discover</Link>
          <Link href="/services">Paid services</Link>
          <Link href="/moodverse">By mood</Link>
          <Link href="/packages">Publishing</Link>
          <Link href="/academy">Author Academy</Link>
          <Link href="/auth">Account</Link>
        </div>
        <small>© {new Date().getFullYear()} ORVANIA Publishing. Built around stories and the people who create them.</small>
      </footer>
    </>
  );
}
