<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="website/public/brand/turing-eyes-mark-light.svg">
    <img src="website/public/brand/turing-eyes-mark-dark.svg" width="136" alt="turing eyes">
  </picture>
  <h1>turing eyes</h1>
  <p>
    <a href="https://turing.micr.dev"><img src="https://img.shields.io/badge/website-turing.micr.dev-303238" alt="website"></a>
    <a href="https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj"><img src="https://img.shields.io/chrome-web-store/v/npokhclheibgaabmcbcgpiaaibbhodpj?label=chrome" alt="chrome web store"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/code-AGPL--3.0-303238" alt="AGPL-3.0"></a>
  </p>
</div>

Turing Eyes checks posts for signs of AI writing. Your browser runs the detector on your device.

[Privacy policy](PRIVACY.md) · [Report a problem](https://github.com/Microck/turing-eyes/issues/new)

## Get started

Install Turing Eyes in a desktop browser with WebGPU and hardware acceleration enabled. Open the extension and choose **Download & start scanning**. Keep the popup open while your browser downloads the 2.9 GB model.

## Why is a badge missing?

Check that **Scan posts** and the site are on. Refresh the page, expand the post and wait for the model to load. Posts need at least 50 words.

On other pages that allow extensions, turn on the right-click option in Settings, select at least 50 words and choose **Check selection with Turing Eyes**.

## What do the scores mean?

Click a badge to compare the Human, Assisted and AI scores. They describe the model’s estimate for the text. They cannot establish who wrote it. Testing has focused on English, and accuracy varies by language.

## Free up space

Open Settings and choose **Clear cached model**. This also stops scanning.

## Get help

[Open a public issue](https://github.com/Microck/turing-eyes/issues/new) with your browser version, operating system, GPU, the affected site and steps to reproduce the problem. Leave out personal information and private text. For privacy questions, use the developer contact on the store listing.

## firefox

Run `python3 package-extension.py` from the repository root and extract the Firefox ZIP in `dist/`. Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the extracted `manifest.json`. Firefox removes temporary installations when it closes.

## license

[AGPL-3.0-only](LICENSE) covers the original code. The [model weights](https://huggingface.co/Microck/turing-eyes-int4) have a separate noncommercial license. See [attribution](ATTRIBUTION.md).
