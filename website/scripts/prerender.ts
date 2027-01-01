import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

// Stub CSS imports during Node/Bun SSR so Vite's built stylesheet links remain untouched.
Bun.plugin({
  name: "css-stub",
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, () => ({ contents: "", loader: "js" }));
  },
});

const { BenchmarksPage } = await import("../src/components/Benchmarks.tsx");
const { App } = await import("../src/App.tsx");
const { PrivacyPage } = await import("../src/components/PrivacyPage.tsx");
const { PricingPage } = await import("../src/components/PricingPage.tsx");
const { VsPangramPage } = await import("../src/components/VsPangramPage.tsx");
const { WebGpuGuidePage } = await import("../src/components/WebGpuGuidePage.tsx");
const { ManifestoPage } = await import("../src/components/ManifestoPage.tsx");

const pages: Array<{ file: string; html: string }> = [
  { file: "dist/index.html", html: renderToString(createElement(App)) },
  { file: "dist/benchmarks/index.html", html: renderToString(createElement(BenchmarksPage)) },
  { file: "dist/privacy/index.html", html: renderToString(createElement(PrivacyPage)) },
  { file: "dist/pricing/index.html", html: renderToString(createElement(PricingPage)) },
  { file: "dist/vs/pangram/index.html", html: renderToString(createElement(VsPangramPage)) },
  { file: "dist/webgpu/index.html", html: renderToString(createElement(WebGpuGuidePage)) },
  { file: "dist/manifesto/index.html", html: renderToString(createElement(ManifestoPage)) },
];

for (const { file, html } of pages) {
  const source = readFileSync(file, "utf8");
  const marker = '<div id="root"></div>';
  if (!source.includes(marker)) {
    throw new Error(`Missing ${marker} in ${file}`);
  }
  const updated = source.replace(marker, `<div id="root">${html}</div>`);
  writeFileSync(file, updated);
  console.log(`Prerendered ${file} (${html.length} chars)`);
}
