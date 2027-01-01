# Interactive, brand, and chart components

All components below are **named exports** from their listed file under `website/src/components/`. An unlisted variant is a bug, not an option.

## SegmentIndicator

Use inside the active `<button>` of any segmented control or tab strip (`.mode-toggle`, `.demo-platform-tabs`, `.platform-picker`, `.toolbar-state-bar`, `.selection-switcher`, `.te-seg`, all styled globally in `app.css`). Use `.mode-toggle` + `.mode-btn` (`--font-mono`) for numeric/format toggles (`Full (BF16)`, `INT4 / INT8`, `Custom 70%`) and `.demo-platform-tabs` + `.demo-tab` (`--font-ui`) for word labels. Use `ExtensionSwitch` for binary on/off preferences.

Props ([SegmentIndicator.tsx](../../website/src/components/SegmentIndicator.tsx)): `small?: boolean`. Default is `false` (`5px` radius for `30px` to `32px` controls). Set `small` (`4px` radius) only inside `24px` `.te-seg` controls. Nothing else exists.

Wrap the button label in `<span className="seg-content">` so text renders above the `z-index: 0` indicator. The parent button must have `position: relative` and its strip container must wrap all sibling buttons directly (the indicator reads `parentElement.parentElement`).

```tsx
// Correct (Charts.tsx)
import { SegmentIndicator } from "./SegmentIndicator";
<div className="mode-toggle rank-precision" role="group" aria-label="Turing model precision">
  <button type="button" className="mode-btn is-active" aria-pressed={true} onClick={onSelect}>
    <SegmentIndicator />
    <span className="seg-content">Full (BF16)</span>
  </button>
</div>

// Incorrect - missing .seg-content (text hides behind pill) and invented size prop
<button className="mode-btn"><SegmentIndicator size="lg" />Full (BF16)</button>
```

## ExtensionSwitch

Use for binary on/off toggles. Renders `<button type="button" role="switch">` (`32x18px` pill with `::before` hit area `inset: -12px -7px`, never clip its parent with `overflow: hidden`). Use a `.mode-toggle` + `SegmentIndicator` strip when choosing between 2 or more named modes (`Automatic` vs `Custom`, `Full (BF16)` vs `INT4 / INT8`).

Props ([ToolbarDemo.tsx](../../website/src/components/ToolbarDemo.tsx)): `checked: boolean`, `onChange: (next: boolean) => void`, `ariaLabel: string`, `id?: string`, `disabled?: boolean` (default `false`). Nothing else exists.

```tsx
// Correct (CustomizeAndSelectionDemo.tsx)
<ExtensionSwitch id="lab-show-scores" checked={anyScoreShown} onChange={handleToggleAllScores} ariaLabel="Show score on badges" />

// Incorrect - native checkbox or invented color prop
<ExtensionSwitch checked={on} color="red" onChange={setOn} ariaLabel="Toggle" />
```

## TuringBadge and BreakdownPopover

Use `TuringBadge` and `BreakdownPopover` ([BadgeAndBreakdown.tsx](../../website/src/components/BadgeAndBreakdown.tsx)) to render real extension verdict badges and 30-segment Bayer gauge breakdowns through `window.feedLens.display`. Never build static HTML badge fakes on the website.

Props on `TuringBadge`: `category: "ai" | "assisted" | "human"`, `prefs: BadgePreferences`, `score?: number`, `surface?: "dark" | "light"` (default `"dark"`), `expanded?: boolean` (default `false`), `controlsId?: string`, `onClick?: () => void`, `asDisplay?: boolean` (default `false`; set `true` for non-interactive swatches). Nothing else exists.

Props on `BreakdownPopover`: `scores: PostScores`, `mode: "custom" | "automatic"`, `cutoff: number`, `id?: string`, `onClose?: () => void`, `className?: string` (`"te-breakdown--hero"` or `"te-breakdown--inline"`), `replayKey?: number` (default `0`; increment only on an explicit re-scan action so tab switches morph smoothly instead of resetting to `0%`). Nothing else exists.

```tsx
// Correct (CustomizeAndSelectionDemo.tsx)
<TuringBadge category="ai" score={94} prefs={prefs} surface="light" asDisplay />
<BreakdownPopover scores={sample.scores} mode={mode} cutoff={cutoff} replayKey={scanRun} className="te-breakdown--inline" />

// Incorrect - invented verdict name and remounting via key on every tab change
<TuringBadge category="bot" prefs={prefs} />
<BreakdownPopover key={activeTab} scores={scores} mode={mode} cutoff={cutoff} />
```

## BrandLockup, AppMark, and PlatformIcon

Use `BrandLockup` ([Icons.tsx](../../website/src/components/Icons.tsx)) for the Turing Eyes header and footer logo lockup (bare `currentColor` Grain mark beside the wordmark). Use `AppMark` for the standalone bare Grain mark (`currentColor`, used in `BrandLockup` and the context-menu row). Reserve `/brand/app-mark.svg` (the `#75022c` tile) for favicons, store/toolbar icons, and the `16px` Turing rows in `Charts.tsx`. Use `PlatformIcon` for monochrome `currentColor` icons of the 11 supported platforms. Never put `AppMark` inside a feed badge.

Variants:
- `BrandLockup`: `size?: "header" | "footer"`. Default is `"header"` (`20px` bare mark, `15.5px` type). `"footer"` is `28px` bare mark, `22px` type. Nothing else exists.
- `AppMark`: `size?: number`. Default is `16`. Nothing else exists.
- `PlatformIcon`: `id: "x" | "linkedin" | "reddit" | "bluesky" | "threads" | "hn" | "substack" | "github" | "medium" | "youtube" | "quora"`, `size?: number` (default `14`), `className?: string`. Nothing else exists.

```tsx
// Correct (SiteLayout.tsx)
<BrandLockup size="header" />
<PlatformIcon id="github" size={16} />

// Incorrect - invented size="sm" and unlisted platform id
<BrandLockup size="sm" />
<PlatformIcon id="discord" />
```

## Benchmark charts (`Charts.tsx` and `Benchmarks.tsx`)

All benchmark numbers come strictly from [benchmarks.ts](../../website/src/data/benchmarks.ts). Never duplicate hard-coded percentages in JSX.

```text
Which benchmark view do you need?
 ├── Main /benchmarks/ visual comparison (15 suites + BF16 / INT4-INT8 switch)? -> <Rankings />
 ├── Home page 2-metric Epoch AI summary?                                       -> <BenchmarksSummary />
 ├── Compact multi-detector comparison table (e.g. /vs/pangram/)?               -> <HighlightsTable detectors={[...]} />
 ├── Epoch AI missed-vs-flagged frontier scatter (inside source drawer)?        -> <FrontierPlot />
 └── BF16 vs INT4/INT8 dumbbell chart (inside methodology drawer)?              -> <ParityChart />
```

Keep `.ranking` charts unboxed directly on `--d-bg`. Hovering, focusing, or tapping a chart title opens `.rank-tip` with the suite definition, sample size, and a `Source table` link that auto-opens its `<details>` drawer. Never link a chart title directly to an anchor jump without showing what the benchmark measures first.

## Loading states (`skullet/react`)

`App` mounts `<SkulletProvider mode="dark" reveal="smart">` pinned to `--d-control` and `--d-hover` (`radius: "4px"`, `animation: "shimmer"`, `speed: "slow"`) on Home only so subpage bundles do not ship unused skeleton runtime. Wrap only genuinely asynchronous client surfaces (`ToolbarDemo` popup iframe, `BreakdownPopover`, `TuringBadge`) in `<Skeleton>` or `<SkeletonBox>`. Never wrap static prerendered `<main>` copy or frameless `BayerPlate` silhouettes in skeletons.

```tsx
// Correct (BadgeAndBreakdown.tsx)
<Skeleton loading={!feedLensReady} label="Loading score breakdown" skeleton={<BreakdownSkeleton />}>
  <div ref={mount} className="te-panel-host" />
</Skeleton>

// Incorrect - wraps static prerendered copy or invents tinted skeleton colors
<Skeleton loading={true}><main>...</main></Skeleton>
```
