import { SegmentIndicator } from "./SegmentIndicator";
import { useState } from "react";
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
  const [sampleId, setSampleId] = useState<"outreach" | "memo" | "reply">("outreach");
  const [checkedOpen, setCheckedOpen] = useState(true);
  const [scanRun, setScanRun] = useState(0);
  const sample =
    SELECTION_SAMPLES.find((s) => s.id === sampleId) ?? SELECTION_SAMPLES[0];

  const triggerScan = () => {
    if (!prefs.rightClickEnabled) return;
    setCheckedOpen(true);
    setScanRun((n) => n + 1);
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
                        <SegmentIndicator small />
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
                        <SegmentIndicator small />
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
                  }
                }}
                ariaLabel="Right-click to check selected text"
              />
            </div>
          </div>

          <div className="badge-lab-footer">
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
                    setCheckedOpen(true);
                    setScanRun((n) => n + 1);
                  }
                }}
              >
                {selected && (
                  <SegmentIndicator />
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

          <div key={sampleId} className="passage-body">
              <p>{sample.before}</p>
              <p className="passage-highlight-wrap">
                <mark key={`${sampleId}-${scanRun}`} className="passage-highlight">{sample.selected}</mark>
                {scanRun > 0 && (
                  <span key={`sweep-${scanRun}`} className="passage-scan-sweep" aria-hidden="true" />
                )}
              </p>
              <p>{sample.after}</p>
          </div>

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
                onClick={triggerScan}
              >
                <AppMark />
                <span>Check selection with Turing Eyes</span>
              </button>
              <div className="context-item context-item--muted" role="menuitem">
                <span>Inspect</span>
              </div>
            </div>

              {checkedOpen && prefs.rightClickEnabled && (
                <div className="selection-popover-shell">
                    <BreakdownPopover
                      scores={sample.scores}
                      mode={mode}
                      cutoff={cutoff}
                      replayKey={scanRun}
                      onClose={() => setCheckedOpen(false)}
                      className="te-breakdown--inline"
                    />
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
