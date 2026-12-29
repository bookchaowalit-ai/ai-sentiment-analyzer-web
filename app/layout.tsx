import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif, Space_Mono } from "next/font/google";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";
import "./globals.css";

// The font variables sit on <html>: the App shell tokens live on :root and read them from there.
// Litmus-lab type (see DESIGN.md): Instrument Serif for the brand and titles, Instrument Sans for text,
// Space Mono for scores and counts.
const serif = Instrument_Serif({ variable: "--font-tl-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const sans = Instrument_Sans({ variable: "--font-tl-sans", subsets: ["latin"], display: "swap" });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"], display: "swap" });

const description = "Read the tone of a sentence with a transparent word list that runs in your browser. Every counted word is shown; it is a heuristic, not a trained model.";

export const metadata: Metadata = {
  title: "Tone Lab | Bookchaowalit",
  description,
  keywords: ["sentiment analyzer", "lexicon", "bookchaowalit"],
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", url: "/", title: "Tone Lab | Bookchaowalit", description, siteName: "Bookchaowalit", ...SOCIAL_CARD.openGraph },
  twitter: SOCIAL_CARD.twitter,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${spaceMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
