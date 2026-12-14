import { useEffect, useId, useMemo, useRef } from "react";
import type { Category } from "../data/content";
import { usePrefersReducedMotion } from "../utils/reducedMotion";

/**
 * 4x4 ordered Bayer threshold matrix normalized to [0.5/16 .. 15.5/16].
 * Rendered as integer 2px crisp SVG cells across all Turing Eyes charts.
 */
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const CELL = 2;

function bayerThreshold(col: number, row: number): number {
  return (BAYER_4X4[row & 3][col & 3] + 0.5) / 16;
}

const CATEGORY_VAR: Record<Category, string> = {
  ai: "var(--ai)",
  assisted: "var(--ed)",
  human: "var(--hu)",
};

/**
 * Animates a numeric text node directly via ref inside requestAnimationFrame
 * so count transitions cause zero React re-renders.
 */
export function useAnimatedCounterRef(
  target: number,
  {
    durationMs = 220,
    suffix = "",
    fromZeroOnMount = false,
  }: { durationMs?: number; suffix?: string; fromZeroOnMount?: boolean } = {}
) {
  const reducedMotion = usePrefersReducedMotion();
  const elRef = useRef<HTMLSpanElement | null>(null);
  const currentRef = useRef(fromZeroOnMount && !reducedMotion ? 0 : target);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    if (reducedMotion) {
      currentRef.current = target;
      el.textContent = `${Math.round(target)}${suffix}`;
      return;
    }

    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.05) {
      currentRef.current = target;
      el.textContent = `${Math.round(target)}${suffix}`;
      return;
    }

    let raf = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.6);
      const next = startVal + (target - startVal) * eased;
      currentRef.current = next;
      el.textContent = `${Math.round(next)}${suffix}`;
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        el.textContent = `${Math.round(target)}${suffix}`;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, suffix, reducedMotion]);

  return elRef;
}

function buildWedgeClipPath(cx: number, cy: number, rClip: number, value: number): string {
  if (value <= 0.1) return "M0 0Z";
  if (value >= 99.9) {
    return `M${cx - rClip} ${cy + 2} A${rClip} ${rClip} 0 0 1 ${cx + rClip} ${cy + 2} L${cx} ${cy + 2} Z`;
  }
  const rad = Math.PI - ((value / 100) * 180 * Math.PI) / 180;
  const ex = cx + rClip * Math.cos(rad);
  const ey = cy - rClip * Math.sin(rad);
  return `M${cx} ${cy + 2} L${cx - rClip} ${cy + 2} A${rClip} ${rClip} 0 0 1 ${ex.toFixed(2)} ${ey.toFixed(2)} Z`;
}

/**
 * 30-segment half-gauge rendered with 2px ordered Bayer dither dots.
 * The full 100% dither matrix is computed once; score transitions sweep the SVG
 * clip wedge, tip line, and percentage readout directly via DOM refs (0 React re-renders).
 */
export function BayerSemicircleGauge({
  value,
  category,
  label,
  assistedWins,
  delta,
  cutoff,
  animateFromZero = true,
}: {
  value: number;
  category: Category;
  label: string;
  assistedWins: boolean;
  delta: number | null;
  cutoff: number | null;
  animateFromZero?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const clipId = `gauge-clip-${uid}`;
  const reducedMotion = usePrefersReducedMotion();
  const targetValue = Math.max(0, Math.min(100, value));
  const accent = CATEGORY_VAR[category];

  const width = 256;
  const height = 146;
  const cx = 128;
  const cy = 124;
  const rInner = 76;
  const rOuter = 100;
  const rClip = rOuter + 6;
  const segments = 30;
  const gapDeg = (2.2 / 88) * 180 / Math.PI;
  const stepDeg = 180 / segments;

  const { trackPaths, fullDitherPath } = useMemo(() => {
    const tracks: string[] = [];
    for (let i = 0; i < segments; i++) {
      const a0 = Math.PI - ((i * stepDeg + gapDeg / 2) * Math.PI) / 180;
      const a1 = Math.PI - (((i + 1) * stepDeg - gapDeg / 2) * Math.PI) / 180;
      const x0o = cx + rOuter * Math.cos(a0);
      const y0o = cy - rOuter * Math.sin(a0);
      const x1o = cx + rOuter * Math.cos(a1);
      const y1o = cy - rOuter * Math.sin(a1);
      const x1i = cx + rInner * Math.cos(a1);
      const y1i = cy - rInner * Math.sin(a1);
      const x0i = cx + rInner * Math.cos(a0);
      const y0i = cy - rInner * Math.sin(a0);
      tracks.push(
        `M${x0o.toFixed(1)} ${y0o.toFixed(1)} A${rOuter} ${rOuter} 0 0 1 ${x1o.toFixed(1)} ${y1o.toFixed(1)} L${x1i.toFixed(1)} ${y1i.toFixed(1)} A${rInner} ${rInner} 0 0 0 ${x0i.toFixed(1)} ${y0i.toFixed(1)} Z`
      );
    }

    const cmds: string[] = [];
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);

    for (let row = 0; row < rows; row++) {
      const py = row * CELL + CELL * 0.5;
      if (py > cy + 1 || py < cy - rOuter - 1) continue;

      let runStart = -1;
      for (let col = 0; col <= cols; col++) {
        let on = false;
        if (col < cols) {
          const px = col * CELL + CELL * 0.5;
          const dx = px - cx;
          const dy = cy - py;
          const dist = Math.hypot(dx, dy);
          if (dist >= rInner && dist <= rOuter && dy >= 0) {
            const deg = (Math.acos(Math.max(-1, Math.min(1, -dx / dist))) * 180) / Math.PI;
            const withinSeg = deg % stepDeg;
            if (withinSeg >= gapDeg / 2 && withinSeg <= stepDeg - gapDeg / 2) {
              const progress = deg / 180;
              const radialBoost = 0.08 * ((dist - rInner) / (rOuter - rInner));
              const density = Math.min(
                0.95,
                0.16 + 0.78 * Math.pow(progress, 0.88) + radialBoost
              );
              on = density > bayerThreshold(col, row);
            }
          }
        }

        if (on && runStart === -1) {
          runStart = col;
        } else if (!on && runStart !== -1) {
          const runCols = col - runStart;
          cmds.push(`M${runStart * CELL} ${row * CELL}h${runCols * CELL}v${CELL}h-${runCols * CELL}z`);
          runStart = -1;
        }
      }
    }

    return { trackPaths: tracks, fullDitherPath: cmds.join("") };
  }, []);

  const initialValue = animateFromZero && !reducedMotion ? 0 : targetValue;
  const currentRef = useRef(initialValue);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const tipLineRef = useRef<SVGLineElement | null>(null);
  const pctRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const applyValue = (v: number) => {
      if (clipPathRef.current) {
        clipPathRef.current.setAttribute("d", buildWedgeClipPath(cx, cy, rClip, v));
      }
      if (tipLineRef.current) {
        if (v > 2) {
          const tipRad = Math.PI - ((v / 100) * 180 * Math.PI) / 180;
          tipLineRef.current.setAttribute("x1", (cx + rInner * Math.cos(tipRad)).toFixed(2));
          tipLineRef.current.setAttribute("y1", (cy - rInner * Math.sin(tipRad)).toFixed(2));
          tipLineRef.current.setAttribute("x2", (cx + rOuter * Math.cos(tipRad)).toFixed(2));
          tipLineRef.current.setAttribute("y2", (cy - rOuter * Math.sin(tipRad)).toFixed(2));
          tipLineRef.current.style.opacity = "1";
        } else {
          tipLineRef.current.style.opacity = "0";
        }
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${Math.round(v)}%`;
      }
    };

    if (reducedMotion) {
      currentRef.current = targetValue;
      applyValue(targetValue);
      return;
    }

    const startVal = currentRef.current;
    if (Math.abs(targetValue - startVal) < 0.05) {
      currentRef.current = targetValue;
      applyValue(targetValue);
      return;
    }

    let raf = 0;
    const durationMs = 400;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.6);
      const next = startVal + (targetValue - startVal) * eased;
      currentRef.current = next;
      applyValue(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = targetValue;
        applyValue(targetValue);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetValue, reducedMotion]);

  const cutoffGeom = useMemo(() => {
    if (cutoff === null) return null;
    const c = cutoff;
    const rad = Math.PI - ((c / 100) * 180 * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x1: cx + (rInner - 3) * cos,
      y1: cy - (rInner - 3) * sin,
      x2: cx + (rOuter + 6) * cos,
      y2: cy - (rOuter + 6) * sin,
      tx: cx + (rOuter + 17) * cos,
      ty: cy - (rOuter + 15) * sin,
      value: c,
    };
  }, [cutoff]);

  const initTipRad = Math.PI - ((initialValue / 100) * 180 * Math.PI) / 180;

  return (
    <div className="gauge-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="gauge-svg"
        role="img"
        aria-label={`${label} ${targetValue} percent`}
      >
        <defs>
          <clipPath id={clipId}>
            <path ref={clipPathRef} d={buildWedgeClipPath(cx, cy, rClip, initialValue)} />
          </clipPath>
        </defs>

        <g fill="oklch(1 0 0 / 0.055)">
          {trackPaths.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>

        <path
          d={fullDitherPath}
          fill={accent}
          clipPath={`url(#${clipId})`}
          shapeRendering="crispEdges"
        />

        <line
          ref={tipLineRef}
          x1={(cx + rInner * Math.cos(initTipRad)).toFixed(2)}
          y1={(cy - rInner * Math.sin(initTipRad)).toFixed(2)}
          x2={(cx + rOuter * Math.cos(initTipRad)).toFixed(2)}
          y2={(cy - rOuter * Math.sin(initTipRad)).toFixed(2)}
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="butt"
          style={{ opacity: initialValue > 2 ? 1 : 0 }}
        />

        {cutoffGeom && (
          <g>
            <line
              x1={cutoffGeom.x1}
              y1={cutoffGeom.y1}
              x2={cutoffGeom.x2}
              y2={cutoffGeom.y2}
              stroke="var(--d-well)"
              strokeWidth="3.5"
            />
            <line
              x1={cutoffGeom.x1}
              y1={cutoffGeom.y1}
              x2={cutoffGeom.x2}
              y2={cutoffGeom.y2}
              stroke="var(--d-text)"
              strokeWidth="1.35"
            />
            <text
              x={cutoffGeom.tx}
              y={cutoffGeom.ty}
              textAnchor="middle"
              dominantBaseline="central"
              className="gauge-cutoff-label"
            >
              {cutoffGeom.value}%
            </text>
          </g>
        )}

        <text x={cx - rOuter + 12} y={cy + 16} textAnchor="middle" className="gauge-tick">
          0
        </text>
        <text x={cx + rOuter - 12} y={cy + 16} textAnchor="middle" className="gauge-tick">
          100
        </text>
      </svg>

      <div className="gauge-readout">
        <div ref={pctRef} className="gauge-pct">
          {Math.round(initialValue)}%
        </div>
        <div className="gauge-mode">{label}</div>
        {assistedWins && <div className="gauge-delta">Assisted outweighs AI</div>}
        {delta !== null && (
          <div className="gauge-delta">
            {delta >= 0 ? `+${delta}` : delta} vs cutoff
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Horizontal 8px (4 x 2px cell) uniform 50% Bayer checkerboard score bar with crisp 2px solid end cap.
 * Full checkerboard path is computed once; bar sweep + optional value readout run via direct DOM refs.
 */
export function BayerScoreBar({
  value,
  category,
  valueElRef,
}: {
  value: number;
  category: Category;
  valueElRef?: React.RefObject<HTMLSpanElement | null>;
}) {
  const uid = useId().replace(/:/g, "");
  const clipId = `bar-clip-${uid}`;
  const reducedMotion = usePrefersReducedMotion();
  const target = Math.max(0, Math.min(100, value));
  const accent = CATEGORY_VAR[category];
  const width = 124;
  const height = 8;

  const fullCheckerPath = useMemo(() => {
    const cols = width / CELL;
    const rows = height / CELL;
    const density = 0.5;
    const cmds: string[] = [];

    for (let row = 0; row < rows; row++) {
      let runStart = -1;
      for (let col = 0; col <= cols; col++) {
        const on = col < cols && density > bayerThreshold(col, row);
        if (on && runStart === -1) {
          runStart = col;
        } else if (!on && runStart !== -1) {
          const w = (col - runStart) * CELL;
          cmds.push(`M${runStart * CELL} ${row * CELL}h${w}v${CELL}h-${w}z`);
          runStart = -1;
        }
      }
    }

    return cmds.join("");
  }, []);

  const initial = reducedMotion ? target : 0;
  const currentRef = useRef(initial);
  const clipRectRef = useRef<SVGRectElement | null>(null);
  const capRectRef = useRef<SVGRectElement | null>(null);

  useEffect(() => {
    const apply = (pctVal: number) => {
      const rawW = Math.round((pctVal / 100) * width);
      const fillW = pctVal > 0.5 ? Math.max(4, rawW - (rawW % CELL)) : 0;
      if (clipRectRef.current) {
        clipRectRef.current.setAttribute("width", String(fillW));
      }
      if (capRectRef.current) {
        if (fillW >= 4) {
          capRectRef.current.setAttribute("x", String(fillW - 2));
          capRectRef.current.style.opacity = "1";
        } else {
          capRectRef.current.style.opacity = "0";
        }
      }
      if (valueElRef?.current) {
        valueElRef.current.textContent = `${Math.round(pctVal)}%`;
      }
    };

    if (reducedMotion) {
      currentRef.current = target;
      apply(target);
      return;
    }

    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.05) {
      currentRef.current = target;
      apply(target);
      return;
    }

    let raf = 0;
    const durationMs = 340;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.6);
      const next = startVal + (target - startVal) * eased;
      currentRef.current = next;
      apply(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        apply(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reducedMotion, valueElRef]);

  const initFillW = initial > 0.5 ? Math.max(4, Math.round((initial / 100) * width) - (Math.round((initial / 100) * width) % CELL)) : 0;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="score-bar-svg" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect ref={clipRectRef} x={0} y={0} width={initFillW} height={height} />
        </clipPath>
      </defs>
      <rect width={width} height={height} rx="1" fill="oklch(1 0 0 / 0.05)" />
      <path
        d={fullCheckerPath}
        fill={accent}
        clipPath={`url(#${clipId})`}
        shapeRendering="crispEdges"
      />
      <rect
        ref={capRectRef}
        x={Math.max(0, initFillW - 2)}
        y={0}
        width={2}
        height={height}
        fill={accent}
        shapeRendering="crispEdges"
        style={{ opacity: initFillW >= 4 ? 1 : 0 }}
      />
    </svg>
  );
}

/**
 * 24-hour oscilloscope peak wave for the 348px toolbar.
 * Pointer scrubbing updates the crosshair and external label ref directly via DOM writes
 * with cached bounds on pointerenter (zero React re-renders and zero layout reads per move).
 */
export function BayerOscilloscope({
  samples,
  cutoff,
  disabled = false,
  onScrubSample,
}: {
  samples: number[];
  cutoff: number;
  disabled?: boolean;
  onScrubSample?: (info: { time: string; peak: number } | null) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const clipAboveId = `osc-above-${uid}`;
  const clipBelowId = `osc-below-${uid}`;

  const rectRef = useRef<DOMRect | null>(null);
  const hoverGroupRef = useRef<SVGGElement | null>(null);
  const hoverLineRef = useRef<SVGLineElement | null>(null);
  const hoverDotRef = useRef<SVGRectElement | null>(null);

  const width = 304;
  const height = 82;
  const plotTop = 8;
  const plotBottom = 60;
  const plotH = plotBottom - plotTop;
  const clampedCutoff = cutoff;
  const cutoffY = Math.round(plotBottom - (clampedCutoff / 100) * plotH);

  const { linePath, mintPath, coralPath } = useMemo(() => {
    const n = samples.length;
    const stepX = width / (n - 1);

    const sampleAtX = (x: number): number => {
      const f = (x / width) * (n - 1);
      const i0 = Math.max(0, Math.min(n - 1, Math.floor(f)));
      const i1 = Math.min(n - 1, i0 + 1);
      const t = f - i0;
      const mu = (1 - Math.cos(t * Math.PI)) * 0.5;
      return samples[i0] * (1 - mu) + samples[i1] * mu;
    };

    const pts: string[] = [];
    for (let i = 0; i < n; i++) {
      const x = i * stepX;
      const y = plotBottom - (samples[i] / 100) * plotH;
      pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }

    const mintCmds: string[] = [];
    const coralCmds: string[] = [];
    const cols = Math.floor(width / CELL);
    const rows = Math.floor(plotBottom / CELL);

    for (let row = Math.floor(plotTop / CELL); row < rows; row++) {
      const py = row * CELL + CELL * 0.5;
      let mintRun = -1;
      let coralRun = -1;

      for (let col = 0; col <= cols; col++) {
        let isMint = false;
        let isCoral = false;

        if (col < cols) {
          const px = col * CELL + CELL * 0.5;
          const v = sampleAtX(px);
          const cyVal = plotBottom - (v / 100) * plotH;
          if (py >= cyVal) {
            const thresh = bayerThreshold(col, row);
            if (py < cutoffY) {
              const peakH = Math.max(4, cutoffY - cyVal);
              const tPeak = 1 - (py - cyVal) / peakH;
              const density = 0.52 + 0.3 * tPeak;
              isCoral = density > thresh;
            } else {
              const fracFromBottom = 1 - (py - cyVal) / Math.max(8, plotBottom - cyVal);
              const heightBias = (plotBottom - py) / plotH;
              const density = 0.025 + 0.15 * fracFromBottom + 0.11 * heightBias;
              isMint = density > thresh;
            }
          }
        }

        if (isMint && mintRun === -1) mintRun = col;
        else if (!isMint && mintRun !== -1) {
          const w = (col - mintRun) * CELL;
          mintCmds.push(`M${mintRun * CELL} ${row * CELL}h${w}v${CELL}h-${w}z`);
          mintRun = -1;
        }

        if (isCoral && coralRun === -1) coralRun = col;
        else if (!isCoral && coralRun !== -1) {
          const w = (col - coralRun) * CELL;
          coralCmds.push(`M${coralRun * CELL} ${row * CELL}h${w}v${CELL}h-${w}z`);
          coralRun = -1;
        }
      }
    }

    return {
      linePath: pts.join(" "),
      mintPath: mintCmds.join(""),
      coralPath: coralCmds.join(""),
    };
  }, [samples, cutoffY]);

  const hideHover = () => {
    rectRef.current = null;
    if (hoverGroupRef.current) {
      hoverGroupRef.current.style.opacity = "0";
    }
    onScrubSample?.(null);
  };

  useEffect(() => {
    if (disabled && hoverGroupRef.current) {
      hoverGroupRef.current.style.opacity = "0";
    }
  }, [disabled]);

  const handlePointerEnter = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || e.pointerType !== "mouse") return;
    rectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || e.pointerType !== "mouse") return;
    const rect = rectRef.current ?? e.currentTarget.getBoundingClientRect();
    rectRef.current = rect;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.round(ratio * (samples.length - 1));
    const x = (idx / (samples.length - 1)) * width;
    const y = plotBottom - (samples[idx] / 100) * plotH;
    const flagged = samples[idx] >= clampedCutoff;

    if (hoverLineRef.current) {
      hoverLineRef.current.setAttribute("x1", x.toFixed(1));
      hoverLineRef.current.setAttribute("x2", x.toFixed(1));
    }
    if (hoverDotRef.current) {
      hoverDotRef.current.setAttribute("x", (x - 2.5).toFixed(1));
      hoverDotRef.current.setAttribute("y", (y - 2.5).toFixed(1));
      hoverDotRef.current.setAttribute("fill", flagged ? "var(--ai)" : "var(--hu)");
    }
    if (hoverGroupRef.current) {
      hoverGroupRef.current.style.opacity = "1";
    }

    if (onScrubSample) {
      const totalMinutes = idx * 30;
      const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
      const mm = String(totalMinutes % 60).padStart(2, "0");
      onScrubSample({ time: `${hh}:${mm}`, peak: samples[idx] });
    }
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`osc-svg${disabled ? " is-muted" : ""}`}
      role="img"
      aria-label={`24 hour peak activity with ${clampedCutoff} percent AI cutoff`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={hideHover}
    >
      <defs>
        <clipPath id={clipAboveId}>
          <rect x="0" y="0" width={width} height={cutoffY} />
        </clipPath>
        <clipPath id={clipBelowId}>
          <rect x="0" y={cutoffY} width={width} height={height - cutoffY} />
        </clipPath>
      </defs>

      {[0.25, 0.5, 0.75].map((frac) => (
        <line
          key={frac}
          x1={width * frac}
          y1={plotTop}
          x2={width * frac}
          y2={plotBottom}
          stroke="oklch(1 0 0 / 0.04)"
          strokeWidth="1"
        />
      ))}

      <path d={mintPath} fill={disabled ? "var(--d-muted)" : "var(--hu)"} shapeRendering="crispEdges" />
      <path d={coralPath} fill={disabled ? "var(--d-dim)" : "var(--ai)"} shapeRendering="crispEdges" />

      <path
        d={linePath}
        fill="none"
        stroke={disabled ? "oklch(1 0 0 / 0.3)" : "var(--hu)"}
        strokeWidth="1.15"
        strokeOpacity="0.82"
        clipPath={`url(#${clipBelowId})`}
      />
      <path
        d={linePath}
        fill="none"
        stroke={disabled ? "oklch(1 0 0 / 0.45)" : "var(--ai)"}
        strokeWidth="1.3"
        clipPath={`url(#${clipAboveId})`}
      />

      <line
        x1="0"
        y1={cutoffY}
        x2={width}
        y2={cutoffY}
        stroke="oklch(1 0 0 / 0.28)"
        strokeWidth="1"
        strokeDasharray="2 3"
      />
      <line
        x1="0"
        y1={plotBottom}
        x2={width}
        y2={plotBottom}
        stroke="oklch(1 0 0 / 0.09)"
        strokeWidth="1"
      />

      <g ref={hoverGroupRef} pointerEvents="none" style={{ opacity: 0 }}>
        <line
          ref={hoverLineRef}
          x1={0}
          y1={plotTop}
          x2={0}
          y2={plotBottom}
          stroke="oklch(0.967 0.003 265 / 0.45)"
          strokeWidth="1"
        />
        <rect
          ref={hoverDotRef}
          x={-2.5}
          y={plotBottom - 2.5}
          width="5"
          height="5"
          rx="1"
          fill="var(--hu)"
          stroke="var(--d-text)"
          strokeWidth="1"
        />
      </g>

      <text x={width - 2} y={Math.max(10, cutoffY - 5)} textAnchor="end" className="osc-cutoff-tag">
        {clampedCutoff}%
      </text>

      {[
        { label: "00:00", x: 0, anchor: "start" as const },
        { label: "06:00", x: width * 0.25, anchor: "middle" as const },
        { label: "12:00", x: width * 0.5, anchor: "middle" as const },
        { label: "18:00", x: width * 0.75, anchor: "middle" as const },
        { label: "24:00", x: width, anchor: "end" as const },
      ].map((t) => (
        <text key={t.label} x={t.x} y={height - 3} textAnchor={t.anchor} className="osc-tick">
          {t.label}
        </text>
      ))}
    </svg>
  );
}

/**
 * 20-bucket Bayer-dithered score distribution histogram for the AI Cutoff panel.
 */
export function BayerHistogram({
  buckets,
  cutoff,
  isAutomatic,
  disabled = false,
}: {
  buckets: number[];
  cutoff: number;
  isAutomatic: boolean;
  disabled?: boolean;
}) {
  const width = 304;
  const height = 96;
  const plotLeft = 26;
  const plotRight = 300;
  const plotTop = 24;
  const plotBottom = 76;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;
  const maxVal = 40;

  const { mutedPath, flaggedPath } = useMemo(() => {
    const mutedCmds: string[] = [];
    const flaggedCmds: string[] = [];
    const n = buckets.length;
    const slotW = plotW / n;
    const barW = 8;

    for (let i = 0; i < n; i++) {
      const count = buckets[i];
      if (count <= 0) continue;
      const bucketMid = i * 5 + 2.5;
      const isFlagged = !isAutomatic && bucketMid >= cutoff;
      const target = isFlagged ? flaggedCmds : mutedCmds;

      const barH = Math.max(4, Math.round((count / maxVal) * plotH));
      const snappedH = barH - (barH % CELL);
      const x0 = Math.round(plotLeft + i * slotW + (slotW - barW) / 2);
      const snappedX = x0 - (x0 % CELL);
      const y0 = plotBottom - snappedH;
      const rows = snappedH / CELL;
      const cols = barW / CELL;

      for (let r = 0; r < rows; r++) {
        const y = y0 + r * CELL;
        const rowFromBottom = (rows - 1 - r) / Math.max(1, rows - 1);
        const density = isFlagged
          ? 0.56 + 0.24 * rowFromBottom
          : 0.38 + 0.2 * rowFromBottom;

        let runStart = -1;
        for (let c = 0; c <= cols; c++) {
          const on =
            c < cols &&
            density > bayerThreshold((snappedX / CELL + c) | 0, (y / CELL) | 0);
          if (on && runStart === -1) runStart = c;
          else if (!on && runStart !== -1) {
            const w = (c - runStart) * CELL;
            target.push(`M${snappedX + runStart * CELL} ${y}h${w}v${CELL}h-${w}z`);
            runStart = -1;
          }
        }
      }
    }

    return { mutedPath: mutedCmds.join(""), flaggedPath: flaggedCmds.join("") };
  }, [buckets, cutoff, isAutomatic]);

  const cutoffX = Math.round(plotLeft + (cutoff / 100) * plotW);
  const tagW = 34;
  const tagX = Math.max(plotLeft, Math.min(plotRight - tagW, cutoffX - tagW / 2));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`hist-svg${disabled ? " is-muted" : ""}`}
      role="img"
      aria-label={`Score distribution histogram with cutoff at ${cutoff} percent`}
    >
      <line
        x1={plotLeft}
        y1={plotBottom}
        x2={plotRight}
        y2={plotBottom}
        stroke="oklch(1 0 0 / 0.09)"
        strokeWidth="1"
      />

      {[0, 20, 40].map((v) => {
        const y = plotBottom - (v / maxVal) * plotH;
        return (
          <text key={v} x={plotLeft - 8} y={y + 3} textAnchor="end" className="osc-tick">
            {v}
          </text>
        );
      })}

      <path d={mutedPath} fill="oklch(1 0 0 / 0.44)" shapeRendering="crispEdges" />
      <path
        d={flaggedPath}
        fill={disabled ? "oklch(1 0 0 / 0.45)" : "var(--ai)"}
        shapeRendering="crispEdges"
      />

      {!isAutomatic && (
        <g>
          <line
            x1={cutoffX}
            y1={plotTop - 4}
            x2={cutoffX}
            y2={plotBottom}
            stroke="var(--d-text)"
            strokeWidth="1.25"
          />
          <rect x={tagX} y={2} width={tagW} height={15} rx={3} fill="var(--d-text)" />
          <text x={tagX + tagW / 2} y={12.5} textAnchor="middle" className="hist-cutoff-tag">
            {cutoff}%
          </text>
        </g>
      )}

      {[0, 25, 50, 75, 100].map((t) => {
        const x = plotLeft + (t / 100) * plotW;
        const anchor = t === 0 ? "start" : t === 100 ? "end" : "middle";
        return (
          <text key={t} x={x} y={height - 3} textAnchor={anchor} className="osc-tick">
            {t}
          </text>
        );
      })}
    </svg>
  );
}
