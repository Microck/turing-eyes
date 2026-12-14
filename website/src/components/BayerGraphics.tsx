import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { Category } from "../data/content";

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
 * Ease-out numeric interpolation for Bayer gauges and score bars on state changes.
 * Jumps straight to target under prefers-reduced-motion.
 */
export function useAnimatedValue(
  target: number,
  { durationMs = 360, fromZeroOnMount = false }: { durationMs?: number; fromZeroOnMount?: boolean } = {}
): number {
  const reducedMotion = useReducedMotion();
  const initial = fromZeroOnMount && !reducedMotion ? 0 : target;
  const [current, setCurrent] = useState(initial);
  const currentRef = useRef(initial);

  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = target;
      setCurrent(target);
      return;
    }

    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.05) {
      currentRef.current = target;
      setCurrent(target);
      return;
    }

    let raf = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.6);
      const next = startVal + (target - startVal) * eased;
      currentRef.current = next;
      setCurrent(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setCurrent(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reducedMotion]);

  return current;
}

/**
 * 20-segment half-gauge rendered with 2px ordered Bayer dither dots.
 * Matched 1:1 to ref-s3-breakdown-full & ref-s4-rightclick-breakdown:
 * slim 24px radial band (rInner=80, rOuter=104) leaving wide breathing room around the central readout.
 */
export function BayerSemicircleGauge({
  value,
  category,
  label,
  delta,
  cutoff,
  animateFromZero = true,
}: {
  value: number;
  category: Category;
  label: string;
  delta: number | null;
  cutoff: number | null;
  animateFromZero?: boolean;
}) {
  const targetValue = Math.max(0, Math.min(100, value));
  const animated = useAnimatedValue(targetValue, {
    durationMs: 400,
    fromZeroOnMount: animateFromZero,
  });
  const displayInt = Math.round(animated);
  const accent = CATEGORY_VAR[category];

  const width = 268;
  const height = 166;
  const cx = 134;
  const cy = 142;
  const rInner = 80;
  const rOuter = 104;
  const segments = 20;
  const gapDeg = 1.65;
  const stepDeg = 180 / segments;

  const trackPaths = useMemo(() => {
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
    return tracks;
  }, []);

  const quantValue = Math.round(animated * 2) / 2;

  const { ditherPath, tipLine } = useMemo(() => {
    const filledAngleDeg = (quantValue / 100) * 180;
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
            if (deg <= filledAngleDeg) {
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

    const tipRad = Math.PI - (filledAngleDeg * Math.PI) / 180;
    const tip =
      quantValue > 2
        ? {
            x1: cx + rInner * Math.cos(tipRad),
            y1: cy - rInner * Math.sin(tipRad),
            x2: cx + rOuter * Math.cos(tipRad),
            y2: cy - rOuter * Math.sin(tipRad),
          }
        : null;

    return { ditherPath: cmds.join(""), tipLine: tip };
  }, [quantValue]);

  const cutoffGeom = useMemo(() => {
    if (cutoff === null) return null;
    const c = Math.max(5, Math.min(95, cutoff));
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

  return (
    <div className="gauge-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="gauge-svg"
        role="img"
        aria-label={`${label} ${targetValue} percent`}
      >
        <g fill="oklch(1 0 0 / 0.055)">
          {trackPaths.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>

        <path d={ditherPath} fill={accent} shapeRendering="crispEdges" />

        {tipLine && (
          <line
            x1={tipLine.x1}
            y1={tipLine.y1}
            x2={tipLine.x2}
            y2={tipLine.y2}
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="butt"
          />
        )}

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
              {cutoffGeom.value}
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
        <div className="gauge-pct">{displayInt}%</div>
        <div className="gauge-mode">{label}</div>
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
 * Horizontal 6px (3 x 2px cell) uniform 50% Bayer checkerboard score bar with crisp 2px solid end cap.
 * Matched 1:1 to ref-s3-breakdown-full & ref-s4-rightclick-breakdown.
 */
export function BayerScoreBar({
  value,
  category,
}: {
  value: number;
  category: Category;
}) {
  const target = Math.max(0, Math.min(100, value));
  const animated = useAnimatedValue(target, { durationMs: 340, fromZeroOnMount: true });
  const pct = Math.round(animated);
  const accent = CATEGORY_VAR[category];
  const width = 124;
  const height = 6;

  const { ditherPath, capX } = useMemo(() => {
    const rawW = Math.round((pct / 100) * width);
    const fillW = pct > 0 ? Math.max(4, rawW - (rawW % CELL)) : 0;
    const cols = fillW / CELL;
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

    return { ditherPath: cmds.join(""), capX: fillW >= 4 ? fillW - 2 : -1 };
  }, [pct]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="score-bar-svg" aria-hidden="true">
      <rect width={width} height={height} rx="1" fill="oklch(1 0 0 / 0.05)" />
      {ditherPath && <path d={ditherPath} fill={accent} shapeRendering="crispEdges" />}
      {capX >= 0 && (
        <rect x={capX} y={0} width={2} height={height} fill={accent} shapeRendering="crispEdges" />
      )}
    </svg>
  );
}

/**
 * 24-hour oscilloscope peak wave for the 348px toolbar.
 * Generous 16px clearance below the plot baseline so 00:00..24:00 ticks never crowd the dither.
 */
export function BayerOscilloscope({
  samples,
  cutoff,
  disabled = false,
  onHoverSample,
}: {
  samples: number[];
  cutoff: number;
  disabled?: boolean;
  onHoverSample?: (info: { time: string; peak: number } | null) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const clipAboveId = `osc-above-${uid}`;
  const clipBelowId = `osc-below-${uid}`;

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 304;
  const height = 82;
  const plotTop = 8;
  const plotBottom = 60;
  const plotH = plotBottom - plotTop;
  const clampedCutoff = Math.max(10, Math.min(95, cutoff));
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

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (samples.length - 1));
    setHoverIdx(idx);
    if (onHoverSample) {
      const totalMinutes = idx * 30;
      const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
      const mm = String(totalMinutes % 60).padStart(2, "0");
      onHoverSample({ time: `${hh}:${mm}`, peak: samples[idx] });
    }
  };

  const handlePointerLeave = () => {
    setHoverIdx(null);
    onHoverSample?.(null);
  };

  const hoverPoint =
    hoverIdx !== null && !disabled
      ? {
          x: (hoverIdx / (samples.length - 1)) * width,
          y: plotBottom - (samples[hoverIdx] / 100) * plotH,
          flagged: samples[hoverIdx] >= clampedCutoff,
        }
      : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`osc-svg${disabled ? " is-muted" : ""}`}
      role="img"
      aria-label={`24 hour peak activity with ${clampedCutoff} percent AI cutoff`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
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

      {hoverPoint && (
        <g pointerEvents="none">
          <line
            x1={hoverPoint.x}
            y1={plotTop}
            x2={hoverPoint.x}
            y2={plotBottom}
            stroke="oklch(0.967 0.003 265 / 0.45)"
            strokeWidth="1"
          />
          <rect
            x={hoverPoint.x - 2.5}
            y={hoverPoint.y - 2.5}
            width="5"
            height="5"
            rx="1"
            fill={hoverPoint.flagged ? "var(--ai)" : "var(--hu)"}
            stroke="var(--d-text)"
            strokeWidth="1"
          />
        </g>
      )}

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
 * Generous left/bottom clearance so 0/20/40 and 0/25/50/75/100 never touch the dither bars.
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
