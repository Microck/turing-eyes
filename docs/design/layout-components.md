# Layout and action components

All layout primitives below are **named exports** from [SiteLayout.tsx](../../website/src/components/SiteLayout.tsx), except `TableScroll` (named export from [Benchmarks.tsx](../../website/src/components/Benchmarks.tsx)). Canonical external URLs live in `SITE_LINKS` ([content.ts](../../website/src/data/content.ts)) and `MODEL_REPOS` ([benchmarks.ts](../../website/src/data/benchmarks.ts)).

The website uses global stylesheets, not CSS Modules: `tokens.css` and `app.css` load globally on every page (owning `.btn-*`, `.mode-toggle`, `.mode-btn`, `.seg-content`, `.te-switch`, `.te-text-action`), `pages.css` loads via `SiteLayout.tsx`, and `benchmarks.css` loads via `Benchmarks.tsx`/`Charts.tsx` (owning ruled `.entry-body table` styles). Never invent props, variants, or wrapper shells outside this set.

## SiteLayout

Use as the root wrapper of every website route. Never hand-code `<header>`, `<main>`, skip-link, mobile popover menu, or `<footer>` in a page component.

Variants: `route` is required and accepts `"home" | "benchmarks" | "pricing" | "pangram" | "webgpu" | "privacy" | "manifesto"`. Nothing else exists. An unlisted route is a bug, not an option. To add a genuinely new route, extend `Route`, `NAV`, and `FOOTER` in `SiteLayout.tsx`, register its entry in `vite.config.ts` and `scripts/prerender.ts`, and add its files to `TARGET_FILES` in `scripts/design-lint.mjs`.

```tsx
// Correct
import { SiteLayout, PageHero } from "./SiteLayout";
<SiteLayout route="webgpu">
  <PageHero title="How WebGPU checks a post" />
</SiteLayout>

// Incorrect - omits required route or invents an unlisted route
<SiteLayout route="settings">...</SiteLayout>
```

## PageHero and FactStrip

Use `PageHero` at the top of every subpage. It mounts `<BayerHorizon />` automatically; never mount a second `BayerHorizon` inside it. Home (`/`) uses `.hero-section` with `HeroFeedDemo` instead because Home leads with the live interactive demo. Pass `FactStrip` into `PageHero`'s `after` prop to place 3 to 4 headline readings (`--font-ui` `2rem` weight `600`, `tabular-nums`) along the hero baseline.

Props on `PageHero`: `title: ReactNode` (required), `plate?: ReactNode` (right column, hidden `<= 760px`; omit `plate` on routes without an assigned plate), `after?: ReactNode` (`FactStrip` or figure), `children?: ReactNode` (at most one `<p className="lead">`). Nothing else exists. Never add eyebrow labels or `Updated` dates inside `PageHero`.

Props on `FactStrip`: `label: string` (`aria-label`), `facts: readonly (readonly [value: string, meaning: string])[]`. Nothing else exists.

```tsx
// Correct (WebGpuGuidePage.tsx)
<PageHero
  title="How WebGPU checks a post"
  plate={<BayerPlate plate="heart" />}
  after={<FactStrip label="WebGPU runtime" facts={FACTS} />}
>
  <p className="lead">Turing Eyes runs on your GPU in desktop Chrome, Chromium and Firefox.</p>
</PageHero>

// Incorrect - adds eyebrow text and invents subtitle prop
<PageHero eyebrow="Architecture" title="WebGPU" subtitle="Fast local scans" />
```

## Dossier, DossierEntry, and SpecRows

Use `Dossier` to wrap subpage body sections below `PageHero` (renders `.band > .container.dossier`). Place `DossierEntry` elements as direct children of `Dossier`. Use `SpecRows` for any list of 3 or more facts, parameters, or sources instead of prose paragraphs.

Variants on `DossierEntry`:
- Default (`wide={false}`, `fold={false}`): open 2-column row (`4fr` title, `7fr` body). Use for concise prose or `SpecRows`.
- `wide={true}`: full-width single column. Use for diagrams, comparison tables, and charts.
- `fold={true}`: native `<details className="results-details">` spanning full dossier width (ignores `wide`). Use only for dense reference tables, legal clauses, or secondary FAQs. Never fold the primary visual or answer of a page.

Nothing else exists on `DossierEntry`.

```text
What goes inside a Dossier?
 ├── Secondary legal clauses, raw source tables, or FAQ? -> <DossierEntry title="..." fold>
 └── Primary page content?
      ├── Diagram, chart, or multi-column table?         -> <DossierEntry title="..." wide>
      └── 3+ factual rows or short explanation?          -> <DossierEntry title="..."><SpecRows ... /></DossierEntry>
```

```tsx
// Correct (PrivacyPage.tsx)
<Dossier>
  <DossierEntry title="What stays and what can leave" wide>
    <DataBoundary />
  </DossierEntry>
  <DossierEntry title="What the extension reads" fold>
    <SpecRows rows={[["Feeds", "Visible posts and comments on the supported sites you choose."]]} />
  </DossierEntry>
</Dossier>

// Incorrect - invents variant="collapsible" and dumps 5 facts into one paragraph
<DossierEntry title="Storage" variant="collapsible"><p>...</p></DossierEntry>
```

## Action buttons and links

Use `InstallButtons` for the paired Chrome + Firefox store CTAs. Use `ExternalLink` (`href`, `children`, `className?`, `"aria-label"?`) for every off-site `https:` URL (`target="_blank" rel="noopener noreferrer"`). Use plain `<a>` or `.quiet-link` for in-site navigation.

Button classes in `app.css`: `.btn-primary` (`44px`), `.btn-secondary` (`44px`), `.btn-header-install`, `.btn-header-secondary`, `.btn-header-icon`, `.te-text-action` (already includes `:active` `scale(0.96)`, `:focus-visible`, and `::before` hit extension). Nothing else exists.

```text
What kind of action is it?
 ├── Paired Chrome + Firefox install CTA?       -> <InstallButtons />
 ├── Single most important button in the view?  -> .btn-primary (max 1 per view)
 ├── Secondary button beside a primary action?  -> .btn-secondary
 ├── Top navigation bar action?                 -> .btn-header-install / .btn-header-secondary / .btn-header-icon
 ├── Low-emphasis utility action (e.g. Reset)?  -> .te-text-action
 └── Off-site link?                             -> <ExternalLink href="https://...">
```

```tsx
// Correct
<ExternalLink href={SITE_LINKS.github}>Inspect the WebGPU runtime on GitHub</ExternalLink>

// Incorrect - raw external anchor missing rel="noopener noreferrer", or invented ghost class
<a href="https://github.com/Microck/turing-eyes" target="_blank" className="btn-ghost">GitHub</a>
```

## TableScroll, radii, and breakpoints

Wrap every `<table>` wider than a phone screen in `TableScroll` (`label: string`, `children: ReactNode`; named export from `Benchmarks.tsx`). Import `../styles/benchmarks.css` on any route rendering a ruled data table so `.entry-body table` inherits borders and typography. Never use raw `overflow-x: auto` divs.

- **Radii:** `0` for grounds, plates, and bars; `4px` for diagrams and charts; `6px` for tooltips and compact trays; `8px` for buttons and `.mode-toggle`; `12px` for demo cards; `999px` for `.te-switch` only.
- **Breakpoints:** `1120px` hero stack, `1019px` `DossierEntry`/diagrams stack, `959px` mobile header popover, `767px`/`760px` single-column grids and hide `.page-hero .plate`, `380px` compact phone.
