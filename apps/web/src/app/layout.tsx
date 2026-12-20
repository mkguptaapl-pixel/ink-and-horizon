import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  metadataBase: new URL("https://orvaniaglobal.com"),
  title: { default: "ORVANIA Publishing — Stories Beyond Pages", template: "%s | ORVANIA Publishing" },
  description: "A connected publishing and storytelling home for authors and readers.",
  openGraph: { title: "ORVANIA Publishing", description: "Stories beyond pages.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteShell>{children}</SiteShell></body></html>;
}
