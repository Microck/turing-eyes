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

export function WebGpuGuidePage() {
  return (
    <div className="site-shell">
      <a href="#webgpu-content" className="skip-link">
        Skip to WebGPU guide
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
            <a href="/webgpu/" aria-current="page" className="is-current">
              WebGPU
            </a>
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

      <main id="webgpu-content">
        <section className="privacy-hero">
          <BayerHorizonBackdrop variant="hero" />
          <div className="container privacy-container">
            <a href="/" className="privacy-back-link">
              <ChevronLeftIcon size={14} />
              <span>Back to Turing Eyes</span>
            </a>

            <h1 className="privacy-title">
              Run an AI text detector locally in your browser with WebGPU
            </h1>
            <p className="privacy-updated">Updated December 30, 2026</p>

            <p className="privacy-lead">
              You can run a 4-billion-parameter AI writing detector completely locally inside
              desktop Chrome, Chromium, or Firefox over WebGPU without sending any text to a
              server. Turing Eyes downloads a 2.90 GB INT4 model once into browser storage and
              runs inference directly on your GPU using custom WGSL shaders.
            </p>

            <dl className="privacy-facts" aria-label="WebGPU runtime specs">
              <div className="privacy-fact-card">
                <dt>4B INT4</dt>
                <dd>Turing 4B INT4 (clean-room Qwen3.5-4B-Base backbone)</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>2.90 GB</dt>
                <dd>98 cached files downloaded once from Hugging Face</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>358 ms</dt>
                <dd>Median warm scan for 50-70 word posts on a GTX 1660 SUPER</dd>
              </div>
              <div className="privacy-fact-card">
                <dt>0 bytes</dt>
                <dd>Post text or scan results sent off your device</dd>
              </div>
            </dl>
          </div>
        </section>

        <BayerDivider />

        <section className="privacy-body-section">
          <div className="container privacy-container">
            <div className="privacy-prose">
              <article className="privacy-block">
                <h2>How Turing Eyes runs locally in the browser</h2>
                <p>
                  Instead of calling a cloud API, Turing Eyes runs one shared WebGPU worker inside
                  the extension. Visible posts of 50 words or more are queued as you scroll,
                  tokenized locally, and scored into three probabilities: Human, Assisted, and AI.
                  Each inference window supports up to 1,023 text tokens and 512 sentences.
                </p>
                <p>
                  To fit comfortably in consumer browser VRAM, Turing Eyes quantizes the
                  full-precision BF16 projections directly to signed INT4 in groups of 32, splits
                  INT8 embeddings across 61 shards, and keeps layer norms and the compact 61 KB
                  document classifier head in FP32. Custom WGSL compute shaders execute the
                  forward pass without requiring Python, Docker, or a local server.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Measured browser latency</h2>
                <p>
                  In Chromium on a GTX 1660 SUPER, the first scan takes about 7.5 seconds to load
                  weights and compile WGSL shaders (excluding the one-time download). After
                  warm-up, the median scan time is 358 ms for 50 to 70 word posts, and 1.02
                  seconds for a 205-word post. Timing varies by GPU and driver.
                </p>
              </article>

              <article className="privacy-block">
                <h2>Ready-to-use extension vs building your own</h2>
                <p>
                  If you want to build a custom browser pipeline from scratch, you can pair
                  Transformers.js with an ONNX classifier over WebGPU. If you want an audited,
                  ready-to-use extension with feed badges across 11 sites, right-click checks on
                  any page, and published{" "}
                  <a href="/benchmarks/">benchmarks</a>, install Turing
                  Eyes directly or inspect the{" "}
                  <a
                    href={SITE_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WebGPU runtime source on GitHub
                    <ExternalArrowIcon size={11} />
                  </a>{" "}
                  and{" "}
                  <a
                    href="https://huggingface.co/Microck/turing-4b-int4"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Turing 4B INT4 weights on Hugging Face
                    <ExternalArrowIcon size={11} />
                  </a>
                  . If you have no suitable GPU, a cloud detector may fit better: see{" "}
                  <a href="/vs/pangram/">how Turing Eyes compares with Pangram and GPTZero</a>.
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
            <a href="/webgpu/" aria-current="page">WebGPU</a>
            <a href="/pricing/">Pricing</a>
            <a href="/privacy/">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
