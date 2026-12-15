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

            <h1 className="privacy-title">Turing Eyes pricing: free and open source</h1>
            <p className="privacy-updated">Updated December 15, 2026</p>

            <p className="privacy-lead">
              Turing Eyes costs $0 forever. There is no subscription, no account, no API key,
              and no daily scan or word limit because the detector runs locally on your GPU
              over WebGPU.
            </p>

            <dl className="privacy-facts" aria-label="Pricing summary">
              <div className="privacy-fact-card">
                <dt>$0 / forever</dt>
                <dd>No monthly plan, credit packs, or paid tiers</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>Unlimited</dt>
                <dd>No daily scan caps or monthly word limits on 50+ word posts</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>0 accounts</dt>
                <dd>No sign-up, login, or tracking required to install and scan</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>2.93 GB once</dt>
                <dd>Cached in browser storage for local WebGPU inference</dd>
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
                  Every feature in Turing Eyes is included at $0: automatic feed badges on eleven
                  supported sites (X, LinkedIn, Reddit, Bluesky, Threads, Hacker News, Substack,
                  GitHub, Medium, YouTube, and Quora), right-click selection checks on any page,
                  tri-class Human / Assisted / AI breakdowns, customizable CRT and Classic badges,
                  a custom AI cutoff slider, and a local 24-hour reading log.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Why there is no subscription</h2>
                <p>
                  Cloud AI detectors charge monthly fees or per-word credits because they run
                  inference on remote servers for every post you scan. Turing Eyes downloads its
                  quantized 4B-parameter INT4 model once from Hugging Face and runs all inference
                  on your own desktop GPU over WebGPU, so there is no per-scan server cost.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Licenses and non-commercial terms</h2>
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
                  . The quantized model weights on{" "}
                  <a
                    href="https://huggingface.co/Microck/turing-eyes-int4"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Hugging Face
                    <ExternalArrowIcon size={11} />
                  </a>{" "}
                  are derived from Mesmertech&apos;s Mesmer AI Detector 4B under{" "}
                  <strong>CC BY-NC-SA 4.0</strong> (non-commercial use only). If you need a
                  commercial SLA, enterprise API, or institutional plagiarism workflow, a paid
                  cloud detector such as Pangram or GPTZero is a better fit. See{" "}
                  <a href="/vs/pangram/">Turing Eyes vs Pangram and GPTZero</a>.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Requirements</h2>
                <p>
                  Turing Eyes requires a desktop browser with WebGPU and hardware acceleration
                  enabled (Chrome, Chromium browsers, or Firefox) and about 2.93 GB of free disk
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
