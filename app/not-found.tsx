import Link from "next/link";
import { AppFoot, AppTop } from "@/components/app-shell";

const SOURCE_URL = "https://github.com/bookchaowalit-ai/ai-sentiment-analyzer-web";

// Not-found page keeps the same skip link and main landmark as the home page (ADR-0007 design floor).
export default function NotFound() {
  return (
    <div className="as">
      <a className="as-skip" href="#main">Skip to content</a>
      <AppTop name="Tone Lab" tagline="Sentiment from a word list" />
      <main id="main" tabIndex={-1} className="as-page">
        <div className="as-intro">
          <h1>Page not found</h1>
          <p>This page does not exist. <Link href="/">Back to the tone lab</Link></p>
        </div>
      </main>
      <AppFoot source={SOURCE_URL} />
    </div>
  );
}
