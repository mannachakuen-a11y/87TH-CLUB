import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/courier-prime/400.css";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "THE 87TH CLUB — LIFE IS ART.", template: "%s — THE 87TH CLUB" },
  description: "THE 87TH CLUB. Streetwear, art and culture. Life is art. You are the artist. Make something beautiful of it.",
  openGraph: { siteName: "THE 87TH CLUB", type: "website", images: ["/brand/87th-club-logo.svg"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:bg-ink focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
