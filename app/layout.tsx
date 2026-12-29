import type { Metadata } from "next";
import { instrumentSerif, instrumentSans, spaceMono, preloadFonts } from "./fonts";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";
import "./globals.css";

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
  preloadFonts(instrumentSerif, instrumentSans, spaceMono);
  return (
    <html lang="en" className={`${instrumentSerif.variable} ${instrumentSans.variable} ${spaceMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
