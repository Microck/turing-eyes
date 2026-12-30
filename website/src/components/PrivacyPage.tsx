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
              <a href="/benchmarks/">Benchmarks</a>
              <a href="/vs/pangram/">vs Pangram</a>
              <a href="/webgpu/">WebGPU</a>
              <a href="/pricing/">Pricing</a>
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
              <p className="privacy-updated">Updated December 30, 2026</p>

              <p className="privacy-lead">
                Turing Eyes checks text for signs of AI writing on your device. Scanning is
                fully local, and the extension never sends posts, comments, selected text,
                or scan results automatically. Text leaves your device only if you choose to
                report a wrong verdict. Heimdall Eyes, the optional paid video plan, sends
                the YouTube videos you choose to our servers. Both are described below.
                Turing Eyes has no ads, analytics, or tracking.
              </p>

              <dl className="privacy-facts" aria-label="Privacy summary">
                <div className="privacy-fact-card">
                  <dt>0 bytes</dt>
                  <dd>Post text or scan results sent automatically</dd>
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
                  <h2>Wrong-verdict reports</h2>
                  <p>
                    If you think a verdict is wrong, you can report it from the thumbs-down
                    icon in the result. This is optional. The extension sends nothing until
                    you click the icon, see the text that will be sent, and choose{" "}
                    <strong>Send report</strong>.
                  </p>
                  <p>
                    Before showing you the text, the extension removes the @handles, web
                    links, and email addresses it recognizes. This can miss some personal
                    details, so check the text and choose <strong>Edit</strong> to remove
                    anything else you do not want to send.
                  </p>
                  <p>
                    A report contains the text as you reviewed or edited it, the verdict, its
                    scores, the cutoff, your custom threshold if you set one, the number of
                    sections scanned, the reasons you selected, including what you think the
                    verdict should have been, the name of the platform (or a note that the
                    text was a selection), and the model and extension versions. It does not
                    include your account handle, the page address, the author&apos;s name, or
                    cookies. The name of a person can still appear if it is part of the text.
                  </p>
                  <p>
                    The Turing Eyes API stores the report, a hash of its text, its word count,
                    when it was first and last sent, and how many times the same text was
                    reported. Reports are used to evaluate and improve future Turing models
                    (including calibration and training) and are kept for up to 12 months.
                    Your IP address is used briefly to limit how many reports can be sent
                    and is not stored with them. The API runs on Cloudflare and stores
                    reports in a Neon database. <strong>Hide</strong>, in the same panel,
                    hides the badge on that post and sends nothing.
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>Model downloads</h2>
                  <p>
                    When you start the download, your browser fetches about 2.9 GB of{" "}
                    <a
                      href="https://huggingface.co/Microck/turing-4b-int4"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      model files from Hugging Face
                      <ExternalArrowIcon size={11} />
                    </a>
                    . The extension uses the browser&apos;s{" "}
                    <code>unlimitedStorage</code> permission solely to cache these local
                    model weights in browser storage without quota eviction, and may
                    request missing files again if a download was interrupted. The file
                    hosts receive ordinary network information such as your IP address and
                    the requested file name. These requests omit account cookies and
                    scanned text. See{" "}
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
                  <h2>Heimdall Eyes video checks</h2>
                  <p>
                    Heimdall Eyes is an optional paid plan that is launching soon. When you
                    check a video with it, the extension sends the YouTube video ID and your
                    license key to our API. It never sends post text, your browsing history,
                    or anything else from the page.
                  </p>
                  <p>
                    Our servers fetch the video&apos;s audio through a conversion service,
                    transcribe it, and score the transcript on a GPU. We store the transcript
                    and the result under the video ID so that the next person who checks the
                    same video gets the answer straight away. These records describe public
                    videos and are not linked to you. For each subscription we also store how
                    many new videos it has checked in the current billing period, so the
                    monthly limit can be applied. To check a license key, we keep a hash of
                    it alongside its subscription ID for up to 24 hours. Your IP address is
                    used to slow down repeated failed attempts, and we do not store it.
                  </p>
                  <p>
                    The service runs on Cloudflare, Neon, and Modal, and SaveNow converts the
                    audio.{" "}
                    <a
                      href="https://polar.sh/legal/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Polar
                      <ExternalArrowIcon size={11} />
                    </a>{" "}
                    handles checkout, payment details, and the email address you buy with, and
                    issues your license key. We never see your card details.
                  </p>
                </article>

                <article className="privacy-block">
                  <h2>How data is used</h2>
                  <p>
                    Turing Eyes uses browser data only to provide the scanning, badge,
                    summary, and reporting features described here. It never sells data,
                    uses it for advertising, or trains models on your browsing or scanned
                    posts. Only wrong-verdict reports you explicitly choose to send may be
                    used to evaluate and improve future Turing models, and they are deleted
                    within 12 months. Turing Eyes complies with the Limited Use restrictions
                    in the{" "}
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
                    For privacy or billing questions, write to{" "}
                    <a href="mailto:turing-eyes@micr.dev">turing-eyes@micr.dev</a>. Please
                    leave private text and account details out of reports. For general
                    technical bugs,{" "}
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
