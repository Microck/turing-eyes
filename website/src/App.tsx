import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SkulletProvider } from "skullet/react";
import {
  AUTO_CUTOFF,
  BREAKDOWN_WARNING,
  DEFAULT_BADGE_PREFS,
  classifyScores,
  type BadgePreferences,
  type PlatformId,
  type PostScores,
  type ScoringMode,
} from "./data/content";
import { TuringBadge } from "./components/BadgeAndBreakdown";
import { CustomizeAndSelectionDemo } from "./components/CustomizeAndSelectionDemo";
import { HeroFeedDemo, type DemoPlatform } from "./components/HeroFeedDemo";
import { BAR_MASK_DENSE, BayerHorizon, BayerPlate } from "./components/BayerPageGraphics";
import { PlatformIcon } from "./components/Icons";
import { PlatformShowcase } from "./components/PlatformShowcase";
import { ToolbarDemo } from "./components/ToolbarDemo";

import { SiteLayout, InstallButtons } from "./components/SiteLayout";
import { BenchmarksSummary } from "./components/Benchmarks";

const SKULLET_THEME = {
  dark: {
    base: "var(--d-control)",
    highlight: "var(--d-hover)",
  },
  radius: "4px",
  animation: "shimmer" as const,
  speed: "slow" as const,
};

const CUTOFF_SAMPLES: readonly {
  id: string;
  platform: PlatformId;
  excerpt: string;
  scores: PostScores;
}[] = [
  {
    id: "li",
    platform: "linkedin",
    excerpt: "We now have six chairs, a coffee pot and a Thursday book group...",
    scores: { ai: 38, assisted: 54, human: 8 },
  },
  {
    id: "x",
    platform: "x",
    excerpt: "A record shop in Leeds just turned its slowest night into a sold out event...",
    scores: { ai: 62, assisted: 18, human: 20 },
  },
  {
    id: "sub",
    platform: "substack",
    excerpt: "I got to the Crown at 7.15 on a wet Tuesday. Three men in orange jackets...",
    scores: { ai: 21, assisted: 53, human: 26 },
  },
  {
    id: "med",
    platform: "medium",
    excerpt: "The first photo was an accident. I was testing a secondhand camera...",
    scores: { ai: 34, assisted: 24, human: 42 },
  },
];

function CutoffLivePreview({
  mode,
  cutoff,
  prefs,
}: {
  mode: ScoringMode;
  cutoff: number;
  prefs: BadgePreferences;
}) {
  const activeCutoff = mode === "automatic" ? AUTO_CUTOFF : cutoff;
  return (
    <div
      className="cutoff-live"
      style={{ "--bar-mask-dense": BAR_MASK_DENSE } as CSSProperties}
    >
      <div className="cutoff-live-head">
        <span>Live verdict preview</span>
        <span className="cutoff-live-rule">
          {mode === "automatic" ? `Automatic · ${AUTO_CUTOFF}%` : `Custom · ${cutoff}%`}
        </span>
      </div>
      <ol className="cutoff-live-list">
        {CUTOFF_SAMPLES.map((item) => {
          const info = classifyScores(item.scores, mode, cutoff);
          const meter = mode === "automatic" ? info.displayValue : item.scores.ai + item.scores.assisted;
          return (
            <li key={item.id} className="cutoff-live-row" data-verdict={info.category}>
              <div className="cutoff-live-top">
                <span className="cutoff-live-excerpt">
                  <PlatformIcon id={item.platform} size={13} />
                  <span>{item.excerpt}</span>
                </span>
                <TuringBadge
                  category={info.category}
                  score={info.badgeValue}
                  prefs={prefs}
                  surface="dark"
                  asDisplay
                />
              </div>
              <div className="cutoff-live-meter-row">
                <span className="cutoff-live-track" aria-hidden="true">
                  <span className="cutoff-live-bar" style={{ width: `${Math.min(100, meter)}%` }}>
                    <span className="cutoff-live-fill" />
                  </span>
                  <span className="cutoff-live-mark" style={{ left: `${activeCutoff}%` }} />
                </span>
                <span className="cutoff-live-val">{Math.round(meter)}%</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function App() {
  const [cutoff, setCutoff] = useState(70);
  const [mode, setMode] = useState<ScoringMode>("automatic");
  const [prefs, setPrefs] = useState<BadgePreferences>(DEFAULT_BADGE_PREFS);
  const [heroPlatform, setHeroPlatform] = useState<DemoPlatform>("x");

  const intro = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("turing-eyes-seen-intro")) return;
      sessionStorage.setItem("turing-eyes-seen-intro", "1");
    } catch {
      return;
    }
    intro.current!.classList.add("intro");
  }, []);

  return (
    <SkulletProvider mode="dark" theme={SKULLET_THEME} reveal="smart">
      <SiteLayout route="home">
      <section id="top" className="hero-section">
        <BayerHorizon />
        <div className="container hero-grid" ref={intro}>
          <div className="hero-copy">
            <h1 className="hero-title">
              Spot AI writing as you scroll.
            </h1>
            <p className="hero-lead">
              This free, open-source extension checks posts locally on your GPU.
            </p>

            <InstallButtons />
          </div>

          <div className="hero-example">
            <HeroFeedDemo
              prefs={prefs}
              mode={mode}
              cutoff={cutoff}
              onModeChange={setMode}
              activePlatform={heroPlatform}
              onPlatformChange={setHeroPlatform}
            />
          </div>
        </div>
      </section>

      <section id="platforms" className="platforms-section">
        <div className="container">
          <div className="platforms-head">
            <h2 className="section-title">Eleven supported sites</h2>
            <p className="section-copy">
              Turing Eyes checks posts of at least 50 words, including YouTube comments.
            </p>
          </div>

          <PlatformShowcase prefs={prefs} mode={mode} cutoff={cutoff} />
        </div>
      </section>

      <section id="toolbar" className="toolbar-section">
        <div className="container toolbar-grid">
          <div className="toolbar-copy">
            <h2 className="section-title">Set your own cutoff.</h2>
            <p className="section-copy">
              In custom mode, Turing Eyes adds the AI and Assisted scores and flags posts that meet your cutoff.
            </p>
            <CutoffLivePreview mode={mode} cutoff={cutoff} prefs={prefs} />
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

      <section id="badges" className="badges-section">
        <div className="container">
          <div className="badges-head">
            <h2 className="section-title">
              Badges and text selection
            </h2>
            <p className="section-copy">
              On any page, select at least 50 words and right-click to check the passage.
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

      <section id="benchmarks" className="band"><BenchmarksSummary /></section>
      <section id="requirements" className="closing-section">
        <div className="container closing-grid">
          <div>
            <h2 className="section-title">Install Turing Eyes</h2>
            <InstallButtons />
          </div>
          <div className="closing-spec">
            <p>Use Chrome, Chromium or Firefox on desktop with <a href="/webgpu/">WebGPU</a> enabled. The model downloads once and takes 2.90 GB.</p>
            <p>Testing focused on English. {BREAKDOWN_WARNING} <a href="/manifesto/">Read the manifesto</a>.</p>
          </div>
        </div>
        <BayerPlate plate="wings" className="wings" />
      </section>
    </SiteLayout>
    </SkulletProvider>
  );
}
