# Turing Eyes website

The Turing Eyes site: the home page, `/benchmarks/`, `/webgpu/`, `/pricing/`, `/privacy/`, and `/vs/pangram/`. It uses Vite, React, and TypeScript, and prerenders every page.

[`DESIGN.md`](../DESIGN.md) sets how it looks and [`COPYWRITING.md`](../COPYWRITING.md) sets how it reads. Check both the build and the design rules before you ship:

```bash
bun run build
node ../scripts/design-lint.mjs
```

## Commands

```bash
bun install
bun run dev
bun run build
bun run preview
```

## Live demos

The demos run the real extension code. `vite.config.ts` copies the popup and the badge renderer from `../extension` into `public/demo/`, and sends settings to the open popup through a `previewchange` event.

## Charts and motion

`src/components/Charts.tsx` draws every benchmark chart from `src/data/benchmarks.ts`. A metric needs an `axis` there to get a chart, and the full tables show it either way.

Feed tabs change the post and its score together. Keep the score visible during every switch.

## Without JavaScript

Each Seraph plate has a finished `-preview.png` in `public/brand/plates/`, copied from `../brand/web-assets-v2/plates/`. It sits in a `<noscript>`, so only a browser without JavaScript downloads it. Copy it again when a plate changes. `/benchmarks/` opens every panel the same way.

## Store links

Chrome Web Store, Firefox Add-ons, and GitHub links live in `src/data/content.ts` (`SITE_LINKS`).
