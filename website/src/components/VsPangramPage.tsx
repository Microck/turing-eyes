import { SITE_LINKS } from "../data/content";
import { BayerDivider, BayerHorizonBackdrop } from "./BayerPageGraphics";
import {
  BrandLockup,
  ChevronLeftIcon,
  ChromeIcon,
  ExternalArrowIcon,
  FirefoxIcon,
  PlatformIcon,
} from "./Icons";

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
            <p className="privacy-updated">Updated December 15, 2026</p>

            <p className="privacy-lead">
              Turing Eyes is a free, open-source browser extension that runs a local 4B INT4
              WebGPU model so zero post text leaves your device, whereas Pangram and GPTZero are
              cloud-hosted AI detectors with paid tiers. Choose Turing Eyes for private,
              unlimited local feed scanning; choose Pangram or GPTZero if you need short-text
              checks, image detection, classroom integrations, or commercial licensing.
            </p>
          </div>
        </section>

        <BayerDivider />

        <section className="privacy-body-section">
          <div className="container privacy-container">
            <div className="privacy-prose">
              <article className="privacy-block">
                <h2>Side-by-side comparison</h2>
                <table>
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
                      <td>$0 forever (open source, non-commercial weights)</td>
                      <td>Free tier with limits; paid subscription plans</td>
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
                      <td>Yes for full features</td>
                      <td>Yes for higher limits</td>
                    </tr>
                    <tr>
                      <th scope="row">Browsers</th>
                      <td>Desktop Chrome, Chromium, Firefox (WebGPU)</td>
                      <td>Chrome, Firefox</td>
                      <td>Chrome</td>
                    </tr>
                    <tr>
                      <th scope="row">Auto feed badges</th>
                      <td>11 sites (X, LinkedIn, Reddit, Bluesky, Threads, HN, Substack, GitHub, Medium, YouTube, Quora) + right-click</td>
                      <td>Feed Scanner on major social feeds + selection</td>
                      <td>AI Vision extension on select feeds + Google Docs</td>
                    </tr>
                    <tr>
                      <th scope="row">Minimum length</th>
                      <td>50 words</td>
                      <td>Supports shorter snippets (~50 characters)</td>
                      <td>250 characters recommended</td>
                    </tr>
                    <tr>
                      <th scope="row">Local disk / GPU</th>
                      <td>2.93 GB one-time cache + WebGPU GPU</td>
                      <td>None (cloud)</td>
                      <td>None (cloud)</td>
                    </tr>
                    <tr>
                      <th scope="row">Open source</th>
                      <td>Yes (AGPL-3.0 code, CC BY-NC-SA 4.0 weights)</td>
                      <td>Closed-source commercial product (open EditLens checkpoints on HF)</td>
                      <td>Closed-source commercial product</td>
                    </tr>
                  </tbody>
                </table>
              </article>

              <article className="privacy-block">
                <h2>DetectRL benchmark comparison (32,204 examples)</h2>
                <p>
                  We evaluated Turing Eyes INT4 WebGPU alongside Open Pangram&apos;s public
                  EditLens checkpoints on all 16 DetectRL test splits (32,204 labeled examples;
                  recall measured at 5% or fewer false positives). These numbers apply to the
                  linked open checkpoints, not Pangram&apos;s closed commercial API. See the{" "}
                  <a href="/benchmarks/">full DetectRL benchmark table</a> for group breakdowns.
                </p>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Detector (Public Checkpoint)</th>
                      <th scope="col">All Splits AUROC</th>
                      <th scope="col">Recall (at ≤5% FPR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Turing Eyes INT4 (WebGPU)</th>
                      <td>98.16%</td>
                      <td>93.64%</td>
                    </tr>
                    <tr>
                      <th scope="row">Open Pangram EditLens Llama 3.2 3B (NF4)</th>
                      <td>97.90%</td>
                      <td>92.24%</td>
                    </tr>
                    <tr>
                      <th scope="row">Open Pangram EditLens RoBERTa-large</th>
                      <td>92.16%</td>
                      <td>70.20%</td>
                    </tr>
                  </tbody>
                </table>
              </article>

              <article className="privacy-block">
                <h2>Where Pangram and GPTZero are better</h2>
                <p>
                  Turing Eyes is not the right choice for every workflow. Pick{" "}
                  <strong>Pangram</strong> if you want AI image detection, very short post checks
                  under 50 words, or a cloud extension that works without a 2.93 GB local download
                  or WebGPU GPU. Pick <strong>GPTZero</strong> if you are an educator who needs
                  Google Docs writing replay, Canvas/Classroom LMS integrations, or institutional
                  reporting. Pick either paid service if you need commercial licensing or an
                  enterprise SLA, since Turing Eyes&apos; upstream weights are licensed CC
                  BY-NC-SA 4.0 for non-commercial use.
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
