import { memo, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { BAR_MASK_DENSE, BAR_MASK_SPARSE } from "./BayerPageGraphics";
import { SegmentIndicator } from "./SegmentIndicator";
import {
  DETECTORS,
  MISSED,
  SUITES,
  findRow,
  type DetectorId,
  type Percent,
  type Row,
} from "../data/benchmarks";

import "../styles/benchmarks.css";

/*
 * Every chart here reads its numbers from data/benchmarks.ts and prints each one as text beside its mark. The
 * drawings are hidden from assistive tech, which gets the same rows as lists.
 *
 * Marks are placed in percentages and sized in pixels, so a chart fits any width without shrinking its text.
 */

const suiteById = (id: string) => SUITES.find((suite) => suite.id === id)!;

export const isOurs = (id: DetectorId) => "repo" in DETECTORS[id];

export const fullName = ({ detector, version }: Row) => [DETECTORS[detector].name, version].filter(Boolean).join(" ");

/** How far along an axis a value sits, from 0 to 100. */
const along = (value: Percent, [from, to]: readonly [number, number]) =>
  Math.min(100, ((Number(value) - from) / (to - from)) * 100);

const detectorSpriteSlots = {
  ecoslop: 0, ecoslopPg41: 0, smaug35b: 1, smaugE4b: 1, gptzero: 2, mesmer4b: 3, mesmer9b: 3,
  voi4b: 4, meld: 5, zerogpt: 6, originality: 7, copyleaks: 8, winston: 9, vibeflow: 10, pangram: 11,
  te4b: null, te9b: null,
} satisfies Record<DetectorId, number | null>;

const rankings = [
  {
    title: "AI detection",
    hint: "Higher is better",
    tests: [
      ["epoch", 0, "Epoch AI"],
      ["humanizerbench", 0, "HumanizerBench"],
      ["uchicago-stealthgpt", 1, "UChicago StealthGPT"],
      ["epoch-imitation-only", 0, "Epoch AI · Imitations"],
      ["uchicago-frontier", 1, "UChicago · Unedited AI"],
      ["anagram", 0, "AnagramBench · AUROC"],
      ["otd-fable", 0, "OTD Fable · AUROC"],
    ],
  },
  {
    title: "Human writing flagged by mistake",
    hint: "Lower is better",
    tests: [
      ["epoch", 1, "Epoch AI"], ["toefl", 0, "TOEFL essays"], ["fineweb", 0, "FineWeb pages"],
      ["ellipse", 0, "ELLIPSE essays"], ["uchicago-human", 0, "UChicago · Human texts"],
      ["otd-scientific", 0, "Scientific writing"], ["youtube", 0, "YouTube transcripts"], ["anagram", 1, "AnagramBench"],
    ],
  },
] as const;

type Precision = "full" | "quantized";

const Ranking = memo(function Ranking({
  id,
  index,
  label,
  precision,
  open,
  instant,
  onHoverStart,
  onHoverEnd,
  onToggle,
  onClose,
}: {
  id: string;
  index: number;
  label: string;
  precision: Precision;
  open: boolean;
  instant: boolean;
  onHoverStart: (key: string) => void;
  onHoverEnd: (key: string) => void;
  onToggle: (key: string) => void;
  onClose: () => void;
}) {
  const tipId = useId();
  const chartKey = `${id}-${index}`;
  const suite = suiteById(id);
  const metric = suite.metrics[index];
  const missed = metric.label === MISSED;
  const lower = !missed && metric.better === "lower";
  const rows = suite.rows.flatMap((row) => {
    const useQuantized = precision === "quantized" && row.quantized?.values[index] != null;
    const value = useQuantized ? row.quantized!.values[index] : row.values[index];
    if (value == null) return [];
    const score = missed ? (100 - Number(value)).toFixed(2) : value;
    return [{ row, score, format: useQuantized ? row.quantized!.format : undefined }];
  }).sort((a, b) => (Number(a.score) - Number(b.score)) * (lower ? 1 : -1));
  const maximum = lower ? Math.max(...rows.map(({ score }) => Number(score))) || 100 : 100;
  const maxScore = lower ? rows[rows.length - 1]?.score ?? "100" : null;
  const quantSamples = precision === "quantized"
    ? suite.rows
      .filter((row) => row.quantized?.sample && row.quantized.values[index] != null)
      .map((row) => `${DETECTORS[row.detector].name} ${row.quantized!.format}: ${row.quantized!.sample}`)
    : [];

  return (
    <figure className="ranking">
      <figcaption
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") onHoverStart(chartKey);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") onHoverEnd(chartKey);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onClose();
        }}
      >
        <button
          type="button"
          className="rank-trigger"
          aria-expanded={open}
          aria-describedby={open ? tipId : undefined}
          onFocus={() => onHoverStart(chartKey)}
          onClick={() => onToggle(chartKey)}
        >
          <span>{label}</span>
        </button>
        {maxScore && <span className="rank-scale" aria-hidden="true">0-{maxScore}%</span>}
        <div
          id={tipId}
          role="tooltip"
          className="rank-tip"
          data-open={open || undefined}
          data-instant={instant || undefined}
          aria-hidden={!open}
        >
          <p>{suite.measures}</p>
          <div className="rank-tip-meta">
            <span>{quantSamples.length ? quantSamples.join(" · ") : suite.sample}</span>
            <a href={`#suite-${id}`} tabIndex={open ? 0 : -1} onClick={onClose}>Source table</a>
          </div>
        </div>
      </figcaption>
      <ol>
        {rows.map(({ row, score, format }, rowIdx) => {
          const slot = detectorSpriteSlots[row.detector];
          const baseName = row.detector === "vibeflow" ? "VibeFlow 4B" : fullName(row);
          const name = format ? `${baseName} ${format}` : baseName;
          const pct = Math.min(100, (100 * Number(score)) / maximum);
          return (
            <li key={row.detector} data-model={row.detector} style={{ "--row-i": rowIdx } as CSSProperties}>
              <span className="rank-name" title={name}>
                {slot === null ? <img src="/brand/app-mark.svg" width="16" height="16" alt="" /> :
                  <i aria-hidden="true" style={{ backgroundPositionX: -16 * slot }} />}
                <span>{name}</span>
              </span>
              <span className="rank-track" aria-hidden="true">
                {pct > 0 && (
                  <span className="rank-bar" style={{ width: `${pct}%` }}>
                    <span className="rank-fill" />
                  </span>
                )}
              </span>
              <span className="rank-score">{score}%</span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
});

export function Rankings() {
  const [focus, setFocus] = useState<"te4b" | "te9b" | null>(null);
  const [precision, setPrecision] = useState<Precision>("full");
  const [openTip, setOpenTip] = useState<string | null>(null);
  const [instantTip, setInstantTip] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openTimer = useRef(0);
  const closeTimer = useRef(0);
  const warmUntil = useRef(0);
  const openTipRef = useRef<string | null>(null);
  openTipRef.current = openTip;

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);

  const handleHoverStart = useCallback((key: string) => {
    clearTimers();
    const isWarm = openTipRef.current !== null || performance.now() < warmUntil.current;
    if (isWarm) {
      setInstantTip(true);
      setOpenTip(key);
      return;
    }
    setInstantTip(false);
    openTimer.current = window.setTimeout(() => setOpenTip(key), 120);
  }, [clearTimers]);

  const handleHoverEnd = useCallback((key: string) => {
    window.clearTimeout(openTimer.current);
    closeTimer.current = window.setTimeout(() => {
      if (openTipRef.current === key) {
        warmUntil.current = performance.now() + 350;
        setOpenTip(null);
      }
    }, 90);
  }, []);

  const handleToggle = useCallback((key: string) => {
    clearTimers();
    setInstantTip(false);
    setOpenTip((prev) => (prev === key ? null : key));
  }, [clearTimers]);

  const handleClose = useCallback(() => {
    clearTimers();
    if (openTipRef.current !== null) warmUntil.current = performance.now() + 350;
    setOpenTip(null);
  }, [clearTimers]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!openTipRef.current) return;
      const target = e.target as Element | null;
      if (!target?.closest(".ranking figcaption")) handleClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      clearTimers();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [clearTimers, handleClose]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("section"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.05 },
    );
    for (const sec of sections) io.observe(sec);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className="rankings"
      data-focus={focus}
      style={{
        "--bar-mask-dense": BAR_MASK_DENSE,
        "--bar-mask-sparse": BAR_MASK_SPARSE,
      } as CSSProperties}
    >
      <div className="rank-key">
        {(["te4b", "te9b"] as const).map((id) => (
          <button key={id} type="button" data-model={id} aria-pressed={focus === id}
            onClick={() => setFocus(focus === id ? null : id)}>
            <span className="rank-swatch" aria-hidden="true"><span className="rank-swatch-fill" /></span>
            <span>{precision === "quantized" ? `${DETECTORS[id].name} ${id === "te4b" ? "INT4" : "INT8"}` : DETECTORS[id].name}</span>
          </button>
        ))}
        <span className="rank-key-other">
          <span className="rank-swatch" aria-hidden="true"><span className="rank-swatch-fill" /></span>
          <span>Other detectors</span>
        </span>
        <div className="mode-toggle rank-precision" role="group" aria-label="Turing model precision">
          {(
            [
              { id: "full", label: "Full (BF16)" },
              { id: "quantized", label: "INT4 / INT8" },
            ] as const
          ).map((opt) => {
            const active = precision === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`mode-btn${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setPrecision(opt.id)}
              >
                {active && <SegmentIndicator />}
                <span className="seg-content">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      {rankings.map(({ title, hint, tests }) => (
        <section key={title}>
          <div className="rank-title"><h2>{title}</h2><span>{hint}</span></div>
          <div className="rank-grid">
            {tests.map(([id, index, label]) => {
              const chartKey = `${id}-${index}`;
              return (
                <Ranking
                  key={chartKey}
                  id={id}
                  index={index}
                  label={label}
                  precision={precision}
                  open={openTip === chartKey}
                  instant={instantTip}
                  onHoverStart={handleHoverStart}
                  onHoverEnd={handleHoverEnd}
                  onToggle={handleToggle}
                  onClose={handleClose}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- Missed AI text against false flags ----------

const EPOCH = suiteById("epoch");
const X_END = 18;
const Y_END = 4;

/** A square root spreads out the corner near zero, where most detectors sit, and still starts at a true zero. */
const root = (value: number, end: number) => Math.sqrt(value / end) * 100;

/** From the point to the near edge of its name, or to the far edge when the name ends there. */
type Offset = readonly [x: number, y: number, anchor?: "end"];
type Size = "wide" | "narrow";

const BESIDE: Record<Size, Offset> = { wide: [13, 0], narrow: [13, 0] };

/**
 * Where each name goes, in pixels from its point. Phones have a third of the width, so they get their own
 * places. Names are 24px tall targets, so names over one another are 24px apart. A name far from its point
 * gets a line to it.
 */
const LABELS: Partial<Record<DetectorId, Record<Size, Offset>>> = {
  te9b: { wide: [-14, -16, "end"], narrow: [10, -60] },
  te4b: { wide: [-20, 0, "end"], narrow: [20, 0] },
  ecoslop: { wide: [13, 0], narrow: [12, 0] },
  ecoslopPg41: { wide: [13, -4], narrow: [14, -60] },
  smaug35b: { wide: [16, -60], narrow: [70, -60] },
  smaugE4b: { wide: [16, -36], narrow: [55, -36] },
  pangram: { wide: [13, -12], narrow: [14, -12] },
  gptzero: { wide: [13, 0], narrow: [10, -10] },
  mesmer9b: { wide: [12, 13], narrow: [13, 8] },
  mesmer4b: { wide: [13, -6], narrow: [13, -6] },
  voi4b: { wide: [13, 0], narrow: [-12, -21] },
  meld: { wide: [-13, 0, "end"], narrow: [-12, 0, "end"] },
};

function Leader({ offset: [x, y, anchor], size }: { offset: Offset; size: Size }) {
  const reach = Math.hypot(x, y);
  if (reach <= 24) return null;
  return (
    <line
      className={`leader only-${size}`}
      x1={(x / reach) * 9}
      y1={(y / reach) * 9}
      x2={x + (anchor ? 4 : -4)}
      y2={y}
    />
  );
}

/** Left to right, then bottom to top, which is the order the arrow keys follow. */
const POINTS = EPOCH.rows
  .map((row) => {
    const [missed, flagged] = row.values.map(Number);
    return {
      row,
      id: row.detector,
      missed,
      flagged,
      left: root(missed, X_END),
      top: 100 - root(flagged, Y_END),
      labels: LABELS[row.detector] ?? BESIDE,
    };
  })
  .sort((a, b) => a.missed - b.missed || a.flagged - b.flagged);

type Point = (typeof POINTS)[number];

/** The size of the plot on a 320px phone, where two of its points stand 12px apart. */
const SMALLEST = { width: 240, height: 440 };

/** How wide the target on a point can be on that phone without reaching into its neighbor's. */
const dotTarget = (point: Point) =>
  Math.min(
    24,
    ...POINTS.filter((other) => other !== point).map((other) =>
      Math.hypot(
        ((other.left - point.left) / 100) * SMALLEST.width,
        ((other.top - point.top) / 100) * SMALLEST.height,
      ),
    ),
  );

/** `pull` moves a name back by its own width, so that it ends at its offset. */
const nameStyle = (size: Size, [x, y, anchor]: Offset) => ({
  [`--${size}-x`]: `${x}px`,
  [`--${size}-y`]: `${y}px`,
  [`--${size}-pull`]: anchor ? "-100%" : "0%",
});

/** A point's name and the dot it belongs to are one button, so a reader can tap either. */
const pointStyle = (point: Point) =>
  ({
    ...nameStyle("wide", point.labels.wide),
    ...nameStyle("narrow", point.labels.narrow),
    "--narrow-dot": `${dotTarget(point).toFixed(2)}px`,
    left: `${point.left}%`,
    top: `${point.top}%`,
  }) as CSSProperties;

const pointButtons = POINTS.map((point) => ({ ...point, style: pointStyle(point) }));

export function FrontierPlot() {
  const [selected, setSelected] = useState<DetectorId>("te4b");
  /** Only what the pointer is over. The arrow keys never start from it. */
  const [hovered, setHovered] = useState<DetectorId | null>(null);
  const shown = hovered ?? selected;
  const { row } = POINTS.find(({ id }) => id === shown)!;

  /** The newest choice wins, so a key press shows its detector even while a still pointer is over another. */
  const select = (id: DetectorId) => {
    setSelected(id);
    setHovered(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const focused = buttons.indexOf(event.target as HTMLButtonElement);
    const next = {
      ArrowRight: (focused + 1) % buttons.length,
      ArrowLeft: (focused + buttons.length - 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next].focus();
  };

  return (
    <figure className="frontier" aria-label="AI passages missed against human texts flagged">
      <div className="frontier-frame">
        <span className="frontier-y">Human texts flagged</span>
        <div className="frontier-plot">
          <svg width="100%" height="100%" overflow="visible" aria-hidden="true">
            {[0.5, 1, 2, 5, 10, 15].map((tick) => (
              <g key={tick} className={tick === 0.5 || tick === 15 ? "only-wide" : undefined}>
                <line className="grid" x1={`${root(tick, X_END)}%`} x2={`${root(tick, X_END)}%`} y1="0" y2="100%" />
                <text className="tick" x={`${root(tick, X_END)}%`} y="100%" dy="22" textAnchor="middle">{tick}%</text>
              </g>
            ))}
            {[0.25, 0.5, 1, 2, 4].map((tick) => (
              <g key={tick}>
                <line className="grid" x2="100%" y1={`${100 - root(tick, Y_END)}%`} y2={`${100 - root(tick, Y_END)}%`} />
                <text className="tick" x="-10" y={`${100 - root(tick, Y_END)}%`} dy="4" textAnchor="end">{tick}%</text>
              </g>
            ))}
            <text className="tick" y="100%" dy="22" textAnchor="middle">0%</text>
            <line className="axis" y2="100%" />
            <line className="axis" x2="100%" y1="100%" y2="100%" />

            {/* Zero missed and zero flagged. */}
            <svg y="100%" overflow="visible">
              <path className="ideal" d="M0 -40A40 40 0 0 1 40 0" />
              <text className="ideal-label only-wide" x="12" y="-46">Ideal corner</text>
              <text className="ideal-label only-narrow" x="8" y="-46">Ideal</text>
            </svg>

            {POINTS.map(({ id, left, top, labels }) => (
              <svg key={id} x={`${left}%`} y={`${top}%`} overflow="visible">
                <g className={`point${isOurs(id) ? " is-ours" : ""}`} data-shown={id === shown || undefined}>
                  <g className="mark-in">
                    <circle className="point-focus" r="15" />
                    <circle className="mark-dot" r={isOurs(id) ? 5.5 : 5} />
                    <Leader offset={labels.wide} size="wide" />
                    <Leader offset={labels.narrow} size="narrow" />
                  </g>
                </g>
              </svg>
            ))}
          </svg>

          <div className="point-names" role="toolbar" aria-label="Detectors on the plot" onKeyDown={onKeyDown}>
            {pointButtons.map((point) => {
              const { row: { values }, id } = point;
              const name = fullName(point.row);
              return (
                <button
                  key={id}
                  type="button"
                  className={`point-hit${isOurs(id) ? " is-ours" : ""}`}
                  style={point.style}
                  data-shown={id === shown || undefined}
                  tabIndex={id === selected ? 0 : -1}
                  aria-label={`${name}: ${values[0]}% of AI passages missed, ${values[1]}% of human texts flagged`}
                  onPointerEnter={() => setHovered(id)}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={() => select(id)}
                  onClick={() => select(id)} // Safari does not focus a button that is clicked or tapped.
                >
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        </div>
        <span className="frontier-x">AI passages missed</span>
      </div>

      {/* Fixed cells, so moving across the plot changes the words and nothing else. */}
      <dl className="readout">
        <div>
          <dt>{fullName(row)}</dt>
          <dd>{DETECTORS[shown].detail}</dd>
        </div>
        <div>
          <dt>AI passages missed</dt>
          <dd className="readout-value">{row.values[0]}%</dd>
        </div>
        <div>
          <dt>Human texts flagged</dt>
          <dd className="readout-value">{row.values[1]}%</dd>
        </div>
        <div>
          <dt>{row.quantized ? `${row.quantized.format} build` : "Source"}</dt>
          <dd>
            {row.quantized ? (
              <>
                <span className="data">{row.quantized.values[0]}%</span> missed,{" "}
                <span className="data">{row.quantized.values[1]}%</span> flagged
              </>
            ) : (
              row.source && <a href={row.source.url}>{row.source.label}</a>
            )}
          </dd>
        </div>
      </dl>
    </figure>
  );
}

// ---------- Full precision against the compressed builds ----------

/** Tests that share a scale. The full table under this chart has every other one. */
const PARITY: { title: string; detail: string; axis: readonly [number, number]; tests: [suite: string, metric: number][] }[] = [
  {
    title: "Mistakes",
    detail: "Lower is better. The scale runs from 0% to 1%.",
    axis: [0, 1],
    tests: [["epoch", 0], ["epoch", 1], ["fineweb", 0], ["ellipse", 0], ["anagram", 1]],
  },
  {
    title: "Detection",
    detail: "Higher is better. The scale runs from 80% to 100%.",
    axis: [80, 100],
    tests: [["uchicago-stealthgpt", 1], ["uchicago-stealthgpt", 0], ["anagram", 0], ["otd-fable", 0]],
  },
];

export function ParityChart() {
  return (
    <div className="chart-grid">
      {PARITY.map(({ title, detail, axis, tests }) => (
        <figure key={title} className="chart parity">
          <figcaption>
            <strong>{title}</strong>
            <span>{detail}</span>
          </figcaption>
          <p className="parity-head" aria-hidden="true">
            <span>BF16</span>
            <span>INT4 or INT8</span>
          </p>
          <ol>
            {tests.map(([id, metric]) => {
              const suite = suiteById(id);
              return (
                <li key={id + metric}>
                  <p className="parity-test">
                    <strong>{suite.name}</strong> {suite.metrics[metric].label}
                  </p>
                  <ol className="chart-rows">
                    {(["te4b", "te9b"] as const).map((model) => {
                      const { values, quantized } = findRow(id, model)!;
                      const { format, sample, values: compressedValues } = quantized!;
                      const full = values[metric]!;
                      const compressed = compressedValues[metric]!;
                      const [x1, x2] = [along(full, axis), along(compressed, axis)];
                      return (
                        <li key={model} className="is-ours">
                          <span className="chart-name">
                            {DETECTORS[model].name}
                            {sample && (
                              <small>
                                {format} on {sample}
                              </small>
                            )}
                          </span>
                          <svg className="chart-track" width="100%" height="24" aria-hidden="true">
                            <line className="chart-rail" x2="100%" y1="12" y2="12" />
                            {/* Dashes mean the two builds ran on different samples, so the gap is not only compression. */}
                            <line
                              className={`dumbbell${sample ? " is-mixed" : ""}${x2 < x1 ? " is-drop" : ""}`}
                              x1={`${Math.min(x1, x2)}%`}
                              x2={`${Math.max(x1, x2)}%`}
                              y1="12"
                              y2="12"
                            />
                            <circle className="mark-ring" cx={`${x2}%`} cy="12" r="7.5" />
                            <circle className="mark-dot" cx={`${x1}%`} cy="12" r="4" />
                          </svg>
                          <span className="chart-value">
                            <span className="data">{full}%</span>
                          </span>
                          <span className="chart-value">
                            <small>{format}</small> <span className="data">{compressed}%</span>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              );
            })}
          </ol>
          <p className="chart-axis">
            <span className="data">{axis[0]}%</span>
            <span className="data">{axis[1]}%</span>
          </p>
        </figure>
      ))}
    </div>
  );
}
