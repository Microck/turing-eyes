<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="website/public/brand/turing-eyes-mark-light.svg">
    <img src="website/public/brand/turing-eyes-mark-dark.svg" width="136" alt="turing eyes">
  </picture>
  <h1>turing eyes</h1>
  <p>
    <a href="https://turing.micr.dev"><img src="https://img.shields.io/badge/website-turing.micr.dev-303238" alt="website"></a>
    <a href="https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj"><img src="https://img.shields.io/chrome-web-store/v/npokhclheibgaabmcbcgpiaaibbhodpj?label=chrome" alt="chrome web store"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/code-agpl--3.0--only-303238" alt="agpl-3.0-only"></a>
  </p>
</div>

turing eyes checks visible posts and comments for signs of ai writing in your desktop browser. you choose which of the 11 supported sites to scan.

click a badge to see the **Human**, **Assisted** and **AI** scores. these estimates describe the text, never the author. testing focused on english, and accuracy varies by language. never use a result as the only evidence against someone.

## get started

[install from the chrome web store](https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj) in a browser with webgpu and hardware acceleration enabled. open the extension, choose **Download & start scanning (2.9 GB)** and keep the popup open until the download finishes.

your browser runs [mesmer ai detector 4b int4](https://huggingface.co/Microck/turing-eyes-int4) locally. posts, selected text and results stay on your device. choose **Clear cached model** in settings to free up space and stop scanning.

## if a badge is missing

check that **Scan posts** and the site switch are on. refresh the page, expand the post and wait for the model to load. posts need at least 50 words.

on other pages that allow extensions, enable **Right-click to check selected text** in settings. select at least 50 words, right-click and choose **Check selection with Turing Eyes**.

## firefox

run `python3 package-extension.py` from the repository root. in `dist/`, extract the zip ending in `-firefox.zip`. open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select the extracted `manifest.json`. firefox removes it on exit.

## links and licenses

[privacy policy](PRIVACY.md) · [benchmarks](https://turing.micr.dev/benchmarks/) · [report an issue](https://github.com/Microck/turing-eyes/issues/new)

leave private text and account details out of public reports.

the original code uses [AGPL-3.0-only](LICENSE). the model weights use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). see [attribution](ATTRIBUTION.md) for third-party licenses.
