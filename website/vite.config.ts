import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Ship the extension UI unchanged. Only the demo supplies storage and model state.
const source = (name: string) => readFileSync(new URL("../extension/" + name, import.meta.url), "utf8");
mkdirSync("public/demo", { recursive: true });
writeFileSync("public/demo/popup.html", source("popup.html")
  .replace("<head>", '<head><base href="/"><script>window.browser = frameElement.demo</script>')
  .replace('src="settings.js"', 'src="/demo/settings.js"')
  .replace('src="popup.js"', 'src="/demo/popup.js"'));
for (const name of ["settings.js", "popup.js"]) writeFileSync("public/demo/" + name, source(name));
writeFileSync("public/demo/weights.js", "export const { getModelStatus, downloadAllWeights, clearModelCache } = window.browser");
writeFileSync("public/demo/result.js", `((chrome) => {
${source("settings.js")}
${source("result.js")}
})({runtime: {getURL: path => new URL("/" + path, location.href).href}})`);

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: new URL("./index.html", import.meta.url).pathname,
        privacy: new URL("./privacy/index.html", import.meta.url).pathname,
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
