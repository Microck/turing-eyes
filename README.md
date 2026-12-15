<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="website/public/brand/turing-eyes-mark-light.svg">
    <img src="website/public/brand/turing-eyes-mark-dark.svg" width="136" alt="turing eyes">
  </picture>
  <h1>turing eyes</h1>
  <p>turing eyes checks posts and comments for signs of ai writing in your browser.</p>
  <p>
    <a href="https://github.com/Microck/turing-eyes/actions/workflows/extension.yml"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/ci/Microck/turing-eyes.svg?variant=secondary&amp;size=xs&amp;logo=false&amp;workflow=extension.yml&amp;branch=main&amp;mode=dark"><img src="https://shieldcn.dev/github/ci/Microck/turing-eyes.svg?variant=secondary&amp;size=xs&amp;logo=false&amp;workflow=extension.yml&amp;branch=main&amp;mode=light" alt="extension CI"></picture></a>
    <a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/license/Microck/turing-eyes.svg?variant=secondary&amp;size=xs&amp;logo=false&amp;mode=dark"><img src="https://shieldcn.dev/github/license/Microck/turing-eyes.svg?variant=secondary&amp;size=xs&amp;logo=false&amp;mode=light" alt="AGPL-3.0-only license"></picture></a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/chrome-dark.svg"><img src="docs/assets/chrome.svg" alt="Install for Google Chrome"></picture></a>
    <a href="#firefox"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/firefox-dark.svg"><img src="docs/assets/firefox.svg" alt="Temporary Firefox setup"></picture></a>
  </p>
</div>

you choose which of the 11 supported sites to scan. click a badge to see the **Human**, **Assisted** and **AI** scores. these estimates describe the text, never the author. testing focused on english, and accuracy varies by language. never use a result as the only evidence against someone.

## get started

[install from the chrome web store](https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj) in a browser with webgpu and hardware acceleration enabled. open the extension, choose **Download & start scanning (2.9 GB)** and keep the popup open until the download finishes.

your browser runs [mesmer ai detector 4b int4](https://huggingface.co/Microck/turing-eyes-int4) locally. posts, selected text and results stay on your device. choose **Clear cached model** in settings to free up space and stop scanning.

## if a badge is missing

check that **Scan posts** and the site switch are on. refresh the page, expand the post and wait for the model to load. posts need at least 50 words. on X, badges stay visible behind transparent menu backdrops. Turing Eyes scans the full text of collapsed X posts when X has loaded it. otherwise it waits for expansion.

on other pages that allow extensions, enable **Right-click to check selected text** in settings. select at least 50 words, right-click and choose **Check selection with Turing Eyes**.

## firefox

download the zip ending in `-firefox.zip` from the [latest release](https://github.com/Microck/turing-eyes/releases/latest) and extract it. open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select the extracted `manifest.json`. firefox removes it on exit.

to build the zip yourself, run `python3 package-extension.py` from the repository root. both browser packages appear in `dist/`.

## links and licenses

[website](https://turing.micr.dev) · [privacy policy](PRIVACY.md) · [benchmarks](https://turing.micr.dev/benchmarks/) · [report an issue](https://github.com/Microck/turing-eyes/issues/new)

leave private text and account details out of public reports.

the original code uses [AGPL-3.0-only](LICENSE). the model weights use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). see [attribution](ATTRIBUTION.md) for third-party licenses.
