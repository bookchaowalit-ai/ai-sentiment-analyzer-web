// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import RootLayout from "@/app/layout";
import { SAMPLE, SAMPLES } from "@/components/tone-bench";
import { analyze } from "@/lib/sentiment";

vi.mock("next/font/google", () => ({ Instrument_Serif: () => ({ variable: "font-serif" }), Instrument_Sans: () => ({ variable: "font-sans" }), Space_Mono: () => ({ variable: "font-mono" }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector(selector) as T | null;
const button = (text: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === text) as HTMLButtonElement | undefined;
const press = (el: Element) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
const type = (value: string) => {
  const area = $("textarea") as HTMLTextAreaElement;
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
    setter.call(area, value);
    area.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const submit = () => act(() => { ($("form") as HTMLFormElement).requestSubmit(); });

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Home />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Tone Lab on the App shell", () => {
  it("opens with the sample already read and honest method copy", () => {
    expect($("h1")?.textContent).toBe("Read the tone of a sentence");
    expect(($("textarea") as HTMLTextAreaElement).value).toBe(SAMPLE);
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Neutral");
    expect($(".tl-sample")?.textContent).toContain("Sample");
    expect($(".as-empty")).toBeNull();
    expect(host.textContent).toContain("heuristic, not a trained model");
    expect(host.textContent).toContain("Nothing you type is sent anywhere");
    expect([...host.querySelectorAll("#how-title + .as-list h3")].map((h) => h.textContent)).toEqual(["Word weights", "Negators", "Intensifiers", "Contrast"]);
    expect($(".as-skip")?.getAttribute("href")).toBe("#main");
    expect([...host.querySelectorAll(".as-foot a")].map((a) => a.getAttribute("href"))).toContain("https://github.com/bookchaowalit-ai/ai-sentiment-analyzer-web");
    expect($('.as-foot a[href="https://bookchaowalit.com/"]')).not.toBeNull();
    // No disabled control: the button stays readable and an empty submit explains itself.
    expect(host.querySelector("button:disabled")).toBeNull();
  });

  it("server-renders the sample reading so the first paint already shows a result", () => {
    const html = renderToString(<Home />);
    expect(html).toContain("Words that counted");
    expect(html).toContain("Sample");
    expect(html).not.toContain("Nothing read yet");
  });

  it("hydrates the server HTML with the same sample reading and no mismatch", () => {
    const html = renderToString(<Home />);
    const target = document.createElement("div");
    target.innerHTML = html;
    document.body.append(target);
    const onRecoverableError = vi.fn();
    let hydrated: Root | undefined;
    act(() => { hydrated = hydrateRoot(target, <Home />, { onRecoverableError }); });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(target.querySelector(".tl-reading-head > .as-pill")?.textContent).toBe("Neutral");
    expect(target.querySelector(".tl-sample")).not.toBeNull();
    act(() => hydrated?.unmount());
    target.remove();
  });

  it("reads a typed sentence and lists every word that counted", () => {
    type("I love this, it is really good");
    expect($(".as-composer-note")?.textContent).toBe("30 characters · stays in this browser");
    submit();
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Positive");
    expect($(".tl-reading")?.textContent).toContain("Words counted2 of 7");
    const rows = [...host.querySelectorAll(".tl-words .as-row")].map((row) => row.textContent);
    expect(rows).toEqual(["lovebase weight+3", "goodreally ×1.5+3"]);
    // Typing again drops the stale reading.
    type("I love this");
    expect($(".tl-reading")).toBeNull();
  });

  it("marks counted words in the text and places the tone marker on the bar", () => {
    type("This is terrible, but the help was great");
    submit();
    const marks = [...host.querySelectorAll(".tl-marked-text mark")];
    expect(marks.map((m) => [m.getAttribute("data-tone"), m.textContent])).toEqual([
      ["negative", "terrible (negative −1.5)"],
      ["positive", "great (positive +3)"],
    ]);
    expect(marks[0].getAttribute("title")).toBe("negative −1.5 (before “but” ×0.5)");
    expect($(".tl-marked-text")?.textContent).toBe("This is terrible (negative −1.5), but the help was great (positive +3)");
    const result = analyze("This is terrible, but the help was great");
    const track = $(".tl-bar-track");
    expect(track?.getAttribute("role")).toBe("img");
    expect(track?.getAttribute("aria-label")).toContain(`Positive, +${result.comparative} per word`);
    expect(($(".tl-bar-marker") as HTMLElement).style.left).toBe(`${50 + result.comparative * 50}%`);
  });

  it("shows negative and neutral readings without inventing evidence", () => {
    type("This is terrible");
    submit();
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Negative");
    expect($(".tl-words .as-pill")?.textContent).toBe("−3");
    type("The meeting is on Tuesday");
    submit();
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Neutral");
    expect(host.textContent).toContain("absence of evidence, not a verdict");
    expect($(".tl-words")).toBeNull();
  });

  it("explains an empty submit instead of disabling the button", () => {
    type("");
    submit();
    expect($(".as-empty")?.textContent).toContain("No words to read");
  });

  it("says the word list is English-only when the text has letters it cannot read", () => {
    type("ดีมาก");
    submit();
    expect($(".as-empty")?.textContent).toContain("No English words to read");
    expect($(".as-empty")?.textContent).toContain("Try the same idea as an English sentence");
    type("!!! ???");
    submit();
    expect($(".as-empty")?.textContent).toContain("No words to read");
  });

  it("typing replaces the sample and drops its label", () => {
    type("My own draft");
    expect($(".tl-sample")).toBeNull();
    expect(host.querySelector('.tl-chip[aria-pressed="true"]')).toBeNull();
    expect($(".as-empty")?.textContent).toContain("Choose Read tone to read your text.");
    expect(($("textarea") as HTMLTextAreaElement).value).toBe("My own draft");
    press(button("Clear")!);
    expect(button("Clear")).toBeUndefined();
  });

  it("each sample chip reads as its name says under the real analyzer", () => {
    const expected = {
      positive: { label: "positive", pill: "Positive" },
      negative: { label: "negative", pill: "Negative" },
      mixed: { label: "neutral", pill: "Neutral" },
    } as const;
    for (const key of Object.keys(SAMPLES) as (keyof typeof SAMPLES)[]) {
      expect(analyze(SAMPLES[key].text).label).toBe(expected[key].label);
      press(button(SAMPLES[key].label)!);
      expect(($("textarea") as HTMLTextAreaElement).value).toBe(SAMPLES[key].text);
      expect($(".tl-reading-head > .as-pill")?.textContent).toBe(expected[key].pill);
    }
  });

  it("sample chips fill the field, read it at once and mark the active one", () => {
    const chip = (label: string) => button(label)!;
    expect(chip("Mixed").getAttribute("aria-pressed")).toBe("true");
    press(chip("Negative"));
    expect(($("textarea") as HTMLTextAreaElement).value).toBe(SAMPLES.negative.text);
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Negative");
    expect($(".tl-words .as-pill")?.textContent).toBe("−3");
    expect(chip("Negative").getAttribute("aria-pressed")).toBe("true");
    expect(chip("Mixed").getAttribute("aria-pressed")).toBe("false");
    press(chip("Positive"));
    expect(($("textarea") as HTMLTextAreaElement).value).toBe(SAMPLES.positive.text);
    expect($(".tl-reading-head > .as-pill")?.textContent).toBe("Positive");
    expect(host.textContent).toContain("Sample");
    press(button("Clear")!);
    expect(($("textarea") as HTMLTextAreaElement).value).toBe("");
    expect(button("Clear")).toBeUndefined();
    expect($(".as-empty")?.textContent).toContain("Nothing read yet");
    expect(host.querySelector('.tl-chip[aria-pressed="true"]')).toBeNull();
  });
});

/** Import the metadata modules fresh with NEXT_PUBLIC_SITE_URL set (or unset) first. */
async function freshSiteModules(siteUrl: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
  const [{ metadata: meta }, { default: freshRobots }, { default: freshSitemap }] = await Promise.all([
    import("@/app/layout"),
    import("@/app/robots"),
    import("@/app/sitemap"),
  ]);
  return { meta, freshRobots, freshSitemap };
}

describe("layout and metadata", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("puts Instrument Serif, Instrument Sans and Space Mono on <html>", () => {
    const html = renderToString(<RootLayout><p>child</p></RootLayout>);
    expect(html).toContain('<html lang="en" class="font-serif font-sans font-mono">');
  });

  it("defaults to the site's own domain when NEXT_PUBLIC_SITE_URL is unset", async () => {
    const { meta, freshRobots, freshSitemap } = await freshSiteModules(undefined);
    expect(String(meta.metadataBase)).toBe("https://sentiment-analyzer.bookchaowalit.com/");
    expect(freshSitemap().map((entry) => entry.url)).toEqual(["https://sentiment-analyzer.bookchaowalit.com"]);
    expect(freshRobots().sitemap).toBe("https://sentiment-analyzer.bookchaowalit.com/sitemap.xml");
  });

  it("uses NEXT_PUBLIC_SITE_URL for metadata, sitemap and robots when it is set", async () => {
    const { meta, freshRobots, freshSitemap } = await freshSiteModules("https://preview.example.test");
    expect(String(meta.metadataBase)).toBe("https://preview.example.test/");
    expect(freshSitemap().map((entry) => entry.url)).toEqual(["https://preview.example.test"]);
    expect(freshRobots().sitemap).toBe("https://preview.example.test/sitemap.xml");
  });
});
