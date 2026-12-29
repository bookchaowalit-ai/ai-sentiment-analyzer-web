import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The class sets the --font-* variable.
// The font variable sits on <html>: the App shell tokens live on :root and read it from there.
export const instrumentSerif = {
  variable: "ff-tl-serif",
  preload: ["/fonts/instrument-serif-400-italic-latin.6ee678c3.woff2", "/fonts/instrument-serif-400-latin.60c06664.woff2"],
};

export const instrumentSans = {
  variable: "ff-tl-sans",
  preload: ["/fonts/instrument-sans-latin.6219bc4b.woff2"],
};

export const spaceMono = {
  variable: "ff-space-mono",
  preload: ["/fonts/space-mono-400-latin.e0c8e616.woff2", "/fonts/space-mono-700-latin.af7cf6d2.woff2"],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
