import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Skeleton } from "skullet/react";
import {
  DEFAULT_BADGE_PREFS,
  HISTOGRAM_BUCKETS,
  OSCILLOSCOPE_SAMPLES,
  SCANNED_SCORES,
  SUPPORTED_PLATFORMS,
  type BadgeOutline,
  type BadgePreferences,
  type BadgeStyle,
  type Category,
  type PlatformId,
  type ScoringMode,
} from "../data/content";
import { TuringBadge } from "./BadgeAndBreakdown";
import { BayerHistogram, BayerOscilloscope, useAnimatedCounterRef } from "./BayerGraphics";
import { BrandLockup, ChevronLeftIcon, PlatformIcon, SlidersIcon } from "./Icons";

export type ToolbarRuntimeState = "active" | "setup" | "loading" | "paused";

const TAB_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0.1 };
const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export function ExtensionSwitch({
  id,
  checked,
  disabled = false,
  onChange,
  ariaLabel,
}: {
  id?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`te-switch${checked ? " is-on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="te-switch-thumb" />
    </button>
  );
}

export function ToolbarDemo({
  cutoff,
  mode,
  onCutoffChange,
  onModeChange,
  prefs,
  onPrefsChange,
}: {
  cutoff: number;
  mode: ScoringMode;
  onCutoffChange: (val: number) => void;
  onModeChange: (m: ScoringMode) => void;
  prefs: BadgePreferences;
  onPrefsChange: (next: BadgePreferences) => void;
}) {
  const reducedMotion = useReducedMotion();
  const [runtimeState, setRuntimeState] = useState<ToolbarRuntimeState>("active");
  const [view, setView] = useState<"main" | "settings">("main");
  const [selectedCat, setSelectedCat] = useState<Category>("ai");
  const [isSimulatingDownload, setIsSimulatingDownload] = useState(false);
  const oscLabelRef = useRef<HTMLSpanElement | null>(null);
  const dlFillRef = useRef<HTMLDivElement | null>(null);
  const dlPctRef = useRef<HTMLSpanElement | null>(null);
  const dlGbRef = useRef<HTMLSpanElement | null>(null);

  const [enabledSites, setEnabledSites] = useState<Record<PlatformId, boolean>>(() =>
    SUPPORTED_PLATFORMS.reduce(
      (acc, p) => {
        acc[p.id] = p.defaultEnabled;
        return acc;
      },
      {} as Record<PlatformId, boolean>
    )
  );

  // Interactive simulated model download driven via DOM refs (0 per-frame React re-renders)
  useEffect(() => {
    if (runtimeState !== "loading") return;

    const writeProgress = (pct: number) => {
      const clamped = Math.max(0, Math.min(100, pct));
      if (dlFillRef.current) {
        dlFillRef.current.style.transform = `scaleX(${Math.max(0.02, clamped / 100)})`;
      }
      if (dlPctRef.current) {
        dlPctRef.current.textContent = `${Math.round(clamped)}%`;
      }
      if (dlGbRef.current) {
        dlGbRef.current.textContent = `${((clamped / 100) * 2.93).toFixed(2)} GB of 2.93 GB cached`;
      }
    };

    if (!isSimulatingDownload) {
      writeProgress(64);
      return;
    }

    writeProgress(4);
    const duration = reducedMotion ? 450 : 2100;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 1.8);
      writeProgress(eased * 100);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setIsSimulatingDownload(false);
        setRuntimeState("active");
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isSimulatingDownload, runtimeState, reducedMotion]);

  const isAutomatic = mode === "automatic";
  const effectiveCutoff = isAutomatic ? 70 : cutoff;
  const flaggedCount = SCANNED_SCORES.filter((s) => s >= effectiveCutoff).length;
  const flaggedCountRef = useAnimatedCounterRef(flaggedCount, {
    durationMs: 220,
    fromZeroOnMount: false,
  });
  const flaggedPct = Math.round((flaggedCount / SCANNED_SCORES.length) * 100);
  const unavailable = runtimeState === "setup" || runtimeState === "loading";
  const scanningOn = runtimeState === "active";

  const handleScrubSample = useCallback(
    (info: { time: string; peak: number } | null) => {
      const el = oscLabelRef.current;
      if (!el) return;
      if (info) {
        el.textContent = `${info.time} · ${info.peak}%`;
        el.classList.add("is-scrubbing");
      } else {
        el.textContent = runtimeState === "paused" ? "Paused" : "24h peak";
        el.classList.remove("is-scrubbing");
      }
    },
    [runtimeState]
  );

  const toggleSite = (id: PlatformId) => {
    if (unavailable) return;
    setEnabledSites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleScanSwitch = (next: boolean) => {
    if (unavailable) return;
    setRuntimeState(next ? "active" : "paused");
  };

  const startSimulatedDownload = () => {
    setIsSimulatingDownload(true);
    setRuntimeState("loading");
  };

  const selectStateTab = (st: ToolbarRuntimeState) => {
    setIsSimulatingDownload(false);
    setRuntimeState(st);
    if (st !== "active") setView("main");
  };

  const updateCat = (
    patch: Partial<BadgePreferences["categories"][Category]>
  ) => {
    onPrefsChange({
      ...prefs,
      categories: {
        ...prefs.categories,
        [selectedCat]: {
          ...prefs.categories[selectedCat],
          ...patch,
        },
      },
    });
  };

  const currentCat = prefs.categories[selectedCat];

  return (
    <div className="toolbar-showcase">
      <div className="toolbar-state-bar" role="tablist" aria-label="Extension runtime states">
        {(
          [
            { id: "active", label: "Active" },
            { id: "setup", label: "First launch" },
            { id: "loading", label: "Loading" },
            { id: "paused", label: "Paused" },
          ] as const
        ).map((st) => {
          const active = runtimeState === st.id;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`state-pill-btn${active ? " is-active" : ""}`}
              onClick={() => selectStateTab(st.id)}
            >
              {active && (
                <motion.span
                  layoutId="toolbar-state-pill"
                  className="seg-indicator"
                  transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                />
              )}
              <span className="seg-content">{st.label}</span>
            </button>
          );
        })}
      </div>

      {/* Exact 348px toolbar popup width matching the extension 1:1 */}
      <div className="te-popup" aria-label="Turing Eyes toolbar popup preview">
        <AnimatePresence mode="wait" initial={false}>
          {view === "main" ? (
            <motion.div
              key="popup-main"
              className="te-popup-pane"
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateX(-12px)" }
              }
              animate={{ opacity: 1, transform: "translateX(0px)" }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateX(-12px)" }
              }
              transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
            >
              <div className="te-popup-header">
                <BrandLockup size="toolbar" />
                <div className="te-popup-header-right">
                  <button
                    type="button"
                    className="te-icon-btn"
                    aria-label="Open settings"
                    disabled={unavailable}
                    onClick={() => setView("settings")}
                  >
                    <SlidersIcon size={14} />
                  </button>
                  <label className="te-switch-label" htmlFor="toolbar-scan-switch">
                    <span>Scan posts</span>
                    <ExtensionSwitch
                      id="toolbar-scan-switch"
                      checked={scanningOn}
                      disabled={unavailable}
                      onChange={handleScanSwitch}
                      ariaLabel="Scan posts"
                    />
                  </label>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {runtimeState === "setup" && (
                  <motion.div
                    key="banner-setup"
                    className="te-popup-well te-setup-banner"
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: "scale(0.97) translateY(-4px)" }
                    }
                    animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
                  >
                    <div className="te-setup-top">
                      <span className="te-setup-title">Local model download required</span>
                      <span className="te-mono-size">2.93 GB</span>
                    </div>
                    <p className="te-setup-copy">
                      Turing Eyes caches the detection model in your browser once so posts stay on your device.
                    </p>
                    <button
                      type="button"
                      className="te-setup-btn"
                      onClick={startSimulatedDownload}
                    >
                      Download model (2.93 GB)
                    </button>
                  </motion.div>
                )}

                {runtimeState === "loading" && (
                  <motion.div
                    key="banner-loading"
                    className="te-popup-well te-status-banner"
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: "scale(0.97) translateY(-4px)" }
                    }
                    animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
                  >
                    <div className="te-setup-top">
                      <span className="te-setup-title">Loading local model into WebGPU</span>
                      <span ref={dlPctRef} className="te-mono-size">64%</span>
                    </div>
                    <div className="te-progress-track" aria-hidden="true">
                      <div
                        ref={dlFillRef}
                        className="te-progress-fill"
                        style={{ transform: "scaleX(0.64)" }}
                      />
                    </div>
                    <div className="te-status-foot">
                      <span ref={dlGbRef}>1.88 GB of 2.93 GB cached</span>
                      <button
                        type="button"
                        className="te-text-action"
                        onClick={() => {
                          setIsSimulatingDownload(false);
                          setRuntimeState("active");
                        }}
                      >
                        Preview ready
                      </button>
                    </div>
                  </motion.div>
                )}

                {runtimeState === "paused" && (
                  <motion.div
                    key="banner-paused"
                    className="te-popup-well te-paused-banner"
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: "scale(0.97) translateY(-4px)" }
                    }
                    animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
                  >
                    <span className="te-paused-title">Scanning paused</span>
                    <span className="te-paused-copy">
                      The model stays cached locally. Switch Scan posts back on to resume feed checks.
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Skullet measures the real toolbar wells into a zero-CLS skeleton while the model loads */}
              <Skeleton
                loading={runtimeState === "loading"}
                id="toolbar-analytics"
                label="Loading local model into WebGPU"
              >
                <div className={`te-popup-body${runtimeState === "setup" ? " is-dimmed" : ""}`}>
                  <div className="te-popup-well te-osc-well">
                    <div className="te-osc-header">
                      <div className="te-osc-count-group">
                        <span ref={flaggedCountRef} className="te-big-count">
                          {flaggedCount}
                        </span>
                        <div className="te-count-meta">
                          <span className="te-count-title">Flagged today</span>
                          <span className="te-count-sub">
                            {flaggedPct}% of {SCANNED_SCORES.length} scanned
                          </span>
                        </div>
                      </div>
                      <span ref={oscLabelRef} className="te-osc-right-label">
                        {runtimeState === "paused" ? "Paused" : "24h peak"}
                      </span>
                    </div>

                    <BayerOscilloscope
                      samples={OSCILLOSCOPE_SAMPLES}
                      cutoff={effectiveCutoff}
                      disabled={unavailable || runtimeState === "paused"}
                      onScrubSample={handleScrubSample}
                    />
                  </div>

                  <div className="te-popup-well te-cutoff-well">
                    <div className="te-cutoff-top">
                      <span className="te-well-title">AI cutoff</span>
                      <div className="te-cutoff-controls">
                        <span className="te-cutoff-val">
                          {isAutomatic ? "Auto" : `${cutoff}%`}
                        </span>
                        <button
                          type="button"
                          className="te-mini-btn"
                          disabled={unavailable}
                          onClick={() => {
                            if (isAutomatic) {
                              onModeChange("custom");
                              onCutoffChange(70);
                            } else if (cutoff !== 70) {
                              onCutoffChange(70);
                            } else {
                              onModeChange("automatic");
                            }
                          }}
                        >
                          {isAutomatic ? "Custom" : "Reset"}
                        </button>
                      </div>
                    </div>

                    <BayerHistogram
                      buckets={HISTOGRAM_BUCKETS}
                      cutoff={effectiveCutoff}
                      isAutomatic={isAutomatic}
                      disabled={unavailable || runtimeState === "paused"}
                    />

                    <div className="te-slider-row">
                      <input
                        type="range"
                        min={20}
                        max={95}
                        step={1}
                        value={cutoff}
                        disabled={unavailable}
                        aria-label="AI cutoff percentage"
                        className="te-range"
                        style={{ "--pct": `${((cutoff - 20) / 75) * 100}%` } as React.CSSProperties}
                        onChange={(e) => {
                          if (isAutomatic) onModeChange("custom");
                          onCutoffChange(Number(e.target.value));
                        }}
                      />
                    </div>

                    <p className="te-cutoff-caption">
                      {isAutomatic
                        ? "Automatic mode uses the highest of AI, Assisted, and Human."
                        : "AI and Assisted scores count together."}
                    </p>
                  </div>

                  <div className="te-popup-well te-sites-well">
                    <div className="te-site-chips" role="group" aria-label="Enabled sites">
                      {SUPPORTED_PLATFORMS.map((site) => {
                        const enabled = enabledSites[site.id];
                        return (
                          <button
                            key={site.id}
                            type="button"
                            aria-pressed={enabled}
                            disabled={unavailable}
                            className={`te-site-chip${enabled ? " is-enabled" : " is-disabled"}`}
                            onClick={() => toggleSite(site.id)}
                          >
                            <PlatformIcon id={site.id} size={12} />
                            <span>{site.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Skeleton>
            </motion.div>
          ) : (
            <motion.div
              key="popup-settings"
              className="te-popup-pane te-settings-view"
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateX(12px)" }
              }
              animate={{ opacity: 1, transform: "translateX(0px)" }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateX(12px)" }
              }
              transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
            >
              <div className="te-popup-header">
                <div className="te-settings-title-group">
                  <button
                    type="button"
                    className="te-icon-btn"
                    aria-label="Back to toolbar"
                    onClick={() => setView("main")}
                  >
                    <ChevronLeftIcon size={14} />
                  </button>
                  <span className="te-settings-heading">Settings</span>
                </div>

                <div className="te-seg" role="group" aria-label="Badge style">
                  {(["crt", "classic"] as BadgeStyle[]).map((styleOpt) => {
                    const active = prefs.style === styleOpt;
                    return (
                      <button
                        key={styleOpt}
                        type="button"
                        aria-pressed={active}
                        className={`te-seg-btn${active ? " is-active" : ""}`}
                        onClick={() => onPrefsChange({ ...prefs, style: styleOpt })}
                      >
                        {active && (
                          <motion.span
                            layoutId="popup-style-pill"
                            className="seg-indicator seg-indicator--sm"
                            transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                          />
                        )}
                        <span className="seg-content">
                          {styleOpt === "crt" ? "CRT" : "Classic"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="te-popup-well te-cat-picker" role="tablist" aria-label="Badge category">
                {(["ai", "assisted", "human"] as Category[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selectedCat === cat}
                    className={`te-cat-tab${selectedCat === cat ? " is-active" : ""}`}
                    onClick={() => setSelectedCat(cat)}
                  >
                    <TuringBadge
                      category={cat}
                      score={cat === "ai" ? 80 : cat === "assisted" ? 73 : 9}
                      prefs={prefs}
                      asDisplay
                    />
                  </button>
                ))}
              </div>

              <div className="te-popup-well te-settings-form">
                <div className="te-setting-row">
                  <label htmlFor="popup-show-badge">Show badge</label>
                  <ExtensionSwitch
                    id="popup-show-badge"
                    checked={currentCat.visible}
                    onChange={(v) => updateCat({ visible: v })}
                    ariaLabel="Show badge"
                  />
                </div>

                <div className="te-setting-row te-label-row">
                  <label htmlFor="popup-badge-label">Label</label>
                  <div className="te-label-input-wrap">
                    <input
                      id="popup-badge-label"
                      type="text"
                      maxLength={14}
                      value={currentCat.label}
                      onChange={(e) => updateCat({ label: e.target.value })}
                      className="te-text-input"
                    />
                    <button
                      type="button"
                      className="te-mini-btn"
                      onClick={() => updateCat({ label: "" })}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="te-setting-row">
                  <label htmlFor="popup-show-score">Show score</label>
                  <ExtensionSwitch
                    id="popup-show-score"
                    checked={currentCat.showScore}
                    onChange={(v) => updateCat({ showScore: v })}
                    ariaLabel="Show score"
                  />
                </div>

                <div className="te-slider-setting">
                  <label htmlFor="popup-opacity">Opacity</label>
                  <input
                    id="popup-opacity"
                    type="range"
                    min={35}
                    max={100}
                    value={currentCat.opacity}
                    className="te-range"
                    style={
                      {
                        "--pct": `${((currentCat.opacity - 35) / 65) * 100}%`,
                      } as React.CSSProperties
                    }
                    onChange={(e) => updateCat({ opacity: Number(e.target.value) })}
                  />
                  <span className="te-slider-readout">{currentCat.opacity}%</span>
                </div>

                <div className="te-slider-setting">
                  <label htmlFor="popup-tint">Fill tint</label>
                  <input
                    id="popup-tint"
                    type="range"
                    min={0}
                    max={30}
                    value={currentCat.fillTint}
                    className="te-range"
                    style={{ "--pct": `${(currentCat.fillTint / 30) * 100}%` } as React.CSSProperties}
                    onChange={(e) => updateCat({ fillTint: Number(e.target.value) })}
                  />
                  <span className="te-slider-readout">{currentCat.fillTint}%</span>
                </div>
              </div>

              <div className="te-popup-well te-setting-row">
                <span>Badge outline</span>
                <div className="te-seg" role="group" aria-label="Badge outline">
                  {(["dither", "plain", "none"] as BadgeOutline[]).map((out) => {
                    const active = prefs.outline === out;
                    return (
                      <button
                        key={out}
                        type="button"
                        aria-pressed={active}
                        className={`te-seg-btn${active ? " is-active" : ""}`}
                        onClick={() => onPrefsChange({ ...prefs, outline: out })}
                      >
                        {active && (
                          <motion.span
                            layoutId="popup-outline-pill"
                            className="seg-indicator seg-indicator--sm"
                            transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                          />
                        )}
                        <span className="seg-content">
                          {out[0].toUpperCase() + out.slice(1)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="te-popup-well te-setting-row">
                <label htmlFor="popup-right-click">Right-click to check selected text</label>
                <ExtensionSwitch
                  id="popup-right-click"
                  checked={prefs.rightClickEnabled}
                  onChange={(v) => onPrefsChange({ ...prefs, rightClickEnabled: v })}
                  ariaLabel="Right-click to check selected text"
                />
              </div>

              <div className="te-popup-well te-settings-footer">
                <button
                  type="button"
                  className="te-text-action"
                  onClick={() => onPrefsChange(DEFAULT_BADGE_PREFS)}
                >
                  Reset badges
                </button>
                <button
                  type="button"
                  className="te-text-action"
                  onClick={() => {
                    setView("main");
                    setRuntimeState("setup");
                  }}
                >
                  Clear cached model
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
