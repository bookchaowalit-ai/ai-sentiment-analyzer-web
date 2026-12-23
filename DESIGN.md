# Design direction — Tone Lab

## Identity (2026-12-11): mood spectrum

**One line:** an instrument on a charcoal bench, with the red → grey → green tone spectrum as the brand line.

The page uses the shared App shell pieces (`app/app-shell.css`, kept byte for byte); the look is the token
overrides and `.tl-*` rules at the end of `app/globals.css`. The page is charcoal in both colour schemes
(`color-scheme: dark`), so one set of colour pairs covers every visitor.

## Type

`next/font` in `app/layout.tsx`: **Space Grotesk** for text and headings (large, tight h1), **Space Mono** for
scores, counts, the eyebrow, pills and the tone-bar scale.

## Palette (WCAG contrast)

- Page `#1a1c1e`, panels `#232629`, rules `#3a3e42`.
- Text `#eef0ec`: 14.9 on the page, 13.3 on panels. Muted `#a6abab`: 7.4 / 6.5 (5.4 on the grey tint).
- Links and focus ring, amber `#ffd27a`: 12.0 on the page. Button `#eef0ec` with `#1a1c1e` text: 14.9.
- Pills: positive `#4fd08a` on `#163626` 6.7, negative `#ff8a7e` on `#3d1c1a` 6.7, neutral `#c9cdd0` on `#303438` 7.8.
- Marked words keep body text on a tint: 11.5 / 13.3 / 10.9; the line style (solid, wavy, dotted) carries the meaning.
- Field edges `#7d8387`: 4.5 on the page, 4.0 on panels.
- Spectrum, seven steps for the word weights −3 … +3: `#ff6b5e`, `#e98778`, `#c4a29b`, `#9aa0a6`, `#8fbf9f`,
  `#6fcb93`, `#4fd08a` (ends 5.4 and 7.8 on a panel; decorative, never the only cue).
- Windows contrast themes: the strip, panel edges and tone-bar marker use the system colours (CanvasText, Canvas).

## Signature

The **spectrum strip** under the header: six pixels of the seven-step spectrum that every page hangs from. The tone
bar and word marks (added 2026-12-11) wear the same steps, so the reading and the brand line agree, and the reading
card's left edge takes the colour of the label (red, grey or green; `:has()`, grey without it).

## Interaction and states

The textarea updates a local character count. Read tone runs `lib/sentiment.ts` (lexicon + negation +
intensifiers + contrast) in the browser. The reading shows the label, score, per-word score, a tone bar, the text
with counted words marked, and every counted word with its weight; no confidence percentage, because the heuristic
has none. Editing the text clears the stale result.

## Responsive rules

One column of 760px at most: the input first, the reading after it. Sample chips wrap; tap targets stay 44px.
