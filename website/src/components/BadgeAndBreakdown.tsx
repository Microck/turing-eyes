import { useEffect, useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AUTO_CUTOFF,
  BREAKDOWN_WARNING,
  CATEGORY_META,
  classifyScores,
  type BadgePreferences,
  type Category,
  type PostScores,
  type ScoringMode,
} from "../data/content";
import { BayerScoreBar, BayerSemicircleGauge } from "./BayerGraphics";
import { BadgeGlyph } from "./Icons";

export function TuringBadge({
  category,
  score,
  prefs,
  surface = "dark",
  expanded = false,
  controlsId,
  onClick,
  asDisplay = false,
}: {
  category: Category;
  score?: number;
  prefs: BadgePreferences;
  surface?: "dark" | "light";
  expanded?: boolean;
  controlsId?: string;
  onClick?: () => void;
  asDisplay?: boolean;
}) {
  const cat = prefs.categories[category];
  if (!cat.visible && !asDisplay) {
    return null;
  }

  const labelText = cat.label.trim();
  const displayText =
    cat.showScore && typeof score === "number"
      ? labelText
        ? `${labelText} ${score}%`
        : `${score}%`
      : labelText;

  const classNames = [
    "te-badge",
    `te-badge--${category}`,
    `te-badge--${prefs.style}`,
    `te-badge--outline-${prefs.outline}`,
    `te-badge--${surface}`,
    expanded ? "is-open" : "",
    !cat.visible ? "is-hidden-preview" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const styleVars = {
    "--badge-opacity": `${Math.max(20, cat.opacity) / 100}`,
    "--badge-tint": `${cat.fillTint}%`,
  } as React.CSSProperties;

  const inner = (
    <>
      <BadgeGlyph category={category} classic={prefs.style === "classic"} />
      {displayText && <span className="te-badge-text">{displayText}</span>}
    </>
  );

  if (asDisplay) {
    return (
      <span className={classNames} style={styleVars}>
        {inner}
      </span>
    );
  }

  const accessibleName = `Inspect ${CATEGORY_META[category].name} breakdown${
    typeof score === "number" ? `, ${score} percent` : ""
  }`;

  return (
    <button
      type="button"
      className={classNames}
      style={styleVars}
      aria-expanded={expanded}
      aria-controls={controlsId}
      aria-label={accessibleName}
      onClick={onClick}
    >
      {inner}
    </button>
  );
}

function AnimatedScoreRow({
  category,
  label,
  value,
}: {
  category: Category;
  label: string;
  value: number;
}) {
  const valueElRef = useRef<HTMLSpanElement | null>(null);
  return (
    <div className="te-score-row">
      <span className={`te-score-name te-score-name--${category}`}>{label}</span>
      <BayerScoreBar value={value} category={category} valueElRef={valueElRef} />
      <span ref={valueElRef} className="te-score-val">
        {value}%
      </span>
    </div>
  );
}

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export function BreakdownPopover({
  id,
  scores,
  mode,
  cutoff,
  onClose,
  className,
  animateFromZero = true,
}: {
  id?: string;
  scores: PostScores;
  mode: ScoringMode;
  cutoff: number;
  onClose?: () => void;
  className?: string;
  animateFromZero?: boolean;
}) {
  const autoId = useId();
  const reducedMotion = useReducedMotion();
  const { category, displayValue, delta, gaugeLabel } = classifyScores(
    scores,
    mode,
    cutoff
  );

  useEffect(() => {
    if (!onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <motion.div
      id={id ?? autoId}
      role="region"
      aria-label="Score breakdown"
      className={`te-breakdown${className ? ` ${className}` : ""}`}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, transform: "scale(0.95) translateY(-4px)" }
      }
      animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0.12 } }
          : {
              opacity: 0,
              transform: "scale(0.96) translateY(-4px)",
              transition: { duration: 0.14, ease: EASE_OUT_STRONG },
            }
      }
      transition={{ duration: 0.2, ease: EASE_OUT_STRONG }}
    >
      <div className="te-breakdown-well te-breakdown-gauge-well">
        <BayerSemicircleGauge
          value={displayValue}
          category={category}
          label={gaugeLabel}
          delta={delta}
          cutoff={mode === "custom" ? cutoff : AUTO_CUTOFF}
          assistedWins={mode === "automatic" && scores.assisted > scores.ai && displayValue >= AUTO_CUTOFF}
          animateFromZero={animateFromZero}
        />
      </div>

      <div className="te-breakdown-well te-breakdown-bars-well">
        <div className="te-score-rows">
          <AnimatedScoreRow category="ai" label="AI" value={scores.ai} />
          <AnimatedScoreRow category="assisted" label="Assisted" value={scores.assisted} />
          <AnimatedScoreRow category="human" label="Human" value={scores.human} />
        </div>

      </div>
      <p className="te-breakdown-warning">{BREAKDOWN_WARNING}</p>
    </motion.div>
  );
}
