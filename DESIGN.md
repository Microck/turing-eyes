# Turing Eyes design system

Turing Eyes is a darkroom instrument: `#75022c` (Rig for Red) marks the brand, cool `hue 265` slate holds every surface and control across both website and extension, and the three preserved verdict colors stay strictly on detection readings. The website (`website/`) runs on `oklch(0.165 0.006 265)` (`#0d0e11`) with `Plus Jakarta Sans` and `Azeret Mono` (`--d-*` tokens). The browser extension (`extension/`) already shares this cool `hue 265` ramp and is scheduled to migrate its type stack to `Familjen Grotesk` and `Commit Mono`.

## Load-bearing token rule

Components and stylesheets use semantic CSS tokens only. A raw hex, `rgb()`, or `oklch()` literal inside a component is a bug.

Only four places may contain raw color values:

1. Token declarations in [tokens.css](website/src/styles/tokens.css) (and extension root styles).
2. Host-site feed replicas (`.feed-*`, `.native-*`) in [app.css](website/src/styles/app.css), which mirror third-party platforms.
3. Integer RGB ink constants in [BayerPageGraphics.tsx](website/src/components/BayerPageGraphics.tsx).
4. Chart series accent `#84a6ff` for Turing 4B bars in [benchmarks.css](website/src/styles/benchmarks.css).

Use the exact token layer for the package you are editing:

- `website/` defines `--d-bg`, `--d-well`, `--d-control`, `--d-hover`, `--d-ring*`, `--d-text`, `--d-sub`, `--d-dim`, `--d-muted`, `--signature`, `--signature-bright`, and `--ai`/`--ed`/`--hu` (`-light`). It does NOT define `--canvas` or `--ink`.
- `extension/` migrates to `--canvas`, `--well`, `--control`, `--hover`, `--border`, `--border-strong`, `--ink`, `--ink-2`, `--ink-dim`, `--signature`, and `--ai`/`--ed`/`--hu` (`-light`).

## Core laws

1. **Red marks the brand, never a reading.** Use `--signature` (`#75022c`) on app tiles (favicons, store icons, 16px benchmark rows), Seraph plates, active segmented pills, navigation underlines, and `::selection`. Keep lockups (`BrandLockup`), popup headers, and context-menu rows on the bare white Grain mark (`currentColor`). Never use `--signature` on badges, switches, focus rings, the top dot horizon, or dark-ground text (`1.69:1` fails contrast).
2. **A verdict color means a verdict.** Reserve `--ai`, `--ed`, `--hu` (and `-light` forms) for detection badges, gauges, and score breakdowns. Use neutral tokens for focus rings, links, buttons, and loading states so readers never confuse UI state with a verdict.
3. **Every neutral stays on cool `hue 265` slate (`C <= 0.006`) or `C = 0`.** Warm, brown, or off-hue grays and `#950702` are lint errors because any warm tint clashes with `#75022c`.
4. **Every verdict carries its word or glyph.** Color never stands alone because light AI and light Assisted collapse to `0.029` OKLab distance in deuteranopia.
5. **No serif, slab-foot, or barred-capital-I on UI words.** Never set prose or verdict names in `--font-mono` because monospace bars the `I` in `AI`. Only the Substack and Medium editorial replicas (`.sub-title`, `.sub-body`, `.med-body`) may load a serif.
6. **Contiguous 2px Bayer cells, bloom behind data only.** Every dithered surface (UI bars, plates, top horizon, section seams, and OG cards) uses contiguous 2px cells (`shape-rendering="crispEdges"`, `image-rendering: pixelated`) with no dead-space gaps between cells. Compact data elements (bars, gauges, traces, histograms, `BayerPlate`) use `BAYER_4X4`; atmospheric gradients (`BayerHorizon`, OG share cards) use an 8x8 Bayer matrix (64 steps), bleed past frame edges, and taper outer opacity smoothly into `--d-bg`. Never use >= 4px spaced squares, unfeathered enclosed rings, or blur on Bayer cells, `BayerPlate`, or `BayerHorizon`. Readable text never sits over dense dither.
7. **Zero clutter and zero flicker.** Never add eyebrow labels above headings, trailing link arrows, `transition: all`, `infinite` animations, or fade-to-blank tab swaps.

## Verification

```bash
node scripts/design-lint.mjs           # audit report across extension and website
node scripts/design-lint.mjs --strict  # exit 1 on any error (CI gate)
node scripts/design-lint.mjs --json    # machine-readable findings
```

## Topic docs

Load only the files needed for your task:

| File | Covers |
| --- | --- |
| [docs/design/tokens.md](docs/design/tokens.md) | Live website tokens, extension target tokens, role decision trees, contrast tables |
| [docs/design/typography.md](docs/design/typography.md) | Website vs extension type stacks, serif ban, size floors, rem/px units, wrapping |
| [docs/design/layout-components.md](docs/design/layout-components.md) | `SiteLayout`, `PageHero`, `FactStrip`, `Dossier`, `DossierEntry`, `SpecRows`, buttons, `TableScroll` |
| [docs/design/interactive-components.md](docs/design/interactive-components.md) | `SegmentIndicator`, `ExtensionSwitch`, `TuringBadge`, `BreakdownPopover`, brand icons, benchmark charts |
| [docs/design/dither-and-plates.md](docs/design/dither-and-plates.md) | 2px Bayer 4x4 bars, `BayerHorizon`, `BayerPlate`, alpha-void shader, Grain mark |
| [docs/design/motion.md](docs/design/motion.md) | Curves, durations, WAAPI pills, rAF gauges, tooltips, view transitions, reduced motion |
| [docs/design/lint.md](docs/design/lint.md) | All 19 `design-lint.mjs` rule IDs, manual review checklist, extension migration steps |
| [COPYWRITING.md](COPYWRITING.md) | Voice, density caps, canonical terminology, and clean-copy rules |
