import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SkeletonBox } from "skullet/react";
import {
  DEFAULT_BADGE_PREFS,
  previewScore,
  SELECTION_SAMPLES,
  type BadgeOutline,
  type BadgePreferences,
  type BadgeStyle,
  type ScoringMode,
} from "../data/content";
import { BreakdownPopover, TuringBadge } from "./BadgeAndBreakdown";
import { AppMark } from "./Icons";
import { ExtensionSwitch } from "./ToolbarDemo";

const TAB_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0.1 };
const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export function CustomizeAndSelectionDemo({
  prefs,
  onPrefsChange,
  mode,
  cutoff,
}: {
  prefs: BadgePreferences;
  onPrefsChange: (next: BadgePreferences) => void;
  mode: ScoringMode;
  cutoff: number;
}) {
  const reducedMotion = useReducedMotion();
  const [sampleId, setSampleId] = useState<"outreach" | "memo" | "reply">("outreach");
  const [checkedOpen, setCheckedOpen] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [scanRun, setScanRun] = useState(0);
  const timerRef = useRef<number | null>(null);

  const sample =
    SELECTION_SAMPLES.find((s) => s.id === sampleId) ?? SELECTION_SAMPLES[0];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const runLocalCheck = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCheckedOpen(true);
    setScanRun((n) => n + 1);
    setIsChecking(true);
    timerRef.current = window.setTimeout(
      () => {
        setIsChecking(false);
        timerRef.current = null;
      },
      reducedMotion ? 80 : 560
    );
  };

  const handleToggleAllScores = (show: boolean) => {
    onPrefsChange({
      ...prefs,
      categories: {
        ai: { ...prefs.categories.ai, showScore: show },
        assisted: { ...prefs.categories.assisted, showScore: show },
        human: { ...prefs.categories.human, showScore: show },
      },
    });
  };

  const triggerCheck = () => {
    if (!prefs.rightClickEnabled) return;
    runLocalCheck();
  };

  const anyScoreShown =
    prefs.categories.ai.showScore ||
    prefs.categories.assisted.showScore ||
    prefs.categories.human.showScore;

  return (
    <div className="selection-grid">
      <div className="badge-lab-col">
        <div className="badge-lab-card">
          <div className="badge-lab-preview" aria-label="Live badge preview">
            <div className="badge-lab-surface badge-lab-surface--dark">
              <TuringBadge category="ai" score={previewScore("ai", mode)} prefs={prefs} surface="dark" asDisplay />
              <TuringBadge category="assisted" score={previewScore("assisted", mode)} prefs={prefs} surface="dark" asDisplay />
              <TuringBadge category="human" score={previewScore("human", mode)} prefs={prefs} surface="dark" asDisplay />
            </div>
            <div className="badge-lab-surface badge-lab-surface--light">
              <TuringBadge category="ai" score={previewScore("ai", mode)} prefs={prefs} surface="light" asDisplay />
              <TuringBadge category="assisted" score={previewScore("assisted", mode)} prefs={prefs} surface="light" asDisplay />
              <TuringBadge category="human" score={previewScore("human", mode)} prefs={prefs} surface="light" asDisplay />
            </div>
          </div>

          <div className="badge-lab-controls">
            <div className="lab-row">
              <span className="lab-label">Badge style</span>
              <div className="te-seg" role="group" aria-label="Badge style">
                {(["crt", "classic"] as BadgeStyle[]).map((st) => {
                  const active = prefs.style === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      className={`te-seg-btn${active ? " is-active" : ""}`}
                      onClick={() => onPrefsChange({ ...prefs, style: st })}
                    >
                      {active && (
                        <motion.span
                          layoutId="lab-style-pill"
                          className="seg-indicator seg-indicator--sm"
                          transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                        />
                      )}
                      <span className="seg-content">
                        {st === "crt" ? "CRT" : "Classic"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lab-row">
              <span className="lab-label">Badge outline</span>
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
                          layoutId="lab-outline-pill"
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

            <div className="lab-row">
              <label htmlFor="lab-show-scores" className="lab-label">
                Show score on badges
              </label>
              <ExtensionSwitch
                id="lab-show-scores"
                checked={anyScoreShown}
                onChange={handleToggleAllScores}
                ariaLabel="Show score on badges"
              />
            </div>

            <div className="lab-row">
              <label htmlFor="lab-right-click" className="lab-label">
                Right-click to check selected text
              </label>
              <ExtensionSwitch
                id="lab-right-click"
                checked={prefs.rightClickEnabled}
                onChange={(v) => {
                  onPrefsChange({ ...prefs, rightClickEnabled: v });
                  if (!v) {
                    setCheckedOpen(false);
                    setIsChecking(false);
                  }
                }}
                ariaLabel="Right-click to check selected text"
              />
            </div>
          </div>

          <div className="badge-lab-footer">
            <span className="badge-lab-note">
              Bar glyphs distinguish AI, Assisted, and Human without relying on color.
            </span>
            <button
              type="button"
              className="te-text-action"
              onClick={() => onPrefsChange(DEFAULT_BADGE_PREFS)}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="selection-demo-wrap">
        <div className="selection-switcher" role="tablist" aria-label="Sample passages">
          {SELECTION_SAMPLES.map((s) => {
            const selected = sampleId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`demo-tab${selected ? " is-active" : ""}`}
                onClick={() => {
                  setSampleId(s.id);
                  if (prefs.rightClickEnabled) {
                    runLocalCheck();
                  }
                }}
              >
                {selected && (
                  <motion.span
                    layoutId="selection-sample-pill"
                    className="seg-indicator"
                    transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                  />
                )}
                <span className="seg-content">{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="passage-card">
          <div className="passage-head">
            <img
              src={sample.avatar}
              alt=""
              width={36}
              height={36}
              className="passage-avatar"
              loading="lazy"
              decoding="async"
            />
            <div className="passage-meta">
              <div className="passage-subject">{sample.subject}</div>
              <div className="passage-sender">
                <span>{sample.sender}</span>
                <span className="passage-addr">&lt;{sample.address}&gt;</span>
              </div>
            </div>
            <div className="passage-head-right">
              <span className="passage-word-count">
                {sample.selected.trim().split(/\s+/).length} words
              </span>
              <span className="passage-time">{sample.time}</span>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${sample.id}-${scanRun}`}
              className="passage-body"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0.6 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16, ease: EASE_OUT_STRONG }}
            >
              <p>{sample.before}</p>
              <p className="passage-highlight-wrap">
                <mark className="passage-highlight">{sample.selected}</mark>
                {!reducedMotion && scanRun > 0 && (
                  <motion.span
                    aria-hidden="true"
                    className="passage-scan-sweep"
                    initial={{ transform: "translateX(-100%)", opacity: 0.65 }}
                    animate={{ transform: "translateX(100%)", opacity: 0 }}
                    transition={{ duration: 0.38, ease: EASE_OUT_STRONG }}
                  />
                )}
              </p>
              <p>{sample.after}</p>
            </motion.div>
          </AnimatePresence>

          <div className="passage-lower">
            <div className="context-menu" role="menu" aria-label="Browser context menu example">
              <div className="context-item context-item--muted" role="menuitem">
                <span>Copy</span>
                <span className="context-key">⌘C</span>
              </div>
              <button
                type="button"
                role="menuitem"
                disabled={!prefs.rightClickEnabled}
                className={`context-item context-item--primary${
                  !prefs.rightClickEnabled ? " is-disabled" : ""
                }`}
                onClick={triggerCheck}
              >
                <AppMark width={16} height={10} />
                <span>Check selection with Turing Eyes</span>
              </button>
              <div className="context-item context-item--muted" role="menuitem">
                <span>Inspect</span>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {checkedOpen && prefs.rightClickEnabled && (
                <div className="selection-popover-shell">
                  {isChecking ? (
                    <div className="selection-skeleton" role="status" aria-label="Checking selected text">
                      <SkeletonBox width="100%" height={164} />
                      {[80, 55, 35].map(width => <SkeletonBox key={width} width={`${width}%`} height={10} />)}
                      <SkeletonBox width="100%" height={36} />
                    </div>
                  ) : (
                    <BreakdownPopover
                      scores={sample.scores}
                      mode={mode}
                      cutoff={cutoff}
                      onClose={() => setCheckedOpen(false)}
                      className="te-breakdown--inline"
                    />
                  )}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
