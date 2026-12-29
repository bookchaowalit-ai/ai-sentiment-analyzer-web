# Design direction — Tone Lab

## Identity (2026-12-11, round 2): litmus lab

**One line:** a bright lab bench: white graph-paper page, ink type, and each reading done like a litmus test.

Round 1 (charcoal bench with a spectrum strip under the header) looked like chat-playground and polyglot: dark page,
multicolour strip, dark cards. Round 2 makes the light bench the default look (the charcoal bench stays as the dark scheme) and
turns the colour strip into a thin ruler line; otherwise the red → grey → green scale appears only where it measures
something (the tone bar, the word marks) and in the small litmus-strip logo. Model Bench stays the one dark site of the three; polyglot is a daylight stadium.

The page uses the shared App shell pieces (`app/app-shell.css`, kept byte for byte); the look is the token
overrides and `.tl-*` rules at the end of `app/globals.css`. Light is the white bench; visitors who prefer dark
(`prefers-color-scheme: dark`) get the charcoal bench: the same layout and signature on the round 1 palette.

## Type

The site's own copies (`public/fonts`, `app/fonts.css`, `app/fonts.ts`): **Instrument Serif** (regular and italic) for the brand, the page title (first line
italic) and section titles; **Instrument Sans** for text; **Space Mono** for scores, counts, the eyebrow, pills,
buttons, chips, links and the tone-bar scale.

## Palette (WCAG contrast)

- Page `#f7f9fa` with a 24px graph-paper grid `#e6ebef`; cards white with a 1.5px ink edge and a hard 4px ink shadow.
- Ink text `#14171b`: 17.0 on the page, 18.0 on white. Muted `#4b535a`: 7.4 / 7.8 (6.8 on the grey tint, 6.5 on a grid line).
- Links and focus ring, litmus blue `#1f4fae`: 7.5 on white, 7.1 on the page. Button: ink with white text, 18.0.
- Pills: positive `#1b6b3c` on `#e2f3e8` 5.7, negative `#a3271c` on `#fbe6e3` 6.1, neutral `#4d545b` on `#eceff1` 6.7.
- Marked words keep ink text on a tint: 15.6 / 15.0 / 15.6; the line style (solid, wavy, dotted) carries the meaning.
- Field edges `#737b83`: 4.3 on white.
- Spectrum, seven steps for the word weights −3 … +3, dark enough for white: `#c0392b`, `#d0604f`, `#c08d84`,
  `#8a9097`, `#7fae8f`, `#3f9663`, `#1e7a44` (ends 5.4 on white, middle grey 3.2; never the only cue).
- Dark scheme (charcoal bench): page `#1a1c1e`, grid `#212427`, cards `#232629`; text `#eef0ec` 14.9 / 13.3; muted
  `#a6abab` 7.4 / 6.5; links and focus amber `#ffd27a` 12.0 / 10.7; button `#eef0ec` with `#1a1c1e` text 14.9;
  pills 6.7 / 6.7 / 7.8; spectrum `#ff6b5e`, `#e98778`, `#c4a29b`, `#9aa0a6`, `#8fbf9f`, `#6fcb93`, `#4fd08a`.

## Signature

- **Litmus-strip logo:** before the serif-italic name, a small paper strip with its seven test pads (CSS).
- **Ruler under the header:** the red-grey-green brand line (the seven-step spectrum, 3px) with small ink ticks
  hanging from it and long ticks that divide it into six (−3 … +3).
- **pH chart tone bar:** the tone bar is seven separate pads, the neutral band boxed in ink, an ink needle at the
  score. The reading card wears a thick top edge in the colour of its label (red, grey or green; `:has()`).
- **Specimen cards:** square, ink-edged, with a hard offset shadow like slides on the bench.
- **Footer:** the foot of a notebook page: ink double rule, mono links, and the litmus strip lying flat at the end
  (hidden on phones).

## Interaction and states

The textarea updates a local character count. Read tone runs `lib/sentiment.ts` (lexicon + negation +
intensifiers + contrast) in the browser. The reading shows the label, score, per-word score, a tone bar, the text
with counted words marked, and every counted word with its weight; no confidence percentage, because the heuristic
has none. Editing the text clears the stale result.

## Responsive rules

One column of 760px at most: the input first, the reading after it. Sample chips wrap; tap targets stay 44px.
