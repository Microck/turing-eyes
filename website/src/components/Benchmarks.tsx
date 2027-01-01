import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BAR_MASK, BAR_MASK_DENSE, BAR_MASK_SPARSE, BayerPlate } from "./BayerPageGraphics";
import { FrontierPlot, Rankings, ParityChart, isOurs } from "./Charts";
import { DetectorLogo } from "./Icons";
import { Dossier, DossierEntry, ExternalLink, PageHero, SiteLayout, SpecRows } from "./SiteLayout";
import { BREAKDOWN_WARNING } from "../data/content";
import {
  BROWSER_RESULTS,
  CATEGORIES,
  DETECTORS,
  HIGHLIGHTS,
  LEGACY_WEIGHTS_NOTE,
  MODEL_REPOS,
  QUANTIZATION,
  SUITES,
  findRow,
  type Detector,
  type DetectorId,
  type Percent,
  type Row,
  type Suite,
} from "../data/benchmarks";
import "../styles/benchmarks.css";

/**
 * A table that scrolls sideways when its columns do not fit. It is a named, focusable region only while it
 * scrolls, because a table that fits needs no extra Tab stop.
 */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const node = frame.current!;
    const size = new ResizeObserver(() => setScrolls(node.scrollWidth > node.clientWidth));
    size.observe(node);
    return () => size.disconnect();
  }, []);

  return (
    <div ref={frame} className="table-scroll" {...(scrolls && { role: "region", "aria-label": label, tabIndex: 0 })}>
      {children}
    </div>
  );
}

function Value({ value }: { value: Percent | null | undefined }) {
  return value == null ? <span className="bench-missing">not reported</span> : <>{value}%</>;
}

/**
 * One measured value, with an optional bar and the compressed build's value below it. `samples` adds the
 * texts behind a value that did not use the whole suite, for tables whose rows do not say so.
 */
function Reading({
  row,
  metric,
  barMax,
  samples = false,
}: {
  row: Row | undefined;
  metric: number;
  barMax?: number;
  samples?: boolean;
}) {
  const value = row?.values[metric];
  const compressed = row?.quantized?.values[metric];
  const share = barMax && value != null ? (Number(value) / barMax) * 100 : undefined;
  const ours = row ? isOurs(row.detector) : false;
  return (
    <>
      <div className="bench-reading">
        {share !== undefined && (
          <span className={`bench-track${share > 100 ? " is-past" : ""}`} aria-hidden="true">
            <span className="bench-bar" style={{ width: `${Math.min(100, share)}%` }}>
              <span className="bench-fill" style={{ maskImage: ours ? BAR_MASK : BAR_MASK_SPARSE }} />
            </span>
            {share > 100 && (
              <svg className="mark-past" width="8" height="12" viewBox="-6 -6 8 12">
                <path d="M-5 -5L1 0L-5 5" />
              </svg>
            )}
          </span>
        )}
        <span className="bench-value"><Value value={value} /></span>
      </div>
      {compressed != null && (
        <small>
          {row?.quantized?.format} <span className="data">{compressed}%</span>
          {samples && row?.quantized?.sample && ` on ${row.quantized.sample}`}
        </small>
      )}
      {samples && row?.sample && <small>{row.sample}</small>}
    </>
  );
}

function SuiteTable({ suite }: { suite: Suite }) {
  const barred = suite.metrics.findIndex((metric) => metric.barMax);
  const barMax = suite.metrics[barred]?.barMax;
  const past = barMax && suite.rows.some(({ values }) => Number(values[barred]) > barMax);
  return (
    <TableScroll label={`${suite.name} results`}>
      <table className="bench-suite-table" style={{ "--metrics": suite.metrics.length } as CSSProperties}>
        <caption>
          {suite.sample}
          {barMax && `. Bars run from 0% to ${barMax}%.`}
          {past && ` Arrows mark values past ${barMax}%.`}
        </caption>
        <thead>
          <tr>
            <th scope="col">Detector</th>
            {suite.metrics.map((metric) => <th scope="col" key={metric.label}>{metric.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {suite.rows.map((row) => {
            const { name, detail, repo }: Detector = DETECTORS[row.detector];
            const compressedSample = row.quantized?.sample;
            return (
              <tr key={row.detector} className={repo ? "is-ours" : undefined}>
                <th scope="row">
                  {repo ? <ExternalLink href={repo}>{name}</ExternalLink> : `${name} ${row.version ?? ""}`}
                  <small>{detail}</small>
                  {row.source && (
                    <small>
                      <ExternalLink href={row.source.url}>{row.source.label}</ExternalLink>
                    </small>
                  )}
                  {row.sample && <small>{row.sample}</small>}
                  {compressedSample && <small>{row.quantized?.format} on {compressedSample}</small>}
                </th>
                {suite.metrics.map((metric, index) => (
                  <td key={metric.label}><Reading row={row} metric={index} barMax={metric.barMax} /></td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}

function SuiteSection({ suite }: { suite: Suite }) {
  return (
    <section className="bench-suite" aria-labelledby={`suite-${suite.id}`}>
      <div>
        <h3 id={`suite-${suite.id}`} className="title">{suite.name}</h3>
        <p>{suite.measures}</p>
      </div>
      <div>
        <SuiteTable suite={suite} />
        {suite.notes?.map(({ text, source }) => (
          <p className="bench-note" key={text}>
            {text}
            {source && <> <ExternalLink href={source.url}>{source.label}</ExternalLink></>}
          </p>
        ))}
      </div>
    </section>
  );
}

/** Derived from the suites, so a corrected number changes here as well. */
function QuantizationTable() {
  return (
    <TableScroll label="Quantization results">
      <table className="bench-parity">
        <thead>
          <tr>
            <th scope="col">Test</th>
            <th scope="col">4B BF16</th>
            <th scope="col">4B INT4</th>
            <th scope="col">9B BF16</th>
            <th scope="col">9B INT8</th>
          </tr>
        </thead>
        <tbody>
          {SUITES.flatMap((suite) => {
            const te4b = suite.rows.find((row) => row.detector === "te4b");
            if (!te4b?.quantized) return [];
            const rows = [te4b, suite.rows.find((row) => row.detector === "te9b")];
            return suite.metrics.map((metric, index) => {
              if (rows.every((row) => row?.quantized?.values[index] == null)) return null;
              // Either model's compressed build may have run on fewer texts. When one did, every cell names its own.
              const mixed = rows.some((row) => row?.quantized?.sample);
              const cell = (value: Percent | null | undefined, sample: string) => (
                <>
                  <span className="bench-value"><Value value={value} /></span>
                  {mixed && value != null && <small>{sample}</small>}
                </>
              );
              return (
                <tr key={suite.id + metric.label}>
                  <th scope="row">
                    {suite.name}
                    <small>{metric.label}</small>
                  </th>
                  {rows.flatMap((row, model) => [
                    <td key={`${model}-full`}>{cell(row?.values[index], suite.sample)}</td>,
                    <td key={`${model}-compressed`}>
                      {cell(row?.quantized?.values[index], row?.quantized?.sample ?? suite.sample)}
                    </td>,
                  ])}
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}

/**
 * A few headline results with one column per detector. Bars share the scale named in their row.
 * The roles repeat what the tags say, because the phone layout changes `display` and browsers then
 * stop treating the tags as a table.
 */
export function HighlightsTable({ detectors }: { detectors: DetectorId[] }) {
  return (
    <TableScroll label="Headline benchmark results">
      <table
        role="table"
        className="bench-highlights"
        aria-label="Headline benchmark results"
        style={{ "--detectors": detectors.length } as CSSProperties}
      >
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Test</th>
            {detectors.map((id) => (
              <th role="columnheader" scope="col" key={id}>
                <span className="product-label">
                  {(id === "te4b" || id === "te9b" || id === "pangram" || id === "gptzero") && (
                    <DetectorLogo id={id === "te4b" || id === "te9b" ? "turing" : id} size={18} />
                  )}
                  <span>{DETECTORS[id].name}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {HIGHLIGHTS.map(({ label, detail, suite, metric }) => {
            const barMax = SUITES.find(({ id }) => id === suite)?.metrics[metric].barMax;
            return (
              <tr role="row" key={label}>
                <th role="rowheader" scope="row">
                  {label}
                  <small>{detail}</small>
                  <small>Bars end at {barMax}%</small>
                </th>
                {detectors.map((id) => (
                  <td role="cell" key={id} className={isOurs(id) ? "is-ours" : undefined}>
                    <Reading row={findRow(suite, id)} metric={metric} barMax={barMax} samples />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}

function SourceTables() {
  return (
    <>
      {CATEGORIES.map((category) => (
        <div key={category.id} id={category.id} className="source-category">
          <h3 className="source-category-title">{category.title}</h3>
          {category.suites.map((suite) => <SuiteSection key={suite.id} suite={suite} />)}
          <SpecRows rows={category.points} />
        </div>
      ))}
      <div className="frontier-block">
        <h3 className="source-category-title">Epoch AI: missed AI text vs human false flags</h3>
        <p className="lead">Bottom left is fewer mistakes on Epoch AI (594 AI, 495 human). Both axes use square-root scales.</p>
        <FrontierPlot />
      </div>
    </>
  );
}

const MODEL_FACTS = [
  ["Runs on", "Your own GPU, through WebGPU", "A server with an NVIDIA L4 GPU"],
  ["Made for", "The free browser extension", "Heimdall Eyes, the paid video plan that is launching soon"],
  ["Format", "INT4", "INT8"],
  ["Size", "2.90 GB download", "9.01 GB of GPU memory"],
  ["Base model", "Qwen3.5-4B-Base", "Qwen3.5-9B-Base"],
  ["License", "CC BY-NC-SA 4.0", "CC BY-NC-SA 4.0"],
] as const;

function ModelComparison() {
  return (
    <table className="bench-models">
      <thead>
        <tr><th scope="col">Model</th><th scope="col">Turing 4B (Browser)</th><th scope="col">Turing 9B (Server)</th></tr>
      </thead>
      <tbody>
        {MODEL_FACTS.map(([label, browser, server]) => (
          <tr key={label}><th scope="row">{label}</th><td>{browser}</td><td>{server}</td></tr>
        ))}
        <tr>
          <th scope="row">Weights</th>
          <td>
            <ExternalLink href={MODEL_REPOS.te4bInt4}>INT4</ExternalLink> ·{" "}
            <ExternalLink href={MODEL_REPOS.te4b}>BF16</ExternalLink>
          </td>
          <td><ExternalLink href={MODEL_REPOS.te9b}>Hugging Face</ExternalLink></td>
        </tr>
      </tbody>
    </table>
  );
}

export function BenchmarksSummary() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.classList.add("is-revealed");
        io.disconnect();
      },
      { threshold: 0.2 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="container bench epoch-summary">
      <div>
        <h2 className="heading">How the extension performed on Epoch AI</h2>
        <a className="quiet-link" href="/benchmarks/">Explore all benchmarks</a>
      </div>
      <dl className="browser-results">
        {BROWSER_RESULTS.map(({ title, total, count }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>
              <strong>{count}</strong> of {total}
              <span className="result-bar" aria-hidden="true">
                <span className="result-bar-wrap" style={{ width: `${(100 * count) / total}%` }}>
                  <span className="result-bar-fill" style={{ maskImage: BAR_MASK_DENSE }} />
                </span>
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function BenchmarksPage() {
  useEffect(() => {
    const openById = (rawId: string) => {
      if (!rawId) return;
      const target = document.getElementById(decodeURIComponent(rawId));
      const drawer = target?.closest("details");
      if (drawer && !drawer.open) {
        drawer.open = true;
        requestAnimationFrame(() => target?.scrollIntoView({ behavior: "auto", block: "start" }));
      }
    };
    const onHash = () => openById(location.hash.slice(1));
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) openById(link.getAttribute("href")!.slice(1));
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <SiteLayout route="benchmarks">
      <PageHero title="AI detector benchmarks" plate={<BayerPlate plate="wheel" />}>
        <p className="lead">Turing 4B and Turing 9B are tuned for high detection while keeping false positives on human writing near zero.</p>
      </PageHero>
      <Rankings />
      <section className="container band bench source-tables">
        <details className="results-details">
          <summary>Full benchmark tables and sources</summary>
          <p className="bench-note">
            Samples vary by detector. UChicago detection rates allow 1% false flags, except VibeFlow, which uses its own cutoff.
          </p>
          <SourceTables />
        </details>

        <details className="results-details">
          <summary>Models, quantization and methodology</summary>
          <div id={QUANTIZATION.id}>
            <p className="lead">{QUANTIZATION.finding}</p>
            <ParityChart />
            <QuantizationTable />
            <SpecRows rows={QUANTIZATION.points} />
          </div>
          <Dossier>
            <DossierEntry title="Model comparison" wide>
              <ModelComparison />
              <p>These results are for Turing 4B and Turing 9B. {LEGACY_WEIGHTS_NOTE}</p>
            </DossierEntry>
            <DossierEntry title="Who measured what">
              <p>
                Turing Eyes measured its own models and three matched rivals. Every other row links to the place where
                its number was published.
              </p>
              <SpecRows
                rows={[
                  [
                    "FineWeb",
                    "132,617 pages from before 2022, across 14 crawls. Turing 9B INT8 ran on a 16,578-page slice of them.",
                  ],
                  ["UChicago", "All 7,635 StealthGPT texts and all 7,308 frontier AI texts of 50+ words."],
                  ["ELLIPSE", "All 6,482 essays."],
                  ["Epoch AI", "All 1,089 passages, including the 297-passage imitation-only split."],
                  ["AnagramBench", "33,361 texts at full precision, and 1,500 for the compressed builds."],
                  [
                    "Matched rivals",
                    "EcoSlop-9B, Voi-Slop-4B, and MELD 1B were measured on the exact same 13,090 documents, 4,000 from the locked eval and 9,090 from the real world.",
                  ],
                  ["Different texts", "If a row used different texts, it says so under the name."],
                ]}
              />
            </DossierEntry>
            <DossierEntry title="What the scores mean">
              <SpecRows
                rows={[
                  ["AUROC", "The chance that an AI text scores higher than a human one."],
                  [
                    "Caught at 1% false flags",
                    "The share of AI text found when the cutoff lets 1% of human text be flagged by mistake.",
                  ],
                ]}
              />
            </DossierEntry>
            <DossierEntry title="Limits">
              <SpecRows
                rows={[
                  ["Not proof", BREAKDOWN_WARNING],
                  ["Language and length", "Testing focused on English, and short or edited posts are harder to classify."],
                  [
                    "Older DetectRL score",
                    "The 98.16% that this page used to show belongs to the older model and pooled 16 test files, so it cannot be compared with the averages above.",
                  ],
                ]}
              />
            </DossierEntry>
          </Dossier>
        </details>
      </section>
    </SiteLayout>
  );
}
