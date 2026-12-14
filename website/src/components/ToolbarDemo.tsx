import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SCANNED_SCORES, type BadgePreferences, type ScoringMode } from "../data/content";
import { badgeSettings, kind } from "./BadgeAndBreakdown";

export type ToolbarRuntimeState = "active" | "setup" | "loading" | "paused";

const TAB_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0.1 };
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

  const frame = useRef<HTMLIFrameElement>(null);
  const saved = useRef<Record<string, unknown>>({});
  const current = useRef({ prefs, mode, cutoff, runtimeState });

  function selectStateTab(state: ToolbarRuntimeState) {
    setRuntimeState(state);
    current.current.runtimeState = state;
    frame.current!.src = "/demo/popup.html";
  }

  useLayoutEffect(() => {
    const iframe = frame.current!;
    const size = new ResizeObserver(() => {
      const scale = Math.min(1, iframe.parentElement!.clientWidth / 348);
      iframe.style.transform = "scale(" + scale + ")";
      iframe.style.height = Math.ceil(iframe.contentDocument!.body.getBoundingClientRect().height) + "px";
      iframe.parentElement!.style.height = iframe.offsetHeight * scale + "px";
    });
    iframe.onload = () => {
      size.disconnect();
      size.observe(iframe.contentDocument!.body);
      size.observe(iframe.parentElement!);
    };
    const scanLog = SCANNED_SCORES.map((score, i) => ({
      score, t: Date.now() - ((i * 17) % 24) * 3600000, verdict: score >= 70 ? "ai" : "human",
    }));
    const events = { addListener() {} };
    const local = {
      onChanged: events,
      async get(defaults: object) {
        const { prefs, mode, cutoff, runtimeState } = current.current;
        return structuredClone({ ...defaults, ...saved.current, scanLog: runtimeState === "setup" ? [] : scanLog,
          enabled: runtimeState !== "paused" && runtimeState !== "setup",
          selection: prefs.rightClickEnabled, iconStyle: prefs.style, badgeOutline: prefs.outline,
          threshold: mode === "automatic" ? null : cutoff, badges: badgeSettings(prefs) });
      },
      async set(change: Record<string, unknown>) {
        Object.assign(saved.current, change);
        const state = current.current;
        if ("threshold" in change) {
          state.mode = change.threshold === null ? "automatic" : "custom";
          onModeChange(state.mode);
          if (typeof change.threshold === "number") onCutoffChange(state.cutoff = change.threshold);
        }
        if ("enabled" in change) setRuntimeState(state.runtimeState = change.enabled ? "active" : "paused");
        if (["selection", "iconStyle", "badgeOutline", "badges"].some(key => key in change)) {
          const next = structuredClone(state.prefs);
          if ("selection" in change) next.rightClickEnabled = Boolean(change.selection);
          if (change.iconStyle) next.style = change.iconStyle as BadgePreferences["style"];
          if (change.badgeOutline) next.outline = change.badgeOutline as BadgePreferences["outline"];
          if (change.badges) {
            for (const category of ["ai", "assisted", "human"] as const) {
              const cfg = (change.badges as ReturnType<typeof badgeSettings>)[kind(category)];
              next.categories[category] = { visible: cfg.show, label: cfg.label, showScore: cfg.showScore, opacity: cfg.opacity, fillTint: cfg.tint };
            }
          }
          onPrefsChange(state.prefs = next);
        }
      },
    };
    const session = { onChanged: events, async get() {
      return current.current.runtimeState === "loading" ? { engineStatus: { phase: "loading", percent: 64 } } : {};
    }};
    Object.assign(iframe, { demo: {
      storage: { local, session },
      async getModelStatus() {
        const ready = current.current.runtimeState !== "setup";
        return { ready, source: "cache", cachedBytes: ready ? 2930000000 : 0 };
      },
      async clearModelCache() {
        current.current.runtimeState = "setup";
        setRuntimeState("setup");
      },
      async downloadAllWeights(progress: (status: object) => void) {
        const startDocument = iframe.contentDocument;
        for (let i = 1; i <= 20; i++) {
          await new Promise(resolve => setTimeout(resolve, 50));
          if (iframe.contentWindow?.document !== startDocument) throw new Error("Demo closed");
          progress({ cachedBytes: i * 146500000, totalBytes: 2930000000 });
        }
      },
    }});
    iframe.src = "/demo/popup.html";
    return () => size.disconnect();
  }, [onCutoffChange, onModeChange, onPrefsChange]);

  useLayoutEffect(() => {
    const state = current.current;
    if (state.prefs === prefs && state.mode === mode && state.cutoff === cutoff) return;
    current.current = { prefs, mode, cutoff, runtimeState };
    frame.current!.src = "/demo/popup.html";
  }, [prefs, mode, cutoff, runtimeState]);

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

      <div className="te-popup">
        <iframe ref={frame} title="Turing Eyes popup preview" />
      </div>
    </div>
  );
}
