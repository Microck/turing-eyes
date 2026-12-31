import { LEGACY_WEIGHTS_NOTE } from "../data/benchmarks";
import { SITE_LINKS } from "../data/content";
import { BayerDivider, BayerHorizonBackdrop } from "./BayerPageGraphics";
import { HighlightsTable } from "./Benchmarks";
import {
  BrandLockup,
  ChevronLeftIcon,
  ChromeIcon,
  ExternalArrowIcon,
  FirefoxIcon,
  PlatformIcon,
} from "./Icons";

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function VsPangramPage() {
  return (
    <div className="site-shell">
      <a href="#vs-content" className="skip-link">
        Skip to comparison
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a href="/" className="brand-link" aria-label="Turing Eyes home">
            <BrandLockup size="header" trackPointer />
          </a>

          <nav className="site-nav" aria-label="Primary">
            <a href="/#platforms">Platforms</a>
            <a href="/benchmarks/">Benchmarks</a>
            <a href="/vs/pangram/" aria-current="page" className="is-current">
              vs Pangram
            </a>
            <a href="/webgpu/">WebGPU</a>
            <a href="/pricing/">Pricing</a>
            <a href="/privacy/">Privacy</a>
          </nav>

          <div className="header-actions">
            <a
              href={SITE_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-header-icon"
              aria-label="Turing Eyes on GitHub"
            >
              <PlatformIcon id="github" size={16} />
            </a>
            <a
              href={SITE_LINKS.firefox}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-header-secondary"
            >
              <FirefoxIcon size={15} />
              <span>Firefox</span>
            </a>
            <a
              href={SITE_LINKS.chrome}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-header-install"
            >
              <ChromeIcon size={15} />
              <span>Chrome</span>
            </a>
          </div>
        </div>
      </header>

      <main id="vs-content">
        <section className="privacy-hero">
          <BayerHorizonBackdrop variant="hero" />
          <div className="container privacy-container">
            <a href="/" className="privacy-back-link">
              <ChevronLeftIcon size={14} />
              <span>Back to Turing Eyes</span>
            </a>

            <h1 className="privacy-title">Turing Eyes vs Pangram and GPTZero</h1>
            <p className="privacy-updated">Updated December 31, 2026</p>

            <p className="privacy-lead">
              Turing Eyes is a free, open-source browser extension that runs a local 4B INT4
              WebGPU model so zero post text leaves your device during scanning, whereas Pangram and GPTZero are
              cloud-hosted AI detectors with paid tiers. Choose Turing Eyes for private,
              unlimited local feed scanning; choose Pangram or GPTZero if you need
              image detection, classroom integrations, or better odds against paid humanizers.
            </p>
          </div>
        </section>

        <BayerDivider />

        <section className="privacy-body-section">
          <div className="container privacy-container">
            <div className="privacy-prose">
              <article className="privacy-block bench-tables">
                <h2>Side-by-side comparison</h2>
                <table className="bench-text">
                  <thead>
                    <tr>
                      <th scope="col">Criterion</th>
                      <th scope="col">Turing Eyes</th>
                      <th scope="col">Pangram</th>
                      <th scope="col">GPTZero</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Price</th>
                      <td>$0 forever (open source)</td>
                      <td>Free tier (2,000 words/day); paid subscription plans</td>
                      <td>Free tier (10,000 words/mo); paid subscription plans</td>
                    </tr>
                    <tr>
                      <th scope="row">Where text runs</th>
                      <td>100% local on your GPU via WebGPU (0 bytes sent)</td>
                      <td>Cloud API servers</td>
                      <td>Cloud API servers</td>
                    </tr>
                    <tr>
                      <th scope="row">Account required</th>
                      <td>No</td>
                      <td>Yes</td>
                      <td>Yes for the browser extension</td>
                    </tr>
                    <tr>
                      <th scope="row">Browsers</th>
                      <td>Desktop Chrome, Chromium, Firefox (WebGPU)</td>
                      <td>Chrome, Firefox</td>
                      <td>Chrome, Edge, Firefox</td>
                    </tr>
                    <tr>
                      <th scope="row">Auto feed badges</th>
                      <td>11 sites (X, LinkedIn, Reddit, Bluesky, Threads, HN, Substack, GitHub, Medium, YouTube, Quora) + right-click</td>
                      <td>Feed Scanner on X, LinkedIn, Reddit, Substack, and Medium (paid plans) + right-click</td>
                      <td>AI Vision on 9 sites, including X, LinkedIn, Reddit, and YouTube (100 scans/hour on the free plan) + Google Docs</td>
                    </tr>
                    <tr>
                      <th scope="row">Minimum length</th>
                      <td>50 words</td>
                      <td>50 words</td>
                      <td>250 characters in its Word add-in</td>
                    </tr>
                    <tr>
                      <th scope="row">Local disk / GPU</th>
                      <td>2.90 GB one-time cache + WebGPU GPU</td>
                      <td>None (cloud)</td>
                      <td>None (cloud)</td>
                    </tr>
                    <tr>
                      <th scope="row">Open source</th>
                      <td>Yes (AGPL-3.0 code; Turing 4B and 9B weights CC BY-NC-SA 4.0)</td>
                      <td>Closed-source commercial product (open EditLens checkpoints on HF)</td>
                      <td>Closed-source commercial product</td>
                    </tr>
                  </tbody>
                </table>
                {/* Competitor facts go stale. Recheck these pages and the date when the table changes. */}
                <p>
                  Pangram and GPTZero details were checked on December 31, 2026. Pangram:{" "}
                  <SourceLink href="https://www.pangram.com/knowledge-hub/pangram-subscription-tiers">plans</SourceLink>,{" "}
                  <SourceLink href="https://www.pangram.com/knowledge-hub/what-is-the-pangram-chrome-extension">extension</SourceLink>,{" "}
                  <SourceLink href="https://www.pangram.com/solutions/chrome-extension">Feed Scanner</SourceLink>,{" "}
                  <SourceLink href="https://addons.mozilla.org/firefox/addon/pangram-ai-detection/">Firefox add-on</SourceLink>, and{" "}
                  <SourceLink href="https://www.pangram.com/knowledge-hub/minimum-and-maximum-input-sizes">minimum length</SourceLink>. GPTZero:{" "}
                  <SourceLink href="https://support.gptzero.me/articles/1272562776-what-is-the-difference-between-the-free-and-paid-for-plans">plans</SourceLink>,{" "}
                  <SourceLink href="https://support.gptzero.me/articles/1675846160-ai-vision">AI Vision and browsers</SourceLink>, and{" "}
                  <SourceLink href="https://support.gptzero.me/articles/8893155578-how-can-i-use-the-microsoft-word-add-in-to-check-for-ai">Word add-in</SourceLink>.
                </p>
              </article>

              <article className="privacy-block bench-tables">
                <h2>Benchmark comparison</h2>
                <p>
                  Turing Eyes misses fewer AI passages that imitate real authors. Pangram has the
                  lowest false-flag rate on web pages, and both Pangram and GPTZero catch more
                  text that has been through a humanizer.
                </p>
                <HighlightsTable detectors={["te4b", "te9b", "pangram", "gptzero"]} />
                <p>
                  Large figures for Turing Eyes are at full precision, with the compressed build
                  below. Turing Eyes measured its own columns, while the Pangram and GPTZero
                  figures come from published reports and cover versions 4, 4.1 and 5.0b. Epoch AI
                  and the 7,635-text UChicago StealthGPT suite match directly, while Pangram&apos;s
                  web page score uses its private 781,981-page sample. The{" "}
                  <a href="/benchmarks/">benchmarks page</a> links every source.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Where Pangram and GPTZero are better</h2>
                <p>
                  Turing Eyes is not the right choice for every workflow. Pick{" "}
                  <strong>Pangram</strong> if you want AI image detection, stronger results on text rewritten by humanizers, or a cloud
                  extension that works without a 2.90 GB local download or WebGPU GPU. Pick <strong>GPTZero</strong> if you are an educator who needs
                  Google Docs writing replay, Canvas/Classroom LMS integrations, or institutional
                  reporting. Pick either paid service if you need an enterprise SLA.
                </p>
                <p>
                  Turing 4B and Turing 9B weights are trained clean-room from Qwen3.5 (Apache-2.0)
                  and released publicly under CC BY-NC-SA 4.0 for non-commercial use; commercial
                  licensing is available via <a href="mailto:turing-eyes@micr.dev">turing-eyes@micr.dev</a>.{" "}
                  {LEGACY_WEIGHTS_NOTE}
                </p>
              </article>

              <article className="privacy-block">
                <h2>Where Turing Eyes fits best</h2>
                <p>
                  Pick <strong>Turing Eyes</strong> if you read X, Reddit, LinkedIn, Bluesky,
                  Hacker News, Substack, or GitHub every day, want automatic in-feed badges without
                  sending everything you read to a third-party server, want unlimited free scans
                  with no account, and have a desktop browser with WebGPU enabled. Read{" "}
                  <a href="/webgpu/">how the model runs in your browser</a>, see{" "}
                  <a href="/pricing/">what the free extension includes</a>, or inspect the{" "}
                  <a
                    href={SITE_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    source code on GitHub
                    <ExternalArrowIcon size={11} />
                  </a>
                  .
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <BrandLockup size="toolbar" />
            <span className="footer-note">
              Local browser extension for spotting AI writing.
            </span>
          </div>
          <div className="footer-right">
            <a href="/">Home</a>
            <a href="/benchmarks/">Benchmarks</a>
            <a href="/vs/pangram/" aria-current="page">vs Pangram</a>
            <a href="/webgpu/">WebGPU</a>
            <a href="/pricing/">Pricing</a>
            <a href="/privacy/">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
