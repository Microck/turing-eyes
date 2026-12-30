import { LEGACY_WEIGHTS_NOTE, MODEL_REPOS } from "../data/benchmarks";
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

export function PricingPage() {
  return (
    <div className="site-shell">
      <a href="#pricing-content" className="skip-link">
        Skip to pricing
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a href="/" className="brand-link" aria-label="Turing Eyes home">
            <BrandLockup size="header" trackPointer />
          </a>

          <nav className="site-nav" aria-label="Primary">
            <a href="/#platforms">Platforms</a>
            <a href="/benchmarks/">Benchmarks</a>
            <a href="/vs/pangram/">vs Pangram</a>
            <a href="/webgpu/">WebGPU</a>
            <a href="/pricing/" aria-current="page" className="is-current">
              Pricing
            </a>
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

      <main id="pricing-content">
        <section className="privacy-hero">
          <BayerHorizonBackdrop variant="hero" />
          <div className="container privacy-container">
            <a href="/" className="privacy-back-link">
              <ChevronLeftIcon size={14} />
              <span>Back to Turing Eyes</span>
            </a>

            <h1 className="privacy-title">Turing Eyes pricing: free extension, paid video checks</h1>
            <p className="privacy-updated">Updated December 30, 2026</p>

            <p className="privacy-lead">
              Checking posts for AI writing costs nothing and always will, because the detector
              runs locally on your GPU. Heimdall Eyes is an optional plan that checks the speech
              in YouTube videos on our servers for $8 or €8 a month, and it starts with a 7-day
              free trial.
            </p>

            <dl className="privacy-facts" aria-label="Pricing summary">
              <div className="privacy-fact-card">
                <dt>$0 / forever</dt>
                <dd>Unlimited local checks of posts, with no account or sign-up</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>$8 or €8 / month</dt>
                <dd>Heimdall Eyes video checks, with VAT included</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>7-day trial</dt>
                <dd>Free for 7 days or 40 videos, whichever comes first</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>200 videos</dt>
                <dd>New videos checked each month on Heimdall Eyes</dd>
              </div>
            </dl>
          </div>
        </section>

        <BayerDivider />

        <section className="privacy-body-section">
          <div className="container privacy-container">
            <div className="privacy-prose">
              <article className="privacy-block">
                <h2>What is included for free</h2>
                <p>
                  Every feature of the extension itself is included at $0: automatic feed badges on eleven
                  supported sites (X, LinkedIn, Reddit, Bluesky, Threads, Hacker News, Substack,
                  GitHub, Medium, YouTube, and Quora), right-click selection checks on any page,
                  tri-class Human / Assisted / AI breakdowns, customizable CRT and Classic badges,
                  a custom AI cutoff slider, and a local 24-hour reading log.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Why post checks stay free</h2>
                <p>
                  Cloud AI detectors charge monthly fees or per-word credits because they run
                  inference on remote servers for every post you scan. Turing Eyes downloads its
                  quantized 4B-parameter INT4 model once from Hugging Face and runs all inference
                  on your own desktop GPU over WebGPU, so there is no per-scan server cost.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Heimdall Eyes video checks</h2>
                <p>
                  Heimdall Eyes is launching soon. It checks whether the speech in a YouTube video
                  sounds human, written by AI, or edited by AI. A video is too large to analyse in
                  your browser, so our servers transcribe its audio and score the transcript on a
                  GPU, which is why this part is a paid plan.
                </p>
                <p>
                  The plan costs $8 a month, or €8 a month in the EU, with VAT included. Each
                  month covers 200 new videos. A video that anyone has already checked returns the
                  stored result instantly and does not count, and a check that fails is not
                  counted either.
                </p>
                <p>
                  Every subscription starts with a free trial that lasts 7 days or 40 videos,
                  whichever comes first. You add a card when you start the trial, and the first
                  charge happens when the 7 days end. If you reach 40 videos sooner, checks pause
                  until the trial ends, and you can start paying early to unlock the full 200.
                  Each person gets one trial.
                </p>
                <p>
                  <a href="https://polar.sh" target="_blank" rel="noopener noreferrer">
                    Polar
                    <ExternalArrowIcon size={11} />
                  </a>{" "}
                  is the merchant of record, so it handles checkout, tax, invoices, and your
                  license key, and you can cancel at any time from Polar&apos;s customer portal.
                  For billing questions, write to{" "}
                  <a href="mailto:turing-eyes@micr.dev">turing-eyes@micr.dev</a>.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Licenses</h2>
                <p>
                  The extension source code is open source under the{" "}
                  <a
                    href="https://github.com/Microck/turing-eyes/blob/main/LICENSE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    AGPL-3.0 license
                    <ExternalArrowIcon size={11} />
                  </a>
                  . Turing 4B and Turing 9B weights are trained clean-room from Qwen3.5
                  (Apache-2.0) and published on Hugging Face (
                  <a href={MODEL_REPOS.te4bInt4} target="_blank" rel="noopener noreferrer">
                    4B INT4
                    <ExternalArrowIcon size={11} />
                  </a>
                  ,{" "}
                  <a href={MODEL_REPOS.te4b} target="_blank" rel="noopener noreferrer">
                    4B BF16
                    <ExternalArrowIcon size={11} />
                  </a>
                  ,{" "}
                  <a href={MODEL_REPOS.te9b} target="_blank" rel="noopener noreferrer">
                    9B
                    <ExternalArrowIcon size={11} />
                  </a>
                  ) under CC BY-NC-SA 4.0 for free non-commercial use; commercial rights are owned
                  by Turing Eyes (and available on request via{" "}
                  <a href="mailto:turing-eyes@micr.dev">turing-eyes@micr.dev</a>).{" "}
                  {LEGACY_WEIGHTS_NOTE} Those older weights are archived on{" "}
                  <a
                    href={MODEL_REPOS.legacyMesmer4b}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Hugging Face
                    <ExternalArrowIcon size={11} />
                  </a>
                  . If you need a
                  commercial SLA, enterprise API, or institutional plagiarism workflow, a paid
                  cloud detector such as Pangram or GPTZero is a better fit. See{" "}
                  <a href="/vs/pangram/">Turing Eyes vs Pangram and GPTZero</a>.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Requirements</h2>
                <p>
                  Turing Eyes requires a desktop browser with WebGPU and hardware acceleration
                  enabled (Chrome, Chromium browsers, or Firefox) and about 2.90 GB of free disk
                  space for the one-time model cache. You can clear the cached model anytime from
                  Settings.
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
            <a href="/vs/pangram/">vs Pangram</a>
            <a href="/webgpu/">WebGPU</a>
            <a href="/pricing/" aria-current="page">Pricing</a>
            <a href="/privacy/">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
