# Typography

Turing Eyes separates readable words from tabular readings. Every word uses a sans-serif with a plain capital `I`. Monospace sets numbers, units, and technical tokens only.

## Approved stacks by package

Nothing outside these lists is allowed. `scripts/design-lint.mjs` fails on unapproved families.

### Website (`website/src/styles/tokens.css`)

| Token / role | Family | Allowed scope |
| --- | --- | --- |
| `--font-ui` | `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | All website headings, body copy, navigation, buttons, labels |
| `--font-mono` | `"Azeret Mono", ui-monospace, SFMono-Regular, Menlo, monospace` | `.data`, `<code>`, `.mode-btn`, `.rank-score`, `.rank-scale`, chart ticks |
| Host feed mocks only | `Inter`, `Roboto`, `Reddit Sans` | Inside `.feed-*` and `.native-*` replicas in `app.css` only |
| Substack & Medium mocks only | `"Source Serif 4", Charter, Georgia, serif` | `.sub-title`, `.sub-body`, and `.med-body` in `app.css` only; never anywhere else |

### Extension target (`brand/fonts/woff2/`)

| Token | File | Bytes | Weights | Use |
| --- | --- | --- | --- | --- |
| `--font-ui` | `familjen-grotesk-latin.woff2` | `18,428` | `400` to `700` | Every word in popup, panel, and badge stamps |
| `--font-mono` | `commit-mono-latin.woff2` | `15,964` | `500`, `600` | Numbers, percentages, latencies, code only |

When migrating the extension from `Plus Jakarta Sans` to `Familjen Grotesk`, increase each size by `1px` because Familjen's cap height is `13%` shorter (`12px` Familjen matches `11px` Jakarta width within `3%`).

## Why serifs and mono-on-words are banned

`AI` is the most repeated word in the product. Monospace faces widen `I` with horizontal bars to fill their cell, and serifs add slab feet. Both distort `AI` and slow scanning. Reserve `--font-mono` for numeric readings, scales, and short parameter switches (`.mode-btn`, such as `Custom 70%` or `Full (BF16)`); use `--font-ui` (`.demo-tab`, `.platform-tab`) for prose and word labels.

```css
/* Correct: sans for words, mono for readings */
.rank-name  { font-family: var(--font-ui); font-size: 0.8125rem; line-height: 1.3; }
.rank-score { font-family: var(--font-mono); font-size: 0.75rem; font-variant-numeric: tabular-nums; }

/* Incorrect: sets words in mono (bars the I in "AI") and uses px line-height */
.rank-name  { font-family: var(--font-mono); font-size: 13px; line-height: 18px; }
```

## Website type scale (`app.css` and `pages.css`)

Use these existing classes rather than inventing new heading sizes:

| Class / role | Size | Weight | Line height | Tracking | Notes |
| --- | --- | --- | --- | --- | --- |
| `.hero-title` | `clamp(2.25rem, 3.85vw, 3.15rem)` | `600` | `1.08` | `-0.032em` | Home H1 only |
| `.display` | `clamp(2rem, 4vw, 3.25rem)` | `600` | `1.15` | `-0.03em` | Subpage `PageHero` H1, `max-width: 28ch` |
| `.heading` | `clamp(1.75rem, 3vw, 2.5rem)` | `600` | `1.15` | `-0.03em` | Major section H2 |
| `.title` | `clamp(1.375rem, 2.2vw, 1.75rem)` | `600` | `1.15` | `-0.03em` | `DossierEntry` H2, suite H3 |
| `.lead` | `1.0625rem` (in `.page-hero`) | `400` | `1.55` | `0` | `color: var(--d-sub)`, `max-width: 60ch` |
| Body (`html`) | `1rem` (`16px`) | `400` | `1.55` | `0` | Cap prose columns at `60ch` to `64ch` |
| `.data` / `.entry code` | `0.9375rem` | `500` | `1.5` | `-0.04em` | `--font-mono`, `--mono-tracking`, `tabular-nums` |
| `.mode-btn` / `.rank-score` | `0.71875rem` / `0.75rem` | `500` | `1.2` | `-0.04em` | `--font-mono`, `--mono-tracking`, `tabular-nums` |

## Which text role do I pick?

```text
What text are you setting?
 ├── Page title?
 │    ├── Home hero    -> <h1 className="hero-title">
 │    └── Subpage hero -> <PageHero title="..."> (renders <h1 className="display">)
 ├── Section heading?
 │    ├── Inside DossierEntry -> title prop (renders <h2 className="title">)
 │    └── Standalone band     -> <h2 className="heading">
 ├── Numeric value, unit, or threshold?
 │    └── <span className="data"> (or --font-mono with font-variant-numeric: tabular-nums)
 └── Prose?
      ├── 1-2 sentence hero intro -> <p className="lead">
      └── Everything else         -> plain <p> inside .entry-body or SpecRows
```

## Hard rules

1. **Units:** use `rem` in owned documents (`website/`, `extension/popup.html`) so browser font-size settings apply. Use `px` inside in-feed shadow DOM (`extension/result.js`) so host root sizes cannot distort badges (`TE-TYPE-006`).
2. **Minimum sizes:** never drop below `11px` (`0.6875rem`) anywhere, including SVG chart ticks. The `10px` in-feed badge stamp is the only exception (`TE-TYPE-007`). Keep website UI prose at `>= 0.875rem` (`14px`) unless inside compact data controls (`>= 0.71875rem`).
3. **Unitless line-height:** always write bare numbers (`1.15`, `1.4`, `1.55`). Never write `px`, `rem`, or `em` on `line-height` (`TE-TYPE-005`). Multi-line paragraphs require `>= 1.4`.
4. **Tracking in `em`:** never declare `letter-spacing` in `px` (`TE-LAYOUT-002`).
5. **No weight shift on hover or selection:** changing `font-weight` on hover shifts adjacent text. Keep weight fixed; indicate state with color or underline.
6. **Tabular figures:** set `font-variant-numeric: tabular-nums` on every counter, score, table column, and chart value so digits never jitter during updates.
7. **Wrapping:** apply `text-wrap: balance` to headings and `text-wrap: pretty` to paragraphs.
8. **Root-only smoothing:** set `-webkit-font-smoothing` and `-moz-osx-font-smoothing` once on `html` or `:host`, never on child selectors (`TE-TYPE-008`).
9. **Missing inequality glyphs:** bundled fonts omit `≤` and `≥`. Write `at least` and `at most`.
10. **No eyebrows:** never add tiny uppercase category tags or numbered labels above headings.
