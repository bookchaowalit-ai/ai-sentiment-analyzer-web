"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Pill, type Tone } from "@/components/app-shell";
import { analyze, barPosition, BAR_LIMIT, NEUTRAL_BAND, segments, type Analysis, type Label } from "@/lib/sentiment";

/** Sample sentences offered as tap chips. Each one is read on the server and in the browser alike. */
export const SAMPLES = {
  positive: { label: "Positive", text: "The support team was helpful, and setting it up was really easy." },
  negative: { label: "Negative", text: "This update is terrible, slow and broken." },
  mixed: { label: "Mixed", text: "The app is fast, clear and easy, but the login is slow and the sync is buggy." },
} as const;
export const SAMPLE = SAMPLES.mixed.text;
type SampleKey = keyof typeof SAMPLES;
const SAMPLE_KEYS = Object.keys(SAMPLES) as SampleKey[];

const LABELS: Record<Exclude<Label, "empty">, { text: string; tone: Tone }> = {
  positive: { text: "Positive", tone: "green" },
  negative: { text: "Negative", tone: "red" },
  neutral: { text: "Neutral", tone: "grey" },
};

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0");

/** The interactive part of the page: the text field, the reading and the matched words. */
export function ToneBench() {
  // The first reading is the mixed sample, computed up front so the server HTML already shows a result.
  const [text, setText] = useState<string>(SAMPLE);
  const [sample, setSample] = useState<SampleKey | null>("mixed");
  const [result, setResult] = useState<Analysis | null>(() => analyze(SAMPLE));
  const field = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const countId = useId();

  const read = (value: string) => setResult(analyze(value));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    read(text);
  };
  const pickSample = (key: SampleKey) => {
    setText(SAMPLES[key].text);
    setSample(key);
    read(SAMPLES[key].text);
  };
  const clear = () => {
    setText("");
    setSample(null);
    setResult(null);
    field.current?.focus();
  };

  return (
    <div className="tl-bench">
      <form className="as-composer" onSubmit={submit} aria-label="Text to read">
        <label className="as-field" htmlFor={fieldId}>
          Text to read
          <textarea
            id={fieldId}
            ref={field}
            value={text}
            rows={4}
            aria-describedby={countId}
            onChange={(event) => { setText(event.target.value); setSample(null); setResult(null); }}
            placeholder="Paste or type a sentence, for example a review or a support reply."
          />
        </label>
        {/* Tap chips fill the field and read it at once; they replace whatever is in the field. */}
        <div className="tl-samples" role="group" aria-label="Try a sample">
          <span className="tl-samples-label" aria-hidden="true">Try a sample</span>
          {SAMPLE_KEYS.map((key) => (
            <button key={key} type="button" className="tl-chip" aria-pressed={sample === key} onClick={() => pickSample(key)}>
              {SAMPLES[key].label}
            </button>
          ))}
        </div>
        <div className="as-composer-foot">
          <p id={countId} className="as-composer-note"><span className="tl-count">{text.length}</span> characters · stays in this browser</p>
          <div className="as-composer-actions">
            {text ? <button type="button" className="as-plain" onClick={clear}>Clear</button> : null}
            <button type="submit" className="as-button">Read tone</button>
          </div>
        </div>
      </form>

      <section aria-labelledby="reading-title" aria-live="polite">
        <h2 id="reading-title" className="as-sr">Reading</h2>
        <Reading result={result} text={text} isSample={sample !== null} />
      </section>
    </div>
  );
}

/** Negative-to-positive bar with a marker at the per-word score, the number the label comes from. */
function ToneBar({ comparative, label }: { comparative: number; label: string }) {
  const band = (NEUTRAL_BAND / BAR_LIMIT) * 50;
  return (
    <div className="tl-bar">
      <div
        className="tl-bar-track"
        role="img"
        aria-label={`Tone bar: ${label}, ${signed(comparative)} per word, on a scale from −1 (negative) through 0 (neutral) to +1 (positive).`}
      >
        <span className="tl-bar-neutral" style={{ left: `${50 - band}%`, width: `${2 * band}%` }} />
        <span className="tl-bar-marker" style={{ left: `${barPosition(comparative)}%` }} />
      </div>
      <div className="tl-bar-scale" aria-hidden="true"><span>Negative</span><span>Neutral</span><span>Positive</span></div>
    </div>
  );
}

const toneOf = (value: number) => (value > 0 ? "positive" : value < 0 ? "negative" : "neutral");

/** The analysed text with each counted word marked: colour, a line style and a spoken label, so colour is never the only cue. */
function MarkedText({ text, result }: { text: string; result: Analysis }) {
  const pieces = segments(text, result);
  if (!pieces) return null;
  return (
    <div className="tl-marked">
      <p className="tl-marked-text">
        {pieces.map((piece, index) => piece.value === undefined ? piece.text : (
          <mark key={index} className="tl-mark" data-tone={toneOf(piece.value)} title={`${toneOf(piece.value)} ${signed(piece.value)}${piece.note ? ` (${piece.note})` : ""}`}>
            {piece.text}<span className="as-sr"> ({toneOf(piece.value)} {signed(piece.value)})</span>
          </mark>
        ))}
      </p>
      <p className="tl-marked-key">
        <span className="tl-mark" data-tone="positive">Solid underline</span> counted as positive · <span className="tl-mark" data-tone="negative">wavy underline</span> counted as negative
      </p>
    </div>
  );
}

/** True when the text has letters, just none the a–z word list can read (Thai, Cyrillic, accented-only…). */
const hasOtherLetters = (text: string) => /\p{L}/u.test(text);

function Reading({ result, text, isSample }: { result: Analysis | null; text: string; isSample: boolean }) {
  if (result === null) {
    return <div className="as-list as-empty"><strong>Nothing read yet</strong>{text.trim() ? "Choose Read tone to read your text." : "Type or paste a sentence and choose Read tone, or pick a sample below."}</div>;
  }
  if (result.label === "empty" && hasOtherLetters(text)) {
    return <div className="as-list as-empty"><strong>No English words to read</strong>The word list only covers English words written in a–z, so this text has nothing it can score. Try the same idea as an English sentence.</div>;
  }
  if (result.label === "empty") {
    return <div className="as-list as-empty"><strong>No words to read</strong>The text has no letters or numbers in it. Add a sentence and try again.</div>;
  }
  const label = LABELS[result.label];
  return (
    <div className="as-run">
      <div className="tl-reading">
        <div className="tl-reading-head">
          <h3 className="as-sr">Tone</h3>
          {isSample ? <span className="tl-sample"><Pill tone="outline">Sample</Pill> Type your own text to replace it.</span> : null}
          <Pill tone={label.tone}>{label.text}</Pill>
          <span className="tl-count">Score {signed(result.score)}</span>
        </div>
        <dl className="tl-facts">
          <div><dt>Per word</dt><dd>{signed(result.comparative)}</dd></div>
          <div><dt>Words counted</dt><dd>{result.contributions.length} of {result.tokens}</dd></div>
          <div><dt>Method</dt><dd>Word list, not a model</dd></div>
        </dl>
        <ToneBar comparative={result.comparative} label={label.text} />
        <p>{result.label === "neutral" && result.contributions.length === 0
          ? "No word in this text is in the word list, so it reads as neutral. That is an absence of evidence, not a verdict."
          : "A hint, not a verdict: the label comes from the score per word, and anything between −0.05 and +0.05 reads as neutral."}</p>
      </div>
      {result.contributions.length > 0 ? (
        <div>
          <h3 className="as-section-title">Words that counted</h3>
          <MarkedText text={text} result={result} />
          <ul className="as-list tl-words">
            {result.contributions.map((item, index) => (
              <li key={`${item.word}-${index}`} className="as-row">
                <div>
                  <h4 className="tl-word">{item.word}</h4>
                  <p>{item.note ? item.note : "base weight"}</p>
                </div>
                <Pill tone={item.value > 0 ? "green" : item.value < 0 ? "red" : "grey"}>{signed(item.value)}</Pill>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
