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

export function PrivacyPage() {
  return (
      <div className="site-shell">
        <a href="#privacy-content" className="skip-link">
          Skip to privacy policy
        </a>

        <header className="site-header">
          <div className="container header-inner">
            <a href="/" className="brand-link" aria-label="Turing Eyes home">
              <BrandLockup size="header" trackPointer />
            </a>

            <nav className="site-nav" aria-label="Primary">
              <a href="/#platforms">Platforms</a>
              <a href="/#toolbar">Toolbar</a>
              <a href="/#badges">Badges</a>
              <a href="/benchmarks/">Benchmarks</a>
              <a href="/privacy/" aria-current="page" className="is-current">
                Privacy
              </a>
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

        <main id="privacy-content">
          <section className="privacy-hero">
            <BayerHorizonBackdrop variant="hero" />
            <div className="container privacy-container">
              <a href="/" className="privacy-back-link">
                <ChevronLeftIcon size={14} />
                <span>Back to Turing Eyes</span>
              </a>

              <h1 className="privacy-title">Turing Eyes privacy policy</h1>
              <p className="privacy-updated">Updated December 14, 2026</p>

              <p className="privacy-lead">
                Turing Eyes checks text for signs of AI writing on your device. It does
                not send posts, comments, selected text, or scan results to a server. It
                has no ads, analytics, or tracking.
              </p>

              <dl className="privacy-facts" aria-label="Privacy summary">
                <div className="privacy-fact-card">
                  <dt>0 bytes</dt>
                  <dd>Post text or scan results sent off your device</dd>
                </div>
                <div className="privacy-fact-card">
                  <dt>100 in RAM</dt>
                  <dd>Recent inputs kept in memory only, cleared after 15 min or pause</dd>
                </div>
                <div className="privacy-fact-card">
                  <dt>480 records</dt>
                  <dd>Local timestamps, scores, and verdicts with no text, URLs, or authors</dd>
                </div>
                <div className="privacy-fact-card">
                  <dt>~2.9 GB</dt>
                  <dd>Model files fetched once from Hugging Face without cookies</dd>
                </div>
              </dl>
            </div>
          </section>

          <BayerDivider />

          <section className="privacy-body-section">
            <div className="container privacy-container">
              <div className="privacy-prose">
                <article className="privacy-block">
                  <h2>What the extension reads</h2>
                  <p>
                    When you enable scanning, Turing Eyes reads visible posts and comments
                    on the supported sites you choose. On supported profile pages, it summarizes the posts it scans. It uses the page layout to place
                    badges next to the right posts. You can turn individual sites or all
                    automatic scans off in the popup.
                  </p>
                  <p>
                    If you enable the right-click option, Turing Eyes reads the text you
                    select when you choose the check command. It uses temporary access to
                    that tab to display the result.
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>What stays on your device</h2>
                  <p>
                    Turing Eyes processes text in memory. The detector keeps up to 100
                    recent inputs and results in memory to avoid repeating scans. It
                    releases that cache when you turn scanning off or after 15 minutes
                    without a request. The extension does not write post text or
                    selections to disk.
                  </p>
                  <p>
                    The browser stores your preferences and up to 480 recent scan records.
                    Each record contains a timestamp, scores, and a verdict. The log does
                    not include text, page addresses, or author names. The dashboard shows
                    the last 24 hours. Older entries are removed when a new result is
                    logged, so they can remain on disk between scans. The browser also
                    keeps temporary loading and scan status for the current session.
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>Model downloads</h2>
                  <p>
                    When you start the download, your browser fetches about 2.9 GB of{" "}
                    <a
                      href="https://huggingface.co/Microck/turing-eyes-int4"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      model files from Hugging Face
                      <ExternalArrowIcon size={11} />
                    </a>
                    . The browser caches the files locally and may request missing files
                    again. The file hosts receive ordinary network information such as
                    your IP address and the requested file name. These requests omit
                    account cookies and scanned text. See{" "}
                    <a
                      href="https://huggingface.co/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Hugging Face&apos;s privacy policy
                      <ExternalArrowIcon size={11} />
                    </a>
                    .
                  </p>
                  <p>
                    Choose <strong>Settings</strong> and then{" "}
                    <strong>Clear cached model</strong> to remove the downloaded files
                    and stop scanning. To remove the extension and its stored preferences
                    and scan log, uninstall Turing Eyes.
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>How data is used</h2>
                  <p>
                    Turing Eyes uses browser data only to provide the scanning, badge, and
                    summary features described here. It does not sell or share that data,
                    use it for advertising, or train models on it. Turing Eyes complies
                    with the Limited Use restrictions in the{" "}
                    <a
                      href="https://developer.chrome.com/docs/webstore/program-policies/policies#limited_use"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Chrome Web Store User Data Policy
                      <ExternalArrowIcon size={11} />
                    </a>
                    .
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>Contact</h2>
                  <p>
                    For privacy questions, use the developer contact on the Turing Eyes
                    store listing. Please leave private text and account details out of
                    reports. For general technical bugs,{" "}
                    <a
                      href="https://github.com/Microck/turing-eyes/issues/new"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      open a public issue on GitHub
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
              <a href="/benchmarks/">Benchmarks</a>
              <a href="/vs/pangram/">vs Pangram</a>
              <a href="/webgpu/">WebGPU</a>
              <a href="/pricing/">Pricing</a>
              <a href="/">Home</a>
              <a href={SITE_LINKS.chrome} target="_blank" rel="noopener noreferrer">
                Chrome
              </a>
              <a href={SITE_LINKS.firefox} target="_blank" rel="noopener noreferrer">
                Firefox
              </a>
              <a href={SITE_LINKS.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
              <a href="/privacy/" aria-current="page">
                Privacy
              </a>
            </div>
          </div>
        </footer>
      </div>
  );
}
