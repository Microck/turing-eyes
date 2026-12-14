import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Skeleton } from "skullet/react";
import {
  SCANNED_SCORES,
  SUPPORTED_PLATFORMS,
  type BadgePreferences,
  type ScoringMode,
} from "../data/content";
import { badgeSettings, kind } from "./BadgeAndBreakdown";
import { BrandLockup, PlatformIcon, SlidersIcon } from "./Icons";

export type ToolbarRuntimeState = "active" | "setup" | "loading" | "paused";

const TAB_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0.1 };
const SVG_NS = "http://www.w3.org/2000/svg";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * 2px Bayer 4x4 vertical-ramp amber meter matching extension/popup.js #load-meter
 * for the live header shown above Skullet's measured toolbar skeleton.
 */
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

const LOAD_PATTERN_PATH = (() => {
  const rows = Array.from({ length: 8 }, (_, r) => (r < 7 ? 0.3 + (0.7 * r) / 7 : 1));
  let d = "";
  for (let y = 0; y < rows.length; y += 1) {
    const level = rows[y];
    const rowOff = (y % 4) * 4;
    for (let x = 0; x < 4; x += 1) {
      if (level > BAYER_4X4[rowOff + x]) {
        d += `M${x} ${y}h1v1h-1z`;
      }
    }
  }
  return d;
})();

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

/**
 * Light-DOM layout matching the exact 348px 0.2.7 toolbar wells so Skullet
 * measures real KPI, oscilloscope, histogram, and site chip bones with zero CLS.
 */
function ToolbarAnalyticsGhost() {
  return (
    <div className="te-popup-ghost" aria-hidden="true">
      <div className="te-popup-ghost-well te-popup-ghost-hero">
        <div className="te-popup-ghost-hd">
          <div className="te-popup-ghost-kpi">
            <span className="te-popup-ghost-num">19</span>
            <div className="te-popup-ghost-kpi-sub">
              <span>Flagged today</span>
              <span>13% of 142 scanned</span>
            </div>
          </div>
          <span className="te-popup-ghost-tip">24h peak</span>
        </div>
        <svg className="te-popup-ghost-trace" viewBox="0 0 316 58" width="316" height="58">
          <rect width="316" height="58" rx="4" />
        </svg>
        <div className="te-popup-ghost-axis">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
      </div>

      <div className="te-popup-ghost-well te-popup-ghost-cal">
        <div className="te-popup-ghost-cal-hd">
          <span>AI cutoff</span>
          <span>Customize</span>
        </div>
        <svg className="te-popup-ghost-hist" viewBox="0 0 316 74" width="316" height="74">
          <rect width="316" height="74" rx="4" />
        </svg>
      </div>

      <div className="te-popup-ghost-well te-popup-ghost-sites">
        {SUPPORTED_PLATFORMS.map((p) => (
          <span key={p.id} className="te-popup-ghost-chip">
            <PlatformIcon id={p.id} size={11} />
            <span>{p.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Animates the real 0.2.7 popup's KPI count, Bayer 24h oscilloscope, and
 * Bayer AI cutoff histogram inside the same-origin iframe using DOM refs only.
 */
function animatePopupMonitor(doc: Document): () => void {
  const kpiEl = doc.getElementById("kpi-flagged");
  const traceSvg = doc.querySelector<SVGSVGElement>("#trace-wrap svg");
  const histSvg = doc.querySelector<SVGSVGElement>("#hist-wrap svg");

  const targetKpi = kpiEl ? parseInt(kpiEl.textContent || "0", 10) : 0;

  let traceClipRect: SVGRectElement | null = null;
  let traceTargetW = 316;
  if (traceSvg) {
    const vb = traceSvg.viewBox.baseVal;
    traceTargetW = vb.width || Number(traceSvg.getAttribute("width") || 316);
    const traceH = vb.height || Number(traceSvg.getAttribute("height") || 64);
    const defs =
      traceSvg.querySelector("defs") ??
      traceSvg.insertBefore(
        doc.createElementNS(SVG_NS, "defs"),
        traceSvg.firstChild
      );
    const clipId = "te-trace-reveal";
    defs.querySelector(`#${clipId}`)?.remove();
    const clip = doc.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", clipId);
    traceClipRect = doc.createElementNS(SVG_NS, "rect");
    traceClipRect.setAttribute("x", "0");
    traceClipRect.setAttribute("y", "0");
    traceClipRect.setAttribute("width", "0");
    traceClipRect.setAttribute("height", String(traceH + 4));
    clip.appendChild(traceClipRect);
    defs.appendChild(clip);

    const wrap = doc.createElementNS(SVG_NS, "g");
    wrap.setAttribute("clip-path", `url(#${clipId})`);
    const movable = Array.from(traceSvg.children).filter(
      (el) => el.tagName.toLowerCase() !== "defs"
    );
    for (const child of movable) wrap.appendChild(child);
    traceSvg.appendChild(wrap);
  }

  let histClipRect: SVGRectElement | null = null;
  let histTargetH = 80;
  if (histSvg) {
    const vb = histSvg.viewBox.baseVal;
    const histW = vb.width || Number(histSvg.getAttribute("width") || 316);
    histTargetH = vb.height || Number(histSvg.getAttribute("height") || 80);
    const defs =
      histSvg.querySelector("defs") ??
      histSvg.insertBefore(
        doc.createElementNS(SVG_NS, "defs"),
        histSvg.firstChild
      );
    const clipId = "te-hist-reveal";
    defs.querySelector(`#${clipId}`)?.remove();
    const clip = doc.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", clipId);
    histClipRect = doc.createElementNS(SVG_NS, "rect");
    histClipRect.setAttribute("x", "0");
    histClipRect.setAttribute("y", String(histTargetH));
    histClipRect.setAttribute("width", String(histW + 4));
    histClipRect.setAttribute("height", "0");
    clip.appendChild(histClipRect);
    defs.appendChild(clip);

    const wrap = doc.createElementNS(SVG_NS, "g");
    wrap.setAttribute("clip-path", `url(#${clipId})`);
    const movable = Array.from(histSvg.children).filter(
      (el) => el.tagName.toLowerCase() !== "defs"
    );
    for (const child of movable) wrap.appendChild(child);
    histSvg.appendChild(wrap);
  }

  if (kpiEl && targetKpi > 0) {
    kpiEl.textContent = "0";
  }

  let start: number | undefined;
  const kpiDuration = 440;
  const traceDuration = 540;
  const histDuration = 460;
  const maxDuration = Math.max(kpiDuration, traceDuration, histDuration);
  let raf = 0;

  const tick = (now: number) => {
    const elapsed = now - (start ??= now);

    if (kpiEl && targetKpi > 0) {
      const kt = Math.min(1, elapsed / kpiDuration);
      kpiEl.textContent = String(Math.round(targetKpi * easeOutCubic(kt)));
    }
    if (traceClipRect) {
      const tt = Math.min(1, elapsed / traceDuration);
      traceClipRect.setAttribute(
        "width",
        (traceTargetW * easeOutCubic(tt)).toFixed(2)
      );
    }
    if (histClipRect) {
      const ht = Math.min(1, elapsed / histDuration);
      const h = histTargetH * easeOutCubic(ht);
      histClipRect.setAttribute("y", (histTargetH - h).toFixed(2));
      histClipRect.setAttribute("height", h.toFixed(2));
    }

    if (elapsed < maxDuration) {
      raf = requestAnimationFrame(tick);
    }
  };

  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/**
 * Real Turing Eyes 0.2.7 extension popup hosted in an iframe with in-memory
 * storage, smooth fade-in on load, and ref-driven entrance animations on charts.
 */
function LiveExtensionPopup({
  runtimeState,
  prefs,
  mode,
  cutoff,
  reducedMotion,
  savedRef,
  onCutoffChange,
  onModeChange,
  onPrefsChange,
  onRuntimeStateChange,
  onDownloadComplete,
}: {
  runtimeState: Exclude<ToolbarRuntimeState, "loading">;
  prefs: BadgePreferences;
  mode: ScoringMode;
  cutoff: number;
  reducedMotion: boolean;
  savedRef: React.MutableRefObject<Record<string, unknown>>;
  onCutoffChange: (val: number) => void;
  onModeChange: (m: ScoringMode) => void;
  onPrefsChange: (next: BadgePreferences) => void;
  onRuntimeStateChange: (next: ToolbarRuntimeState) => void;
  onDownloadComplete: () => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const current = useRef({ prefs, mode, cutoff, runtimeState });
  const [frameReady, setFrameReady] = useState(false);

  useLayoutEffect(() => {
    const iframe = frameRef.current;
    if (!iframe) return;

    let cancelAnim: (() => void) | null = null;
    let monitorObserver: MutationObserver | null = null;

    const size = new ResizeObserver(() => {
      const doc = iframe.contentDocument;
      const parent = iframe.parentElement;
      if (!doc?.body || !parent) return;
      const scale = Math.min(1, parent.clientWidth / 348);
      iframe.style.transform = "scale(" + scale + ")";
      const h = Math.ceil(doc.body.getBoundingClientRect().height);
      if (h > 0) {
        iframe.style.height = h + "px";
        parent.style.height = Math.ceil(h * scale) + "px";
      }
    });

    iframe.onload = () => {
      size.disconnect();
      monitorObserver?.disconnect();
      cancelAnim?.();

      const doc = iframe.contentDocument;
      const parent = iframe.parentElement;
      if (!doc?.body || !parent) return;

      size.observe(doc.body);
      size.observe(parent);

      let hasAnimatedMonitor = false;
      const tryAnimate = () => {
        if (hasAnimatedMonitor) return;
        const trace = doc.querySelector("#trace-wrap svg");
        const hist = doc.querySelector("#hist-wrap svg");
        const viewMonitor = doc.getElementById("view-monitor");
        if (trace && hist && viewMonitor && !viewMonitor.hidden) {
          hasAnimatedMonitor = true;
          monitorObserver?.disconnect();
          if (!reducedMotion && current.current.runtimeState === "active") {
            cancelAnim = animatePopupMonitor(doc);
          }
          setFrameReady(true);
          return;
        }
        const viewOnboard = doc.getElementById("view-onboard");
        if (viewOnboard && !viewOnboard.hidden) {
          hasAnimatedMonitor = true;
          monitorObserver?.disconnect();
          setFrameReady(true);
        }
      };

      monitorObserver = new MutationObserver(tryAnimate);
      monitorObserver.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
      tryAnimate();

    };

    const scanLog = SCANNED_SCORES.map((score, i) => ({
      score,
      t: Date.now() - ((i * 17) % 24) * 3600000,
      verdict: score >= 70 ? "ai" : "human",
    }));
    const localListeners = new Set<(changes: Record<string, { newValue: unknown }>) => void>();
    const sessionListeners = new Set<(changes: Record<string, { newValue: unknown }>) => void>();

    const local = {
      onChanged: {
        addListener(fn: (changes: Record<string, { newValue: unknown }>) => void) {
          localListeners.add(fn);
        },
      },
      async get(defaults: object) {
        const { prefs: p, mode: m, cutoff: c, runtimeState: r } = current.current;
        return structuredClone({
          ...defaults,
          ...savedRef.current,
          scanLog: r === "setup" ? [] : scanLog,
          enabled: r !== "paused" && r !== "setup",
          selection: p.rightClickEnabled,
          iconStyle: p.style,
          badgeOutline: p.outline,
          threshold: m === "automatic" ? null : c,
          badges: badgeSettings(p),
        });
      },
      async set(change: Record<string, unknown>) {
        Object.assign(savedRef.current, change);
        const state = current.current;
        if ("threshold" in change) {
          state.mode = change.threshold === null ? "automatic" : "custom";
          onModeChange(state.mode);
          if (typeof change.threshold === "number") {
            onCutoffChange((state.cutoff = change.threshold));
          }
        }
        if ("enabled" in change) {
          const nextSt = change.enabled ? "active" : "paused";
          state.runtimeState = nextSt;
          onRuntimeStateChange(nextSt);
        }
        if (
          ["selection", "iconStyle", "badgeOutline", "badges"].some(
            (key) => key in change
          )
        ) {
          const next = structuredClone(state.prefs);
          if ("selection" in change) next.rightClickEnabled = Boolean(change.selection);
          if (change.iconStyle) {
            next.style = change.iconStyle as BadgePreferences["style"];
          }
          if (change.badgeOutline) {
            next.outline = change.badgeOutline as BadgePreferences["outline"];
          }
          if (change.badges) {
            for (const category of ["ai", "assisted", "human"] as const) {
              const cfg = (change.badges as ReturnType<typeof badgeSettings>)[
                kind(category)
              ];
              next.categories[category] = {
                visible: cfg.show,
                label: cfg.label,
                showScore: cfg.showScore,
                opacity: cfg.opacity,
                fillTint: cfg.tint,
              };
            }
          }
          onPrefsChange((state.prefs = next));
        }
      },
    };

    const session = {
      onChanged: {
        addListener(fn: (changes: Record<string, { newValue: unknown }>) => void) {
          sessionListeners.add(fn);
        },
      },
      async get() {
        return {};
      },
    };

    Object.assign(iframe, {
      demo: {
        storage: { local, session },
        async getModelStatus() {
          const ready = current.current.runtimeState !== "setup";
          return { ready, source: "cache", cachedBytes: ready ? 2930000000 : 0 };
        },
        async clearModelCache() {
          current.current.runtimeState = "setup";
          onRuntimeStateChange("setup");
        },
        async downloadAllWeights(progress: (status: object) => void) {
          const startDocument = iframe.contentDocument;
          for (let i = 1; i <= 20; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 48));
            if (iframe.contentWindow?.document !== startDocument) {
              throw new Error("Demo closed");
            }
            progress({ cachedBytes: i * 146500000, totalBytes: 2930000000 });
          }
          // Hand off to Skullet WebGPU loading shimmer, then reveal Active
          onDownloadComplete();
        },
      },
    });

    setFrameReady(false);
    iframe.src = "/demo/popup.html";

    return () => {
      size.disconnect();
      monitorObserver?.disconnect();
      cancelAnim?.();
    };
  }, [
    reducedMotion,
    savedRef,
    onCutoffChange,
    onModeChange,
    onPrefsChange,
    onRuntimeStateChange,
    onDownloadComplete,
  ]);

  useLayoutEffect(() => {
    const state = current.current;
    if (
      state.prefs === prefs &&
      state.mode === mode &&
      state.cutoff === cutoff &&
      state.runtimeState === runtimeState
    ) {
      return;
    }
    current.current = { prefs, mode, cutoff, runtimeState };
    setFrameReady(false);
    if (frameRef.current) {
      frameRef.current.src = "/demo/popup.html";
    }
  }, [prefs, mode, cutoff, runtimeState]);

  return (
    <>
      {!frameReady && <div className="frame-placeholder">
        <Skeleton loading label="Loading the toolbar preview"><ToolbarAnalyticsGhost /></Skeleton>
      </div>}
      <div className={`te-popup-frame-wrap${frameReady ? " is-ready" : ""}`}>
        <iframe ref={frameRef} title="Turing Eyes popup preview" />
      </div>
    </>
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
  const [autoCompleteLoad, setAutoCompleteLoad] = useState(false);
  const savedRef = useRef<Record<string, unknown>>({});
  const loadRectRef = useRef<SVGRectElement | null>(null);
  const loadPctRef = useRef<HTMLOutputElement | null>(null);

  const isLoading = runtimeState === "loading";

  // Animate the real 0.2.7 amber Bayer loading meter via DOM refs (0 React re-renders per frame)
  useEffect(() => {
    if (!isLoading) return;

    const writePct = (pct: number) => {
      const clamped = Math.max(0, Math.min(100, pct));
      if (loadRectRef.current) {
        loadRectRef.current.setAttribute("width", `${clamped.toFixed(1)}%`);
      }
      if (loadPctRef.current) {
        loadPctRef.current.textContent = `${Math.round(clamped)}%`;
      }
    };

    if (reducedMotion) {
      writePct(autoCompleteLoad ? 100 : 64);
      if (autoCompleteLoad) {
        const timer = window.setTimeout(() => {
          setAutoCompleteLoad(false);
          setRuntimeState("active");
        }, 260);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const fromPct = autoCompleteLoad ? 18 : 6;
    const toPct = autoCompleteLoad ? 100 : 64;
    const duration = autoCompleteLoad ? 860 : 640;
    writePct(fromPct);
    let start: number | undefined;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - (start ??= now)) / duration);
      const val = fromPct + (toPct - fromPct) * easeOutCubic(t);
      writePct(val);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else if (autoCompleteLoad) {
        setAutoCompleteLoad(false);
        setRuntimeState("active");
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isLoading, autoCompleteLoad, reducedMotion]);

  const selectStateTab = useCallback((state: ToolbarRuntimeState) => {
    setAutoCompleteLoad(false);
    setRuntimeState(state);
  }, []);

  const handleDownloadComplete = useCallback(() => {
    setAutoCompleteLoad(true);
    setRuntimeState("loading");
  }, []);

  return (
    <div className="toolbar-showcase">
      <div
        className="toolbar-state-bar"
        role="tablist"
        aria-label="Extension runtime states"
      >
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

      <div className="te-popup">
        {isLoading && (
          <div className="te-popup-loading-top">
            <div className="te-popup-loading-bar">
              <BrandLockup size="toolbar" />
              <div className="te-popup-loading-actions">
                <span className="te-popup-loading-icon" aria-hidden="true">
                  <SlidersIcon size={13} />
                </span>
                <span className="te-popup-loading-toggle">
                  <span>Scan posts</span>
                  <ExtensionSwitch
                    checked
                    disabled
                    onChange={() => {}}
                    ariaLabel="Scan posts"
                  />
                </span>
              </div>
            </div>

            <div className="te-popup-loading-well" role="status">
              <div className="te-popup-loading-meta">
                <span className="te-popup-loading-label">Loading model</span>
                <div className="te-popup-loading-right">
                  <output ref={loadPctRef} className="te-popup-loading-pct">
                    64%
                  </output>
                  <button
                    type="button"
                    className="te-text-action"
                    onClick={() => selectStateTab("active")}
                  >
                    Preview ready
                  </button>
                </div>
              </div>
              <svg
                className="te-popup-loading-meter"
                viewBox="0 0 316 16"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id="te-toolbar-load-pat"
                    width="8"
                    height="16"
                    patternUnits="userSpaceOnUse"
                    shapeRendering="crispEdges"
                  >
                    <path
                      d={LOAD_PATTERN_PATH}
                      transform="scale(2)"
                      fill="#efab42"
                    />
                  </pattern>
                </defs>
                <rect
                  width="316"
                  height="16"
                  fill="url(#te-toolbar-load-pat)"
                  opacity="0.16"
                />
                <rect
                  ref={loadRectRef}
                  width="64%"
                  height="16"
                  fill="url(#te-toolbar-load-pat)"
                />
              </svg>
            </div>
          </div>
        )}

        {/* Skullet measures the 3 real toolbar wells while WebGPU loads and sweep-reveals the live 0.2.7 popup */}
        <Skeleton
          loading={isLoading}
          label="Loading local model into WebGPU"
        >
          {isLoading ? (
            <ToolbarAnalyticsGhost />
          ) : (
            <LiveExtensionPopup
              runtimeState={runtimeState}
              prefs={prefs}
              mode={mode}
              cutoff={cutoff}
              reducedMotion={Boolean(reducedMotion)}
              savedRef={savedRef}
              onCutoffChange={onCutoffChange}
              onModeChange={onModeChange}
              onPrefsChange={onPrefsChange}
              onRuntimeStateChange={selectStateTab}
              onDownloadComplete={handleDownloadComplete}
            />
          )}
        </Skeleton>
      </div>
    </div>
  );
}
