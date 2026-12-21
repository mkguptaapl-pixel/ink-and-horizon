import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  metadataBase: new URL("https://orvaniaglobal.com"),
  title: { default: "ORVANIA Publishing — eBook & Audiobook Publishing", template: "%s | ORVANIA Publishing" },
  description: "eBook and audiobook publishing services for authors, with clear quotations and secure online payment.",
  openGraph: { title: "ORVANIA Publishing", description: "Stories beyond pages.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteShell>{children}</SiteShell></body></html>;
}
