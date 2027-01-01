# Motion and interaction

Motion clarifies state changes without slowing down repeat actions or flashing blank frames. Keep extension high-frequency toggles at `0ms` and animate website transitions with composite properties (`transform`, `opacity`, `clip-path`) or paint-only color states.

## Curves (`tokens.css` and `app.css`)

| Token / curve | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Press states, `SegmentIndicator` glide, card/panel entrances, scan sweep, benchmark tooltips, `ExtensionSwitch` |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Symmetric state wipes |
| Navigation & disclosure curve | `cubic-bezier(0.22, 1, 0.36, 1)` | `@view-transition` nav underline, `<details>` chevron and content height, `draw-track` bar wipes |

Never use `ease-in` on UI transitions (feels sluggish at start) and never use `transition: all` (`TE-LAYOUT-002`). List transitioned properties by name.

## Exact durations and mechanisms

| Interaction | Duration | Mechanism | Source |
| --- | --- | --- | --- |
| Button / tab press (`:active`) | `150ms` | `transform: scale(0.96)` (`TE-UI-004`) | `app.css`, `benchmarks.css` |
| Hover color / fill change | `140ms` to `150ms` | Inside `@media (hover: hover)` only (`TE-UI-001`) | `app.css`, `benchmarks.css` |
| Segmented pill glide (`SegmentIndicator`) | `240ms` | WAAPI `translate(dx, dy) scale(sx, sy)` from live painted rect (`transform-origin: left top`) | `SegmentIndicator.tsx` |
| Feed / passage card swap | `200ms` | `post-enter` (`opacity 0.45 -> 1`, `translateY(6px -> 0)`); never fade to `0` first | `app.css` |
| Popover / mobile menu enter | `200ms` | `panel-enter` (`opacity 0.2 -> 1`, `translateY(-4px) scale(0.96) -> none`) | `app.css` |
| Score gauge & bar morph (`BreakdownPopover`) | `340ms` / `300ms` (`460ms` / `400ms` initial) | rAF `easeOutCubic` morphing directly from previous score (never flashes `0%`) | `BadgeAndBreakdown.tsx` |
| Selection scan sweep | `380ms` | `scan-sweep` (`translateX(-100%) -> 100%`) + `select-text` (`240ms`) | `app.css`, `CustomizeAndSelectionDemo.tsx` |
| Benchmark tooltip (`.rank-tip`) | `125ms` | `120ms` open delay, `90ms` close grace, `350ms` warm window (`0ms` instant adjacent switch), `transform-origin: top left`, `scale(0.97) -> 1` | `Charts.tsx`, `benchmarks.css` |
| Ranked bar reveal (`draw-track`) | `380ms` (`24ms` stagger, max 8) | One-shot `IntersectionObserver` (`clip-path: inset(0 100% 0 0) -> inset(0)`) | `Charts.tsx`, `benchmarks.css` |
| Cross-page navigation | `250ms` | `@view-transition`: stationary opaque root (`old` hidden, `new` none); only `current-page` nav underline moves | `app.css` |
| Home first-visit stagger (`.intro`) | `340ms` (`0`, `60ms`, `120ms`) | Once per session via `sessionStorage` (`turing-eyes-seen-intro`) | `App.tsx`, `app.css` |
| Seraph red lamp (`plate="seraph"`) | `~300ms` settle | Exponential rAF chase; stops requesting frames when within `0.5` cells | `BayerPageGraphics.tsx` |

## Which motion pattern do I pick?

```text
What is changing?
 ├── Switching between tabs or modes in a strip? -> Mount <SegmentIndicator /> + swap content immediately (no exit fade)
 ├── Updating a score gauge or horizontal bars?  -> Morph from previous value in place (never reset to 0)
 ├── Opening a tooltip in a grid of triggers?    -> 120ms open delay + 0ms instant switch while group is warm
 ├── Revealing charts on scroll?                 -> One-shot IntersectionObserver + clip-path draw-track (never replay)
 └── High-frequency extension control?           -> 0ms instant update
```

## Non-negotiable interaction gates

1. **Gate all hover rules:** wrap every `:hover` rule in `@media (hover: hover)` (or `@media (hover: hover) and (pointer: fine)`) so touch taps never stay stuck (`TE-UI-001`).
2. **Press scale is `0.96`:** never use `0.9`, `0.92`, or `0.98` on `:active` (`TE-UI-004`).
3. **No infinite CSS animations:** never ship pulses, shimmers, or CSS spinners (`TE-MOTION-001`).
4. **No `scale(0)` entrances:** start popovers and tooltips at `0.96` or `0.97` so surfaces appear crisp rather than cartoonish.
5. **Hit areas:** target `44px` on touch and `40px` on desktop by extending compact controls with `::before { content: ""; position: absolute; inset: ... }` (never under `24px` where neighbors touch).
6. **Scroll containment:** every scrolling overlay (panel, sheet, popover, drawer) sets `overscroll-behavior: contain` (`TE-UI-003`).
7. **Forced-colors edges:** any control drawn with `box-shadow: inset 0 0 0 1px ...` must also include `border: 1px solid transparent` or `outline: 1px solid transparent` (`TE-UI-002`).
8. **Reduced motion (`prefers-reduced-motion: reduce`):** disable transforms, `clip-path` wipes, WAAPI glides, rAF sweeps, smooth scroll, and Seraph pointer tracking. Keep instant state updates and opacity fades `<= 160ms`.

```css
/* Correct: gated hover, named transitions, canonical press scale */
.action { transition: background-color 150ms ease, transform 150ms var(--ease-out); }
.action:active { transform: scale(0.96); }
@media (hover: hover) and (pointer: fine) { .action:hover { background-color: var(--d-hover); } }

/* Incorrect: transition: all, ungated hover, wrong scale */
.action { transition: all 200ms ease-in; }
.action:hover { background: #2a2a2a; }
.action:active { transform: scale(0.9); }
```
