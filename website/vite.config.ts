import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Use the extension UI with in-memory storage and simulated model state on the shared cool hue-265 slate ramp.
const source = (name: string) => readFileSync(new URL("../extension/" + name, import.meta.url), "utf8");

mkdirSync("public/demo", { recursive: true });
writeFileSync("public/demo/popup.html", source("popup.html")
  .replace("<head>", '<head><base href="/"><script>window.browser = frameElement.demo</script>')
  .replace('src="settings.js"', 'src="/demo/settings.js"')
  .replace('src="popup.js"', 'src="/demo/popup.js"'));
writeFileSync("public/demo/settings.js", source("settings.js"));
// The website controls the extension's in-memory settings without navigating away from the popup.
writeFileSync("public/demo/popup.js", source("popup.js") + `
document.addEventListener("previewchange", async () => {
  state = await feedLensApi.storage.local.get(feedLensDefaults)
  showEngineStatus((await feedLensApi.storage.session.get("engineStatus")).engineStatus)
  dlBar.hidden = true
  dlStatus.textContent = ""
  obBtn.disabled = false
  obBtn.textContent = initialDownloadLabel
  await refreshModelStatus()
})
const initialDownloadLabel = obBtn.textContent
`);
writeFileSync("public/demo/weights.js", "export const { getModelStatus, downloadAllWeights, clearModelCache } = window.browser");
// The demo pins the breakdown beside the feed and matches horizontal bar bloom to the semicircular gauge.
const result = source("result.js")
  .replace(".badge:has(+ :popover-open)", '.badge[aria-expanded="true"]')
  .replace(
    'class="hb-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">',
    'class="hb-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible" aria-hidden="true">',
  )
  .replace(
    '${w ? `<rect width="${w}" height="${H}" rx="1.5" fill="url(#${id})" shape-rendering="crispEdges"/>',
    '${w ? `<rect class="hb-bloom" width="${w}" height="${H}" rx="1.5" fill="${color}" style="filter:blur(4px)" opacity="0.28"/><rect width="${w}" height="${H}" rx="1.5" fill="url(#${id})" shape-rendering="crispEdges"/>',
  );
writeFileSync("public/demo/result.js", `((chrome) => {
${source("settings.js")}
${result}
})({runtime: {getURL: path => new URL("/" + path, location.href).href}})`);

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: new URL("./index.html", import.meta.url).pathname,
        benchmarks: new URL("./benchmarks/index.html", import.meta.url).pathname,
        privacy: new URL("./privacy/index.html", import.meta.url).pathname,
        pricing: new URL("./pricing/index.html", import.meta.url).pathname,
        vsPangram: new URL("./vs/pangram/index.html", import.meta.url).pathname,
        webgpu: new URL("./webgpu/index.html", import.meta.url).pathname,
        manifesto: new URL("./manifesto/index.html", import.meta.url).pathname,
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
  },
});
