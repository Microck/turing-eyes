# Turing Eyes copywriting and tone guide

This file defines how Turing Eyes writes across the website, the extension, documentation, and release notes. It sits alongside [DESIGN.md](DESIGN.md) as a locked standard. Every headline, paragraph, label, table, and error message must follow these rules.

---

## 1. Voice and register

Turing Eyes speaks like a precision engineering dossier built by a serious team that respects the reader's time. The site pairs austere utilitarian grids with sculptural Seraph artwork, so the writing stays calm, minimal, and factual.

**Four traits that define the voice:**

- **Minimal, never verbose.** Cut every sentence that repeats what a heading, table, or interactive control already shows on screen. Zero walls of text.
- **Measured, never dramatic.** State what the detector measures, how fast it runs, and where it fails. Let live demos and numbers make the case.
- **Concrete, never abstract.** Cite the exact mechanism, file size, latency, or benchmark suite. Cut vague claims about feelings or breakthroughs.
- **Honest about limits.** A score describes statistical patterns in text, never proof of who wrote it. Saying that plainly builds more trust than marketing copy.

**What this voice is not:**

- Not a SaaS pitch deck. No hype adjectives, no exclamation marks, no manufactured urgency, no fake social proof.
- Not gothic roleplay. The Seraph artwork represents watchful scrutiny with covered eyes. Never call the seraph a judge or slip into mystical melodrama.
- Not clipped staccato bursts. Write natural, complete sentences with clean rhythm, never choppy fragments like "Fast. Private. Local."

---

## 2. Hard writing and density rules

1. **No walls of text.**
   - **Hero leads:** 1 to 2 sentences, at most 28 words.
   - **Home section leads:** 1 sentence (at most 24 words) whenever an interactive demo or table sits directly below.
   - **Subpage paragraphs:** at most 45 words and 3 lines per paragraph, with line measure capped at `56ch` to `62ch`.
   - **Dense inventories belong in ruled tables or spec rows, never prose blocks.** Any section listing three or more facts, limits, fields, or subprocessors must render as hairline-divided key/value rows or a compact table rather than an 80-word paragraph.
2. **Apply the clean-copy test to every string.** Delete any caption, subtitle, or hint if the heading, number, or interactive control beside it already communicates the same thing. Never narrate UI toggles the reader can see right below the heading.
3. **No em dashes or en dashes.** Separate thoughts with periods or commas. Do not trade em dashes for parentheses or hyphen-as-dash substitutes.
4. **No staccato sentences on landing pages.** Every sentence must be grammatical and natural when read aloud.
5. **Sentence case everywhere.** Headings, navigation items, table headers, and buttons use sentence case, except proper nouns (`Turing Eyes`, `WebGPU`, `Chrome`, `Firefox`, `GitHub`, `Hugging Face`, `Heimdall Eyes`, `Pangram`, `GPTZero`) and locked verdict labels (`AI`, `Assisted`, `Human`).
6. **Straight quotes and plain punctuation.** Use straight ASCII quotes, avoid decorative emojis, and avoid mid-sentence colons where a period or plain clause is cleaner.
7. **Active voice and plain words.** Use `use` over `utilize`, `run` over `leverage`, `check` over `validate`, `show` over `showcase`, `help` over `facilitate`.
8. **Zero AI slop vocabulary.** Never use `delve`, `pivotal`, `testament`, `landscape`, `tapestry`, `interplay`, `vibrant`, `groundbreaking`, `breathtaking`, `seamless`, `cutting-edge`, `empower`, `unlock`, `elevate`, `reimagine`, `foster`, `underscore`, or `not just X, it's Y` parallelisms.
9. **No eyebrows or trailing link arrows.** Never place tiny uppercase category labels above headings, numbered badges (`01 / OVERVIEW`), or arrow glyphs glued after link text.
10. **Missing font glyphs.** Neither bundled font contains single-character inequality symbols. Write `at least` and `at most` instead.

---

## 3. Canonical vocabulary and facts

Use one consistent term for every concept. Never cycle synonyms.

| Concept | Canonical term | Never write |
| --- | --- | --- |
| Product name | `Turing Eyes` | `TuringEyes`, `TE` in prose |
| Browser model | `Turing 4B` (`Turing 4B INT4` for browser weights) | `our neural engine` |
| Server video model | `Turing 9B` | `cloud model` without naming it |
| Optional video plan | `Heimdall Eyes` | `Pro tier`, `Enterprise` |
| Verdicts | `AI`, `Assisted`, `Human` | `Bot`, `Synthetic`, `Hybrid`, `Real` |
| Score explanation | `signs of AI writing`, `model score` | `written by a bot`, `proof` |
| Sensitivity control | `AI cutoff` (`Automatic` or `Custom`) | `sensitivity threshold` |
| Local execution | `runs on your device`, `runs locally over WebGPU` | `zero-knowledge cloud`, `edge AI` |
| Minimum scored length | `50 words` (`at least 50 words`) | `short posts` without the number |
| One-time cache | `2.90 GB` | `a small download` |
| Limits statement | `No detector can prove who wrote a text. Never use a result as the only evidence against anyone.` | softened disclaimers |

### Core claims that must stay exact

- **Local scanning:** Turing Eyes downloads 2.90 GB of `Turing 4B INT4` weights once from Hugging Face and runs inference locally on your GPU over WebGPU. No post text, comments, selections, or scan results leave your device automatically.
- **When data leaves:** Text leaves your device only if you explicitly submit a wrong-verdict report after reviewing and editing redacted text. With `Heimdall Eyes` (optional paid YouTube speech check plan, launching soon, $8 or €8/month VAT included, 200 new videos/month, 7-day or 40-video free trial), the extension sends only the YouTube video ID and your license key so servers can fetch and score the audio.
- **Licensing:** Extension and website source code is `AGPL-3.0-only`. `Turing 4B` and `Turing 9B` weights are trained clean-room from `Qwen3.5` (Apache-2.0) and published under `CC BY-NC-SA 4.0` for non-commercial use; commercial licensing is available via `turing-eyes@micr.dev`.
- **Benchmarks honesty:** Distinguish the combined Epoch AI suite (594 passages, 0.67% missed) from the 297-passage imitation-only split (1.35% missed). Note `9B INT8`'s 16,578-page FineWeb sample beside the 132,617-page full-precision score. Keep all measured numbers intact without framing aggressive-rewrite trade-offs negatively; explain plainly that Turing models prioritize minimizing false positives on human writing.

---

## 4. UI copy patterns

- **Verb-first buttons:** `Add to Chrome`, `Add to Firefox`, `Send report`, `Customize`, `Reset`, `Clear cached model`. Never `Get started`, `OK`, or bare `Learn more`.
- **Self-explanatory links:** `View all benchmarks`, `Compare with Pangram and GPTZero`, `Read the privacy policy`, `Inspect the WebGPU runtime on GitHub`. Give every link on a page a distinct name (`Pangram plans`, `GPTZero plans`).
- **Toggles describe the ON state:** `Scan posts`, `Show badge`, `Show score`, `Right-click to check selected text`.
- **Calm, actionable errors:** `The extension disconnected. Reload this tab.`

---

## 5. Approved minimal copy blueprint

Every page must stay crisp, scannable, and professional with zero walls of text.

### Global navigation and footer

- **Primary nav:** `Platforms`, `Benchmarks`, `vs Pangram`, `WebGPU`, `Pricing`, `Privacy`. Keep every destination accessible from the mobile menu and footer.
- **Header actions:** `GitHub` (icon button, `aria-label="Turing Eyes on GitHub"`), `Firefox`, `Chrome`
- **Footer tagline:** `Open-source browser extension for local AI writing detection.`

### Home page (`/`)

#### 1. Hero (`#top`, obsidian `--canvas`)

Show "Spot AI writing as you scroll." beside the three-site example and score. Keep the install links visible. Let the example show the verdicts.

#### 2. Platforms (`#platforms`)

Use "Eleven supported sites" and let readers switch among all eleven live examples.

#### 3. Controls, badges, and limits

Keep one short lead beside each working example. Explain what the cutoff counts. Put the model download, browser support, and reliability limits in short rows at the end.

#### 4. Benchmarks

Show both sides of the Epoch AI test on the homepage. Link to the benchmark page for all results, including rewrites. Keep the sample sizes, compressed model values, and source notes with the readings.

### Subpages

Lead with the comparison, process, or decision. Keep the dark layout and original type. Show ranked bars and linked source tables for the benchmarks, the three-product matrix before detailed sources, the six-step WebGPU pipeline and cache map, the two plan columns, and the privacy data flows. Keep tab changes instant.

- **`/benchmarks/` (Plate 3: Wheel Full of Eyes):**
  - **H1:** `AI detector benchmarks`
  - **Lead:** `Turing 4B and Turing 9B are tuned for high detection while keeping false positives on human writing near zero.`
  - Keep every table, quantization parity sample note (`16,578` pages for `9B INT8`), and methodology block intact, splitting dense methodology prose into compact key/value rows or 2-sentence paragraphs.
- **`/webgpu/` (Plate 2: Reliquary Heart):**
  - **H1:** `How WebGPU checks a post`
  - **Lead:** `Turing Eyes runs on your GPU in desktop Chrome, Chromium and Firefox.`
  - Present architecture, quantization breakdown (INT4 group-32 projections, 61 INT8 embedding shards, 61 KB FP32 head, 1,023-token / 512-sentence window), and measured GTX 1660 SUPER latency (`7.5 s` cold compile, `358 ms` median 50 to 70 words, `1.02 s` for 205 words) as **scannable hairline spec tables + 2-sentence explanations**, never walls of prose.
- **`/pricing/` (Plate 6: The Measure):**
  - **H1:** `Free local text detection, with optional YouTube video checks`
  - Align prices (auto-selected between `EUR` in the EU and `USD` elsewhere from the visitor's region with zero network requests), concise feature lists (leading Heimdall Eyes with `Adds AI detection for YouTube videos (200 new videos a month)` and closing with `More features coming soon`), and actions (including the wired inline launch-notification email form) above the fold with zero redundant hero lead, currency toggle, card blurbs, or button footnotes, styling Heimdall Eyes in `--signature` burgundy. Follow with a compact YouTube dark watch-page replica featuring real scanned YouTube videos (`9t2fV52jMA8` and `eax7zgx3JAM`) and toggleable `Sidebar` / `Below video` Heimdall Eyes panels (no Up Next clutter), verified speed and limit metrics (`100 to 200 ms` cached, `20 to 35 s` typical 10-minute new video, `~2 to 3 min` for 2-hour videos, `up to 3 hours` excluding Shorts, 50 spoken words minimum, character-weighted coverage for the two long examples, `0.50%` spoken-transcript false flags), an apples-to-apples 2px Bayer 4x4 text-detector monthly cost chart (without revealing backend infrastructure providers), and a single quiet legal/commercial note at the bottom (`AGPL-3.0-only`, `CC BY-NC-SA 4.0`, `turing-eyes@micr.dev`), with zero walls of text or banned words (`unlock`).
- **`/privacy/` (Plate 1: Seraph of the Watch):**
  - **H1:** `Privacy policy`
  - **Lead:** `Posts stay on your device unless you submit a report. Optional video checks send the video ID and your license key.`
  - Keep **100% of legal and technical disclosures** (collapsed X posts, 100 in-RAM cache cleared after 15 minutes, 480 local score records with no text/URLs/authors, voluntary report redaction + 12-month retention + Cloudflare/Neon, Hugging Face `unlimitedStorage` without cookies, Heimdall Eyes video ID/key/24h hash/Cloudflare/Neon/Modal/SaveNow/Polar, Chrome Web Store Limited Use compliance, contact email & GitHub issues), formatted into **concise ruled key/value tables and short 2-sentence paragraphs** so nothing reads like a dense legal wall of text.
- **`/vs/pangram/` (no plate):**
  - **H1:** `Turing Eyes vs Pangram and GPTZero`
  - Lead straight into the trade-off matrix with zero redundant hero lead or eyebrow dates, followed by folded plans/sources, benchmark highlights, and concise fit rows.

---

## 6. Review checklist

Before shipping any page, verify:

- Zero walls of text: no landing-page lead over 2 sentences, no subpage paragraph over 3 lines / 45 words, dense fact lists formatted as ruled rows or tables.
- Zero redundant captions narrating controls visible right beside them.
- Zero em dashes, en dashes, staccato bursts, eyebrows, trailing link arrows, or banned slop words.
- Every factual number, license, privacy disclosure, and competitor citation matches the canonical data files.
- Never claim a verdict proves authorship, and never describe the Seraph artwork as a judge.
