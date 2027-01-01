# Dither, Seraph plates, and Grain mark

Two ordered Bayer matrices drive every dithered surface across the product: `BAYER_4X4` (16 levels) for compact data readings and 33-tone Seraph plates, and `BAYER_8X8` (64 levels) for atmospheric background gradients (`BayerHorizon` and `1200x630` OG share cards).

```ts
const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
```

## Hard dither invariants (`TE-DITHER-001`)

1. **Contiguous `2px` cells everywhere:** every website surface, extension graphic, `BayerHorizon`, section seam, and `1200x630` OG share card renders contiguous `2x2` CSS pixel cells with zero dead-space gaps between adjacent cells. Never draw `>= 4px` blocks, spaced polka-dot grids (blank odd rows or columns), or `5px` OG plates.
2. **Atmospheric gradients require `BAYER_8X8`, edge bleed, and outer alpha taper:** large background dithers (`BayerHorizon`, OG cards) must use an 8x8 Bayer matrix (64 steps) so fades never band into horizontal stripes or polygonal rings, bleed off frame edges rather than forming enclosed floating ovals, and taper outer alpha smoothly toward `0` so outermost `2px` specks melt into `--d-bg`.
3. **Sharp cells, bloom behind Turing/active data only:** set `shape-rendering="crispEdges"` on Bayer SVGs and `image-rendering: pixelated` on canvases and images. Active single-reading data bars (gauges, traces, histograms, cutoff preview, latency bars) and Turing series on comparison charts (`Turing 4B`, `Turing 9B`, `Heimdall Eyes`) sit over a soft behind-layer phosphor bloom (`box-shadow` at `22%` to `38%` series alpha or a behind-layer blur rect); rival detector bars stay crisp unlit dither with zero glow so Turing readings stand out immediately. Never blur the Bayer cells themselves, `BayerPlate` sculptures, or `BayerHorizon`.
4. **Never place readable text over dense dither:** place text beside plates or on flat `--d-bg` / `--d-control`, and keep top-edge atmospheric horizons whisper-subtle (`<= 14%` alpha on the neutral side) behind header lockups.

## Data-bar Bayer masks (`BayerPageGraphics.tsx`)

Import masks from [BayerPageGraphics.tsx](../../website/src/components/BayerPageGraphics.tsx) rather than authoring inline data URIs:
- `BAR_MASK`: `58%` fill density (table bars, pricing plan art)
- `BAR_MASK_DENSE`: `78%` fill density (Turing 4B and Turing 9B ranked bars, Epoch summary, WebGPU latency bars)
- `BAR_MASK_SPARSE`: `38%` fill density (rival detectors in `Rankings`)

Every primary horizontal data bar is `16px` tall (`8px` inside compact source tables) with a solid `2px` end cap (`::after`) so readers can judge exact bar endpoints despite the dither pattern. In `Rankings`, series colors are `#84a6ff` (Turing 4B), `var(--signature-bright)` (Turing 9B), and `#8a8a8a` (other detectors).

## Ground grain, `BayerHorizon`, and OG share cards

- **Page grain (`app.css`):** `body::after` tiles a pre-baked `96x96` 2-bit indexed monochrome alpha PNG (`website/src/assets/grain.png`, `2.3 KB`, auto-inlined into CSS by Vite) with normal `source-over` compositing (`pointer-events: none`, `z-index: 10`), lifting `--d-bg` (`oklch(0.165 0.006 265)`) cleanly without warming or muting the cool slate hue. Never use live `<feTurbulence>` SVG filters or `mix-blend-mode: screen` on `body::after`.
- **`BayerHorizon` (`BayerPageGraphics.tsx` and `app.css`):** pure CSS `<div className="bayer-horizon" aria-hidden="true" />` (`180px` tall on every route) using a pre-baked `800x90` 4-bit indexed pure-white Bayer 8x8 PNG (`website/src/assets/horizon.png`, `491` bytes, auto-inlined into CSS at `1600px 180px` with `image-rendering: pixelated` for crisp contiguous `2x2` CSS pixel cells and 15-step tapered outer alpha). Keep `BayerHorizon` purely achromatic white (no dark-red dots and no `backdrop-filter` blur on `.site-header`) so the top band never shifts warm. Never attach pointer listeners or cursor-following blobs to `BayerHorizon`.
- **Section seam (`app.css`):** `.hero-section ~ section::after` uses an `8x8` contiguous `2px` Bayer 4x4 SVG tile (`shape-rendering="crispEdges"`) with radial edge fade, never a `16x16` spaced-dot tile.
- **OG share cards (`website/public/brand/turing-eyes.png` and `benchmarks.png`):** `1200x630` cards match the site's contiguous `2px` Bayer 8x8 top horizon (whisper-cool slate behind the bare white Grain lockup, subtle Rig for Red `#75022c` lift over the right visual) over `#0d0e11` + grain, with prose subtext in `--font-ui` rather than `--font-mono`.

## BayerPlate

Use `BayerPlate` ([BayerPageGraphics.tsx](../../website/src/components/BayerPageGraphics.tsx)) for sculptural Seraph artwork on dark `#121212` grounds. Never render plate `.webp` tone maps directly in an `<img>` (the built-in `<noscript>` fallback loads `*-preview.png` with `mix-blend-mode: lighten`).

Variants: `plate: PlateId` accepts `"seraph" | "heart" | "wheel" | "wings" | "measure"`. Nothing else exists. An unlisted plate ID is a bug, not an option. Optional `className?: string` (`"seraph"` on `/privacy/`, `"wings"` on Home `#requirements`).

| `plate` | Cells | Lamp `[x, y, r]` | Interactive | Current placement |
| --- | --- | --- | --- | --- |
| `"seraph"` | `370 x 208` | `[185, 95, 78]` | Red lamp follows fine pointer; parks on touch / reduced motion | `/manifesto/` movement 1 and `/privacy/` hero |
| `"heart"` | `240 x 300` | `[120, 129, 54.5]` | Fixed lamp | `/manifesto/` movement 2 and `/webgpu/` hero |
| `"wheel"` | `240 x 240` | `[120.4, 119.9, 23]` | Fixed lamp | `/manifesto/` movement 3 and `/benchmarks/` hero |
| `"wings"` | `590 x 295` | `EVERYWHERE` (all red) | Fixed; scales to `2px` cell at `>= 980px` | `/manifesto/` closing and Home `#requirements` |
| `"measure"` | `240 x 240` | `[120.3, 68.9, 16.8]` | Fixed lamp | `/pricing/` hero |

Shader and layout rules:
- **Alpha-transparent void:** both the WebGL2 fragment shader and 2D CPU fallback output transparent pixels (`vec4(0.0)`) when `ink == 0`, so plates float framelessly over `#121212` + grain without dark boxes.
- **Whole device pixels only:** `mountPlate` snaps `--cell` to whole device pixels and center-crops overflow; never CSS-scale a plate smoothly.
- **Limits:** max `1` plate per screen; hide `.page-hero .plate` at `<= 760px`; lazy-load via `IntersectionObserver` (`rootMargin: "600px"`).
- **Subject restraint:** the seraph's eyes stay covered. Never describe it as a judge or claim it knows authorship.

```tsx
// Correct (Benchmarks.tsx)
<PageHero title="AI detector benchmarks" plate={<BayerPlate plate="wheel" />}>...</PageHero>

// Incorrect - raw tone map image or invented plate ID
<img src="/brand/plates/03-wheel-of-eyes.webp" />
<BayerPlate plate="eye" />
```

## Grain mark (`03-grain.svg`, `grain-mark.svg`, and `app-mark.svg`)

Three horizontal bars cross a centered 32-unit circle on a 64-unit grid with a 4-unit margin (`8`-unit corner radius on the `#75022c` tile). Every bar edge lands on whole pixels at `16`, `32`, `48`, `64`, and `128px`.

- **Bare white mark (`AppMark` / `grain-mark.svg`) for UI lockups:** use bare `currentColor` Grain paths in `BrandLockup` (header `20px`, footer `28px`), popup header/onboarding (`20px`/`40px`, dimmed when paused), and context-menu rows (`16px`).
- **Burgundy `#75022c` tile (`app-mark.svg`, `extension/icons/icon-*.png`) and black off tile (`extension/icons/icon-off-*.png`) for standalone app slots:** use the `#75022c` tile for favicons, store icons, the `16px` detector row in `/benchmarks/`, and the browser toolbar icon while the local model is loaded or running (`loading`, `scanning`, `ready`). Switch the browser toolbar icon to the black `#0a0b0d` Grain tile (`icon-off-*.png`) whenever the model is off (`off`, startup before load, paused, idle unload, or error).
- **No padding inside the tile:** the 4-unit margin is built into the SVG; scaling it down blurs edges off the pixel grid.
- **Static flat ink only:** never add gradients, bevels, dither, rotation, animation, or pupil outlines, and never place the Grain mark inside a feed badge.
