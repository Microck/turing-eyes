import { SegmentIndicator } from "./SegmentIndicator";
import { useLayoutEffect, useRef, useState } from "react";
import { Skeleton, SkeletonBox } from "skullet/react";
import { SCANNED_SCORES, type BadgePreferences, type ScoringMode } from "../data/content";
import { badgeSettings, kind } from "./BadgeAndBreakdown";

function PopupSkeleton() {
  return (
    <div className="te-popup-skel-body" aria-hidden="true">
      <div className="te-popup-skel-head">
        <div className="te-popup-skel-brand">
          <SkeletonBox width={22} height={22} radius={4} />
          <SkeletonBox width={92} height={14} radius={3} />
        </div>
        <SkeletonBox width={32} height={18} radius={999} />
      </div>
      <div className="te-popup-skel-card">
        <div className="te-popup-skel-row">
          <SkeletonBox width={68} height={26} radius={4} />
          <SkeletonBox width={96} height={12} radius={3} />
        </div>
        <SkeletonBox width="100%" height={64} radius={4} />
      </div>
      <div className="te-popup-skel-card">
        <div className="te-popup-skel-row">
          <SkeletonBox width={76} height={12} radius={3} />
          <SkeletonBox width={118} height={24} radius={5} />
        </div>
        <SkeletonBox width="100%" height={76} radius={4} />
      </div>
      <div className="te-popup-skel-card">
        <div className="te-popup-skel-row">
          <SkeletonBox width={88} height={12} radius={3} />
          <SkeletonBox width={32} height={18} radius={999} />
        </div>
        <div className="te-popup-skel-row">
          <SkeletonBox width={72} height={12} radius={3} />
          <SkeletonBox width={32} height={18} radius={999} />
        </div>
        <div className="te-popup-skel-row">
          <SkeletonBox width={104} height={12} radius={3} />
          <SkeletonBox width={32} height={18} radius={999} />
        </div>
      </div>
    </div>
  );
}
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

const RUNTIMES = [
  { id: "active", label: "Active" },
  { id: "setup", label: "First launch" },
  { id: "loading", label: "Loading" },
  { id: "paused", label: "Paused" },
] as const;
type Runtime = (typeof RUNTIMES)[number]["id"];

const POPUP_URL = "/demo/popup.html";
const MODEL_BYTES = 2_930_000_000;
const PANEL_ID = "toolbar-popup";
/** A popup that has loaded but still does nothing after this long is missing one of its scripts. */
const START_MS = 1000;
const SVG_NS = "http://www.w3.org/2000/svg";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Animates the real popup's KPI count, 24h Bayer trace, and AI cutoff histogram
 * inside the same-origin iframe using DOM refs only.
 */
function animatePopupMonitor(doc: Document): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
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
      traceSvg.insertBefore(doc.createElementNS(SVG_NS, "defs"), traceSvg.firstChild);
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

    const existingWrap = traceSvg.querySelector<SVGGElement>(`g[clip-path="url(#${clipId})"]`);
    if (!existingWrap) {
      const wrap = doc.createElementNS(SVG_NS, "g");
      wrap.setAttribute("clip-path", `url(#${clipId})`);
      const movable = Array.from(traceSvg.children).filter(
        (el) => el.tagName.toLowerCase() !== "defs"
      );
      for (const child of movable) wrap.appendChild(child);
      traceSvg.appendChild(wrap);
    }
  }

  let histClipRect: SVGRectElement | null = null;
  let histTargetH = 80;
  if (histSvg) {
    const vb = histSvg.viewBox.baseVal;
    const histW = vb.width || Number(histSvg.getAttribute("width") || 316);
    histTargetH = vb.height || Number(histSvg.getAttribute("height") || 80);
    const defs =
      histSvg.querySelector("defs") ??
      histSvg.insertBefore(doc.createElementNS(SVG_NS, "defs"), histSvg.firstChild);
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

    const existingWrap = histSvg.querySelector<SVGGElement>(`g[clip-path="url(#${clipId})"]`);
    if (!existingWrap) {
      const wrap = doc.createElementNS(SVG_NS, "g");
      wrap.setAttribute("clip-path", `url(#${clipId})`);
      const movable = Array.from(histSvg.children).filter(
        (el) => el.tagName.toLowerCase() !== "defs"
      );
      for (const child of movable) wrap.appendChild(child);
      histSvg.appendChild(wrap);
    }
  }

  if (kpiEl && targetKpi > 0) kpiEl.textContent = "0";

  let start: number | undefined;
  let raf = 0;
  const kpiDuration = 400;
  const traceDuration = 480;
  const histDuration = 420;
  const maxDuration = Math.max(kpiDuration, traceDuration, histDuration);

  const tick = (now: number) => {
    const elapsed = now - (start ??= now);
    if (kpiEl && targetKpi > 0) {
      kpiEl.textContent = String(Math.round(targetKpi * easeOutCubic(Math.min(1, elapsed / kpiDuration))));
    }
    if (traceClipRect) {
      traceClipRect.setAttribute("width", (traceTargetW * easeOutCubic(Math.min(1, elapsed / traceDuration))).toFixed(2));
    }
    if (histClipRect) {
      const h = histTargetH * easeOutCubic(Math.min(1, elapsed / histDuration));
      histClipRect.setAttribute("y", (histTargetH - h).toFixed(2));
      histClipRect.setAttribute("height", h.toFixed(2));
    }
    if (elapsed < maxDuration) raf = requestAnimationFrame(tick);
  };

  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/** What the popup hears from the model worker while weights load. */
type EngineStatus = { phase: "loading" | "ready"; percent?: number };
type StatusListener = (change: { engineStatus: { newValue: EngineStatus } }) => void;

interface PopupState {
  prefs: BadgePreferences;
  mode: ScoringMode;
  cutoff: number;
  runtime: Runtime;
}

/**
 * The real extension popup in an iframe. vite.config.ts copies it to /demo/ and points its browser API
 * at `iframe.demo`, so storage lives in memory and the model download is simulated.
 */
export function ToolbarDemo({
  prefs,
  mode,
  cutoff,
  onPrefsChange,
  onModeChange,
  onCutoffChange,
}: {
  prefs: BadgePreferences;
  mode: ScoringMode;
  cutoff: number;
  onPrefsChange: (next: BadgePreferences) => void;
  onModeChange: (next: ScoringMode) => void;
  onCutoffChange: (next: number) => void;
}) {
  const [runtime, setRuntime] = useState<Runtime>("active");
  const [popup, setPopup] = useState<"starting" | "running" | "blocked">("starting");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const previewLoad = useRef<() => void>(null);
  const playMonitor = useRef<() => void>(null);
  /** What the popup is already showing, so its own changes do not reset its controls. */
  const shown = useRef<PopupState>({ prefs, mode, cutoff, runtime });

  useLayoutEffect(() => {
    const iframe = frameRef.current!;
    const saved: Record<string, unknown> = {};
    let onStatus: StatusListener | undefined;
    let loadRaf = 0;
    let startTimer = 0;
    let cancelMonitor: (() => void) | null = null;
    /** The document whose popup.js last ran to its end. */
    let started: Document | null = null;

    const show = (next: Runtime) => {
      shown.current.runtime = next;
      setRuntime(next);
    };

    // Smooth rAF easeOutCubic ramp for the Bayer loading meter (0 React re-renders per frame).
    let percent = 0;
    const loadModel = (target: number) => {
      cancelAnimationFrame(loadRaf);
      const from = target === 100 ? 12 : 6;
      const duration = target === 100 ? 860 : 620;
      percent = from;
      let start: number | undefined;
      let lastSent = -1;
      const step = (now: number) => {
        if (shown.current.runtime !== "loading") return;
        const t = Math.min(1, (now - (start ??= now)) / duration);
        percent = Math.round(from + (target - from) * easeOutCubic(t));
        if (percent !== lastSent) {
          lastSent = percent;
          onStatus?.({ engineStatus: { newValue: { phase: "loading", percent } } });
        }
        if (t < 1) {
          loadRaf = requestAnimationFrame(step);
        } else if (target >= 100) {
          onStatus?.({ engineStatus: { newValue: { phase: "ready" } } });
          show("active");
          requestAnimationFrame(() => playMonitor.current?.());
        }
      };
      loadRaf = requestAnimationFrame(step);
    };

    previewLoad.current = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        cancelAnimationFrame(loadRaf);
        percent = 64;
      } else loadModel(64);
    };

    playMonitor.current = () => {
      const doc = iframe.contentDocument;
      if (!doc || shown.current.runtime !== "active") return;
      cancelMonitor?.();
      cancelMonitor = animatePopupMonitor(doc);
    };

    const scanLog = SCANNED_SCORES.map((score, i) => ({
      score,
      t: Date.now() - ((i * 17) % 24) * 3_600_000,
      verdict: score >= 70 ? "ai" : "human",
    }));

    const local = {
      onChanged: { addListener() {} }, // Nothing else writes to this storage.
      async get(defaults: object) {
        const state = shown.current;
        const installed = state.runtime !== "setup";
        return structuredClone({
          ...defaults,
          ...saved,
          scanLog: installed ? scanLog : [],
          enabled: installed && state.runtime !== "paused",
          selection: state.prefs.rightClickEnabled,
          iconStyle: state.prefs.style,
          badgeOutline: state.prefs.outline,
          threshold: state.mode === "automatic" ? null : state.cutoff,
          badges: badgeSettings(state.prefs),
        });
      },
      async set(change: Record<string, unknown>) {
        Object.assign(saved, change);
        const state = shown.current;
        if ("threshold" in change) {
          onModeChange((state.mode = change.threshold === null ? "automatic" : "custom"));
          if (typeof change.threshold === "number") onCutoffChange((state.cutoff = change.threshold));
        }
        if ("enabled" in change) {
          if (state.runtime === "setup" && change.enabled) {
            show("loading");
            loadModel(100);
          } else show(change.enabled ? "active" : "paused");
        }
        if (["selection", "iconStyle", "badgeOutline", "badges"].some((key) => key in change)) {
          onPrefsChange((state.prefs = withPopupChange(state.prefs, change)));
        }
      },
    };

    const session = {
      onChanged: { addListener: (listener: StatusListener) => (onStatus = listener) },
      async get() {
        return shown.current.runtime === "loading" ? { engineStatus: { phase: "loading", percent } } : {};
      },
    };

    Object.assign(iframe, {
      demo: {
        storage: { local, session },
        // popup.js asks for this last, so by now every file it needs has loaded and run.
        async getModelStatus() {
          start();
          const ready = shown.current.runtime !== "setup";
          return { ready, source: "cache", cachedBytes: ready ? MODEL_BYTES : 0 };
        },
        async clearModelCache() {
          show("setup");
        },
        async downloadAllWeights(onProgress: (status: object) => void) {
          const opened = iframe.contentDocument;
          for (let step = 1; step <= 20; step += 1) {
            await new Promise((resolve) => setTimeout(resolve, 48));
            if (iframe.contentDocument !== opened || shown.current.runtime !== "setup") throw new Error("Demo closed");
            onProgress({ cachedBytes: (step / 20) * MODEL_BYTES, totalBytes: MODEL_BYTES });
          }
        },
      },
    });

    // The popup sets its own height, so the frame follows it.
    const fit = new ResizeObserver(() => {
      const parent = iframe.parentElement!;
      const scale = Math.min(1, parent.clientWidth / 348);
      const height = Math.ceil(started!.body.getBoundingClientRect().height);
      iframe.style.transform = "scale(" + scale + ")";
      iframe.style.height = height + "px";
      parent.style.height = Math.ceil(height * scale) + "px";
    });
    const start = () => {
      if (started === iframe.contentDocument) return;
      started = iframe.contentDocument!;
      setPopup("running");
      fit.disconnect();
      fit.observe(started.body);
      fit.observe(iframe.parentElement!);
      // Play the monitor KPI/trace/histogram reveal once the section enters the viewport.
      if (shown.current.runtime === "active") {
        const io = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            io.disconnect();
            playMonitor.current?.();
          },
          { threshold: 0.25 },
        );
        io.observe(iframe);
      }
    };
    // A blocked page fires this too. The browser puts its own error there, whose document this page cannot read.
    iframe.onload = () => {
      const loaded = iframe.contentDocument;
      window.clearTimeout(startTimer);
      startTimer = window.setTimeout(
        () => (!loaded || loaded !== started) && setPopup("blocked"),
        loaded ? START_MS : 0,
      );
    };
    iframe.src = POPUP_URL;

    return () => {
      cancelAnimationFrame(loadRaf);
      cancelMonitor?.();
      window.clearTimeout(startTimer);
      previewLoad.current = null;
      playMonitor.current = null;
      fit.disconnect();
      iframe.onload = null;
    };
  }, [onCutoffChange, onModeChange, onPrefsChange]);

  // Refresh the existing popup before paint so a tab change never shows an empty iframe.
  useLayoutEffect(() => {
    const before = shown.current;
    if (before.prefs === prefs && before.mode === mode && before.cutoff === cutoff && before.runtime === runtime) return;
    const enteringActive = runtime === "active" && before.runtime !== "active";
    if (runtime === "loading" && before.runtime !== runtime) previewLoad.current?.();
    shown.current = { prefs, mode, cutoff, runtime };
    frameRef.current?.contentDocument?.dispatchEvent(new Event("previewchange"));
    if (enteringActive) {
      requestAnimationFrame(() => requestAnimationFrame(() => playMonitor.current?.()));
    }
  }, [prefs, mode, cutoff, runtime]);

  const blocked = popup === "blocked";
  return (
    <div className="toolbar-showcase">
      {!blocked && (
        <div className="toolbar-state-bar" role="tablist" aria-label="Extension states">
          {RUNTIMES.map(({ id, label }) => (
            <button type="button" key={id} role="tab" id={`${PANEL_ID}-tab-${id}`}
              className={`state-pill-btn${runtime === id ? " is-active" : ""}`}
              aria-selected={runtime === id} aria-controls={PANEL_ID} onClick={() => setRuntime(id)}>
              {runtime === id && <SegmentIndicator />}
              <span className="seg-content">{label}</span>
            </button>
          ))}
        </div>
      )}
      <div
        id={PANEL_ID}
        className="toolbar-stage"
        {...(blocked ? { "data-blocked": "" } : { role: "tabpanel", "aria-labelledby": `${PANEL_ID}-tab-${runtime}` })}
      >
        {blocked && <p>Interactive popup preview unavailable because demo assets were blocked.</p>}
        <div className={`te-popup${popup === "starting" ? " is-loading" : ""}`} hidden={blocked}>
          <iframe ref={frameRef} title="Turing Eyes popup preview" data-running={popup === "running" || undefined} />
          <Skeleton
            loading={popup === "starting"}
            label="Loading extension popup preview"
            className="te-popup-skeleton"
            skeleton={<PopupSkeleton />}
          >
            {null}
          </Skeleton>
        </div>
      </div>
    </div>
  );
}

/** Turns the popup's storage format back into the page's badge preferences. */
function withPopupChange(prefs: BadgePreferences, change: Record<string, unknown>): BadgePreferences {
  const next = structuredClone(prefs);
  if ("selection" in change) next.rightClickEnabled = Boolean(change.selection);
  if (change.iconStyle) next.style = change.iconStyle as BadgePreferences["style"];
  if (change.badgeOutline) next.outline = change.badgeOutline as BadgePreferences["outline"];
  if (change.badges) {
    const badges = change.badges as ReturnType<typeof badgeSettings>;
    for (const category of ["ai", "assisted", "human"] as const) {
      const { show, label, showScore, opacity, tint } = badges[kind(category)];
      next.categories[category] = { visible: show, label, showScore, opacity, fillTint: tint };
    }
  }
  return next;
}
