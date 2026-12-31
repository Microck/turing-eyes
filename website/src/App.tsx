import { useState, useEffect } from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { SkulletProvider, SkeletonBox } from "skullet/react";
import {
  DEFAULT_BADGE_PREFS,
  previewScore,
  SITE_LINKS,
  type BadgePreferences,
  type ScoringMode,
} from "./data/content";
import { TuringBadge } from "./components/BadgeAndBreakdown";
import { CustomizeAndSelectionDemo } from "./components/CustomizeAndSelectionDemo";
import { HeroFeedDemo, type DemoPlatform } from "./components/HeroFeedDemo";
import {
  BrandLockup,
  ChromeIcon,
  ExternalArrowIcon,
  FirefoxIcon,
  PlatformIcon,
} from "./components/Icons";
import { BayerDivider, BayerHorizonBackdrop } from "./components/BayerPageGraphics";
import { PlatformShowcase } from "./components/PlatformShowcase";
import { ToolbarDemo } from "./components/ToolbarDemo";

import { Benchmarks } from "./components/Benchmarks";

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

const SKULLET_THEME = {
  dark: {
    base: "oklch(0.24 0.006 265)",
    highlight: "oklch(0.32 0.006 265)",
  },
  animation: "pulse" as const,
  speed: "slow" as const,
  radius: "6px",
};

function readShouldPlayIntro(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const seen = window.sessionStorage.getItem("turing-eyes-seen-intro");
    if (seen) return false;
    window.sessionStorage.setItem("turing-eyes-seen-intro", "1");
    return true;
  } catch {
    return false;
  }
}

function AppContent({ detailed }: { detailed: boolean }) {
  const reducedMotion = useReducedMotion();
  const [playIntro] = useState(() => !detailed && readShouldPlayIntro());
  const [preparing, setPreparing] = useState(() => typeof window !== "undefined" && !detailed);
  useEffect(() => {
    if (detailed) return;
    const finish = () => setPreparing(false);
    const timeout = window.setTimeout(finish, 300);
    document.fonts.ready.then(finish);
    return () => window.clearTimeout(timeout);
  }, []);
  const [cutoff, setCutoff] = useState(70);
  const [mode, setMode] = useState<ScoringMode>("automatic");
  const [prefs, setPrefs] = useState<BadgePreferences>(DEFAULT_BADGE_PREFS);
  const [heroPlatform, setHeroPlatform] = useState<DemoPlatform>("x");

  const heroEnter = (step: number) =>
    playIntro && !reducedMotion
      ? {
          initial: {
            opacity: 0,
            transform: "translateY(10px)",
          },
          animate: {
            opacity: 1,
            transform: "translateY(0px)",
          },
          transition: {
            duration: 0.34,
            delay: step * 0.06,
            ease: EASE_OUT_STRONG,
          },
        }
      : {
          initial: false as const,
        };

  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a href={detailed ? "/" : "#top"} className="brand-link" aria-label="Turing Eyes home">
            <BrandLockup size="header" trackPointer />
          </a>

          <nav className="site-nav" aria-label="Primary">
            <a href="/#platforms">Platforms</a>
            <a href="/benchmarks/" aria-current={detailed ? "page" : undefined}>Benchmarks</a>
            <a href="/vs/pangram/">vs Pangram</a>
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

      <main id="main-content">
        {detailed ? <Benchmarks detailed /> : <>
        <section id="top" className="hero-section">
          <BayerHorizonBackdrop variant="hero" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <motion.h1 className="hero-title" {...heroEnter(0)}>
                Spot AI writing as you scroll.
              </motion.h1>
              <motion.p className="hero-lead" {...heroEnter(1)}>
                Turing Eyes is a free, open-source browser extension that detects AI
                writing on eleven social and reading sites. The model runs on your
                device, and no text leaves it during scanning.
              </motion.p>

              <motion.div className="hero-actions" {...heroEnter(2)}>
                <a
                  href={SITE_LINKS.chrome}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <ChromeIcon size={16} />
                  <span>Add to Chrome</span>
                </a>
                <a
                  href={SITE_LINKS.firefox}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <FirefoxIcon size={16} />
                  <span>Add to Firefox</span>
                </a>
              </motion.div>

              <motion.div className="hero-meta-links" {...heroEnter(3)}>
                <a
                  href={SITE_LINKS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-quiet-link"
                >
                  <PlatformIcon id="github" size={14} />
                  <span>Source on GitHub</span>
                  <ExternalArrowIcon size={11} />
                </a>
              </motion.div>

              <motion.div
                className="hero-legend"
                aria-label="Badge categories"
                {...heroEnter(4)}
              >
                <div className="hero-legend-row">
                  <TuringBadge category="ai" score={previewScore("ai", mode)} prefs={prefs} asDisplay />
                  <span>High AI writing score</span>
                </div>
                <div className="hero-legend-row">
                  <TuringBadge category="assisted" score={previewScore("assisted", mode)} prefs={prefs} asDisplay />
                  <span>Mixed human and AI signals</span>
                </div>
                <div className="hero-legend-row">
                  <TuringBadge category="human" score={previewScore("human", mode)} prefs={prefs} asDisplay />
                  <span>Low AI score on this post</span>
                </div>
              </motion.div>
            </div>

            <motion.div className="hero-demo-motion" {...heroEnter(2)}>
              {preparing ? (
                <div className="feed-skeleton" role="status" aria-label="Loading the feed preview">
                  <SkeletonBox width="45%" height={26} />
                  <SkeletonBox width="100%" height={124} />
                  <SkeletonBox width="100%" height={96} />
                </div>
              ) : (
                <HeroFeedDemo
                  prefs={prefs}
                  mode={mode}
                  cutoff={cutoff}
                  onModeChange={setMode}
                  activePlatform={heroPlatform}
                  onPlatformChange={setHeroPlatform}
                />
              )}
            </motion.div>
          </div>
        </section>

        <BayerDivider />
        <section id="platforms" className="platforms-section">
          <div className="container">
            <div className="platforms-head">
              <h2 className="section-title">Eleven supported sites</h2>
              <p className="section-copy">
                Turing Eyes checks posts of 50 words or more on each site below. On
                YouTube, it checks comments.
              </p>
            </div>

            <PlatformShowcase prefs={prefs} mode={mode} cutoff={cutoff} />
          </div>
        </section>

        <BayerDivider />
        <section id="toolbar" className="toolbar-section">
          <div className="container toolbar-grid">
            <div className="toolbar-copy">
              <h2 className="section-title">Set your own cutoff.</h2>
              <p className="section-copy">
                Select Customize and move the AI cutoff slider to choose when posts get flagged, scrub across
                24 hours of peak readings, or toggle individual sites off. In custom
                mode, AI and Assisted scores count together against your cutoff.
              </p>
              <p className="section-copy">
                Turning Scan posts off pauses feed checks right away while keeping the
                downloaded model on your device.
              </p>

              <dl className="spec-list">
                <div className="spec-row">
                  <dt>50 words</dt>
                  <dd>Minimum post length scored in feeds</dd>
                </div>
                <div className="spec-row">
                  <dt>Text only</dt>
                  <dd>Scores describe the writing, never the author. Supported profile pages show a summary of the posts scanned</dd>
                </div>
                <div className="spec-row">
                  <dt>2.90 GB</dt>
                  <dd>Cached once in browser storage for local WebGPU inference</dd>
                </div>
              </dl>
            </div>

            <ToolbarDemo
              cutoff={cutoff}
              mode={mode}
              onCutoffChange={setCutoff}
              onModeChange={setMode}
              prefs={prefs}
              onPrefsChange={setPrefs}
            />
          </div>
        </section>

        <BayerDivider />
        <section id="badges" className="badges-section">
          <div className="container">
            <div className="badges-head">
              <h2 className="section-title">
                Customize badges and check selected text anywhere.
              </h2>
              <p className="section-copy">
                Switch between CRT and Classic badges, pick a dithered, solid, or
                borderless outline. Turn on right-click checks in settings to score 50 or
                more highlighted words on other pages.
              </p>
            </div>

            <CustomizeAndSelectionDemo
              prefs={prefs}
              onPrefsChange={setPrefs}
              mode={mode}
              cutoff={cutoff}
            />
          </div>
        </section>

        <BayerDivider />
        <Benchmarks />
        <BayerDivider />
        <section id="requirements" className="closing-section">
          <BayerHorizonBackdrop variant="closing" />
          <div className="container closing-grid">
            <div className="closing-facts">
              <h2 className="section-title">Requirements and limits</h2>

              <div className="limit-blocks">
                <div className="limit-item">
                  <h3>2.90 GB local model download</h3>
                  <p>
                    Before scanning starts, Turing Eyes downloads its 2.90 GB model once
                    into browser storage and runs inference{" "}
                    <a href="/webgpu/" className="inline-doc-link">
                      locally over WebGPU
                    </a>
                    . No post text leaves your machine during scanning. Read the{" "}
                    <a href="/privacy/" className="inline-doc-link">
                      privacy policy
                    </a>{" "}
                    for exact storage details.
                  </p>
                </div>

                <div className="limit-item">
                  <h3>Scores are not proof of authorship</h3>
                  <p>
                    Percentages report model scores rather than the share of a post
                    written by AI. No detector can prove who wrote a text, so never use a
                    result as the only evidence against anyone.
                  </p>
                </div>

                <div className="limit-item">
                  <h3>English-focused evaluation</h3>
                  <p>
                    Testing focused on English posts, so reliability varies on other
                    languages, very short passages, and text heavily edited by hand.
                  </p>
                </div>
              </div>
            </div>

            <aside className="closing-install-panel" aria-label="Install Turing Eyes">
              <div className="closing-install-inner">
                <h3 className="closing-install-title">Install Turing Eyes</h3>
                <p className="closing-install-copy">
                  Runs in desktop Chrome, Chromium browsers, and Firefox with WebGPU
                  enabled. The extension is free. See{" "}
                  <a href="/pricing/" className="inline-doc-link">
                    what is included
                  </a>
                  .
                </p>

                <div className="closing-cta-stack">
                  <a
                    href={SITE_LINKS.chrome}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary btn-primary--full"
                  >
                    <ChromeIcon size={16} />
                    <span>Add to Chrome</span>
                  </a>
                  <a
                    href={SITE_LINKS.firefox}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary btn-primary--full"
                  >
                    <FirefoxIcon size={16} />
                    <span>Add to Firefox</span>
                  </a>
                  <a
                    href={SITE_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="closing-github-link"
                  >
                    <PlatformIcon id="github" size={14} />
                    <span>View source on GitHub</span>
                    <ExternalArrowIcon size={11} />
                  </a>
                </div>

                <dl className="closing-meta">
                  <div>
                    <dt>Browsers</dt>
                    <dd>Chrome, Chromium, Firefox</dd>
                  </div>
                  <div>
                    <dt>Runtime</dt>
                    <dd>Local WebGPU</dd>
                  </div>
                  <div>
                    <dt>Storage</dt>
                    <dd>2.90 GB one-time cache</dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        </section>
        </>}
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
            <a href="/#requirements">Limits</a>
            <a href={SITE_LINKS.chrome} target="_blank" rel="noopener noreferrer">
              Chrome
            </a>
            <a href={SITE_LINKS.firefox} target="_blank" rel="noopener noreferrer">
              Firefox
            </a>
            <a href={SITE_LINKS.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href="/benchmarks/" aria-current={detailed ? "page" : undefined}>Benchmarks</a>
            <a href="/vs/pangram/">vs Pangram</a>
            <a href="/webgpu/">WebGPU</a>
            <a href="/pricing/">Pricing</a>
            <a href="/privacy/">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App({ detailed }: { detailed?: boolean } = {}) {
  const isDetailed =
    detailed ?? (typeof location !== "undefined" && location.pathname.startsWith("/benchmarks/"));
  return (
    <MotionConfig reducedMotion="user">
      <SkulletProvider mode="dark" theme={SKULLET_THEME}>
        <AppContent detailed={isDetailed} />
      </SkulletProvider>
    </MotionConfig>
  );
}

export default App;
