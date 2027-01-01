# Color tokens

Components consume semantic tokens only. Never write raw hex, `rgb()`, or `oklch()` values inside component rules (except host-site feed mocks, shader constants, and `#84a6ff` for Turing 4B benchmark bars).

## Website tokens (`website/src/styles/tokens.css`)

These are the exact CSS custom properties defined on `:root` in [tokens.css](../../website/src/styles/tokens.css). Nothing else exists on the website. Do NOT write `--canvas`, `--well`, or `--ink` in `website/` CSS because those belong to the extension target layer and resolve to empty values on the website.

| Token | Value | Role |
| --- | --- | --- |
| `--d-bg` | `oklch(0.165 0.006 265)` | Page ground (`#0d0e11` theme-color), sticky header, recessed tracks |
| `--d-well` | `oklch(0.19 0.006 265)` | Tab strip wells, segmented trays, badge lab card |
| `--d-control` | `oklch(0.235 0.006 265)` | Secondary buttons, tooltip panels, table headers, highlighted rows |
| `--d-hover` | `oklch(0.28 0.006 265)` | Hovered neutral controls (`@media (hover: hover)` only) |
| `--d-ring-soft` | `oklch(1 0 0 / 0.055)` | Subtle section dividers, header bottom border, tray rings |
| `--d-ring` | `oklch(1 0 0 / 0.085)` | Spec row rules, card borders, footer column dividers |
| `--d-ring-strong` | `oklch(1 0 0 / 0.16)` | Entry hairlines, table borders, interactive outlines, switches |
| `--d-ring-active` | `oklch(1 0 0 / 0.28)` | Link underlines, crosshair ticks, active edges |
| `--d-text` | `oklch(0.967 0.003 265)` | Primary text, primary button fill, focus rings, active labels, bare Grain mark |
| `--d-ink` | `oklch(0.17 0.006 265)` | Dark text on light fills |
| `--d-sub` | `oklch(0.74 0.006 265)` | Body copy, descriptions, table cells, secondary links |
| `--d-dim` | `oklch(0.69 0.006 265)` | Captions, axis ticks, inactive tab labels, table metadata |
| `--d-muted` | `oklch(0.56 0.006 265)` | Chart leader lines only; never body text |
| `--signature` | `#75022c` | App icon tile (favicons, store icons, 16px chart rows), Seraph lamp, active pill fill, nav underline, `::selection` |
| `--signature-bright` | `oklch(0.64 0.175 10)` | Turing 9B benchmark dither bars (luminous 10 deg crimson readable on `#121212`) |
| `--ai` / `--ai-light` | `#f26d6b` / `#c62c36` | AI verdict only (dark / light surface) |
| `--ed` / `--ed-light` | `#efab42` / `#9b5800` | Assisted verdict only (dark / light surface) |
| `--hu` / `--hu-light` | `#34d399` / `#11765f` | Human verdict only (dark / light surface) |

Alpha overlays of pure white (`rgb(255 255 255 / 0.045)` to `0.06`) are allowed for empty chart tracks because chroma remains `0`.

## Which website token do I use?

```text
What are you coloring on website/?
 ├── A detection verdict or score bar?
 │    ├── Dark surface  -> --ai, --ed, --hu
 │    └── Light surface -> --ai-light, --ed-light, --hu-light
 ├── Brand room element (active pill, nav line, selection, Grain tile)?
 │    └── --signature with --d-text on top
 ├── Benchmark chart series?
 │    ├── Turing 4B -> #84a6ff (benchmarks.css only)
 │    ├── Turing 9B -> --signature-bright
 │    └── Other     -> #8a8a8a (benchmarks.css only)
 ├── Text or icon?
 │    ├── Primary heading, link, active state -> --d-text
 │    ├── Lead, paragraph, table cell         -> --d-sub
 │    └── Caption, axis tick, inactive tab    -> --d-dim
 ├── Border or divider?
 │    ├── Decorative hairline  -> --d-ring-soft or --d-ring
 │    ├── Table, box, control  -> --d-ring-strong
 │    └── Underline, tick mark -> --d-ring-active
 └── Surface background?
      ├── Page ground             -> --d-bg
      ├── Segmented tray / well   -> --d-well
      ├── Button / tooltip / head -> --d-control
      └── Hovered control         -> --d-hover
```

## Contrast constraints (computed from sRGB hex, never estimated)

- **Red cannot carry text or thin strokes on dark.** `#75022c` on `#0b0b0b` measures `1.69:1` (APCA Lc `8`). Use `--signature` as a solid field behind `--d-text` (`10.41:1`, Lc `90`), never as text color on dark grounds.
- **Verdicts never sit on `--signature`.** `--ai` on `#75022c` drops to `3.98:1` (Lc `38`). Place badges on `--d-well`, `--d-bg`, or host feed cards.
- **Preserved verdict minimums:** dark verdicts pass `>= 6.35:1` on dark wells (`--ai` `6.35:1`, `--ed` `9.36:1`, `--hu` `9.66:1`). Light verdicts pass `>= 5.07:1` on Hacker News `#f6f6ef` and `>= 5.51:1` on white.
- **Focus rings are always neutral.** Use `2px solid` `--d-text` (or `rgb(244 244 246 / 0.85)`). Never put `--signature`, `--ai`, `--ed`, `--hu`, or `currentColor` on `:focus-visible`.

```css
/* Correct: semantic website tokens, neutral focus ring */
.panel { background: var(--d-control); border: 1px solid var(--d-ring-strong); color: var(--d-text); }
.panel:focus-visible { outline: 2px solid var(--d-text); outline-offset: 2px; }

/* Incorrect: raw hex, non-existent website token, and brand color on focus */
.panel { background: #1e1e1e; color: var(--ink); }
.panel:focus-visible { outline: 2px solid var(--signature); }
```

## Extension target tokens (`extension/` migration)

`extension/popup.html`, `extension/popup.js`, and `extension/result.js` already use the locked cool `hue 265` slate ramp (`0.006 265`), matching the website verbatim. When migrating `extension/` to the Instrument token names, keep the cool `hue 265` values and delete `--acc`:

| Current extension token | Target token | Exact value |
| --- | --- | --- |
| `--d-bg`, `--d-ink` | `--canvas` | `oklch(0.165 0.006 265)` (`#0d0e11`) |
| `--d-well` | `--well` | `oklch(0.19 0.006 265)` (`#131418`) |
| `--d-control` | `--control` | `oklch(0.235 0.006 265)` (`#1d1e23`) |
| `--d-hover` | `--hover` | `oklch(0.28 0.006 265)` (`#28292f`) |
| `--d-ring`, `--d-ring-soft` | `--border` | `oklch(1 0 0 / 0.085)` |
| `--d-ring-strong`, `--d-ring-active` | `--border-strong` | `oklch(1 0 0 / 0.16)` |
| `--d-text`, `--acc` (UI chrome) | `--ink` | `oklch(0.967 0.003 265)` (`#f4f4f6`) |
| `--d-sub` | `--ink-2` | `oklch(0.74 0.006 265)` (`#a9abb2`) |
| `--d-dim`, `--d-muted` | `--ink-dim` | `oklch(0.69 0.006 265)` (`#9a9ca3`) |
| (new signature) | `--signature` / `--signature-ink` | `oklch(0.360 0.142 10)` / `oklch(0.967 0.003 265)` |
