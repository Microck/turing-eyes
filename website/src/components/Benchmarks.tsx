import { useRef, useState, type KeyboardEvent } from "react";
import { BayerDivider, bayerThreshold } from "./BayerPageGraphics";
import { ExternalArrowIcon } from "./Icons";
import {
  CATEGORIES,
  DETECTORS,
  HIGHLIGHTS,
  LEGACY_WEIGHTS_NOTE,
  MODEL_REPOS,
  QUANTIZATION,
  ROADMAP_URL,
  SUITES,
  findRow,
  type Detector,
  type DetectorId,
  type Percent,
  type Row,
  type Suite,
} from "../data/benchmarks";
import "../styles/benchmarks.css";

// Match the extension's 58% Bayer fill. Clip the bar without stretching its cells.
const dots = Array.from({ length: 16 }, (_, index) => {
  const x = index % 4;
  const y = Math.floor(index / 4);
  return bayerThreshold(x, y) < 0.58 ? `M${2 * x} ${2 * y}h2v2h-2z` : "";
}).join("");
const tile = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path d="${dots}"/></svg>`)}")`;

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}<ExternalArrowIcon size={10} />
    </a>
  );
}

function Value({ value }: { value: Percent | null | undefined }) {
  return value == null ? <span className="bench-missing">not reported</span> : <>{value}%</>;
}

/** One measured value, with an optional bar and the compressed build's value below it. */
function Reading({ row, metric, barMax }: { row: Row | undefined; metric: number; barMax?: number }) {
  const value = row?.values[metric];
  const compressed = row?.quantized?.values[metric];
  return (
    <>
      <div className="bench-reading">
        {barMax && value != null && (
          <span className="bench-track" aria-hidden="true">
            <i style={{ clipPath: `inset(0 ${Math.max(0, 100 - (Number(value) / barMax) * 100)}% 0 0)`, maskImage: tile }} />
          </span>
        )}
        <span className="bench-value"><Value value={value} /></span>
      </div>
      {compressed != null && <small>{row?.quantized?.format} {compressed}%</small>}
    </>
  );
}

function SuiteTable({ suite }: { suite: Suite }) {
  const barred = suite.metrics.find((metric) => metric.barMax);
  return (
    <table>
      <caption>
        {suite.sample}
        {barred && `. Bars run from 0% to ${barred.barMax}%.`}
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
  );
}

function SuiteSection({ suite }: { suite: Suite }) {
  return (
    <section className="bench-suite" aria-labelledby={`suite-${suite.id}`}>
      <div>
        <h3 id={`suite-${suite.id}`}>{suite.name}</h3>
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
  const te4b = (suite: Suite) => findRow(suite.id, "te4b");
  const te9b = (suite: Suite) => findRow(suite.id, "te9b");
  return (
    <div className="bench-scroll" role="region" aria-label="Quantization results" tabIndex={0}>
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
          {SUITES.filter((suite) => te4b(suite)?.quantized).flatMap((suite) =>
            suite.metrics.map((metric, index) => {
              const rows = [te4b(suite), te9b(suite)];
              if (rows.every((row) => row?.quantized?.values[index] == null)) return null;
              const compressedSample = rows[0]?.quantized?.sample;
              return (
                <tr key={suite.id + metric.label}>
                  <th scope="row">
                    {suite.name}
                    <small>{metric.label}</small>
                    {compressedSample && <small>Compressed builds on {compressedSample}</small>}
                  </th>
                  {rows.flatMap((row, model) => [
                    <td key={`${model}-full`}><Value value={row?.values[index]} /></td>,
                    <td key={`${model}-compressed`}><Value value={row?.quantized?.values[index]} /></td>,
                  ])}
                </tr>
              );
            }),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** A few headline results with one column per detector. */
export function HighlightsTable({ detectors }: { detectors: DetectorId[] }) {
  return (
    <table className="bench-highlights">
      <thead>
        <tr>
          <th scope="col">Test</th>
          {detectors.map((id) => <th scope="col" key={id}>{DETECTORS[id].name}</th>)}
        </tr>
      </thead>
      <tbody>
        {HIGHLIGHTS.map(({ label, detail, suite, metric }) => (
          <tr key={label}>
            <th scope="row">{label}<small>{detail}</small></th>
            {detectors.map((id) => (
              <td key={id} className={id === "te4b" || id === "te9b" ? "is-ours" : undefined}>
                <Reading row={findRow(suite, id)} metric={metric} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const TABS = [...CATEGORIES, QUANTIZATION];

function BenchmarkTabs() {
  // The page renders with createRoot, so reading the hash here cannot cause a hydration mismatch.
  const [active, setActive] = useState<string>(() => {
    const hash = typeof location === "undefined" ? "" : location.hash.slice(1);
    return TABS.some((tab) => tab.id === hash) ? hash : TABS[0].id;
  });
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (id: string) => {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(TABS[next].id);
    buttons.current[next]?.focus();
  };

  // Every panel stays in the document so that search engines can read the prerendered page.
  const panel = (id: string) => ({
    role: "tabpanel",
    id: `${id}-panel`,
    "aria-labelledby": id,
    hidden: id !== active,
    className: "bench-panel",
  });

  return (
    <>
      <div className="bench-filters" role="tablist" aria-label="Benchmark categories">
        {TABS.map(({ id, tab }, index) => (
          <button
            key={id}
            id={id}
            ref={(node) => { buttons.current[index] = node; }}
            type="button"
            role="tab"
            aria-selected={id === active}
            aria-controls={`${id}-panel`}
            tabIndex={id === active ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {tab}
          </button>
        ))}
      </div>

      {CATEGORIES.map((category) => (
        <div key={category.id} {...panel(category.id)}>
          <h2>{category.title}</h2>
          <p>
            {category.finding}
            {category.id === "humanizers" && (
              <> Closing this gap is on the <a href={ROADMAP_URL}>Turing Eyes roadmap</a>.</>
            )}
          </p>
          {category.suites.map((suite) => <SuiteSection key={suite.id} suite={suite} />)}
        </div>
      ))}

      <div {...panel(QUANTIZATION.id)}>
        <h2>{QUANTIZATION.title}</h2>
        <p>{QUANTIZATION.finding}</p>
        <QuantizationTable />
        {QUANTIZATION.notes.map((note) => <p className="bench-note" key={note}>{note}</p>)}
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

export function Benchmarks({ detailed = false }: { detailed?: boolean }) {
  if (!detailed) {
    return (
      <section className="bench container" aria-labelledby="bench-title">
        <div className="bench-head">
          <h2 id="bench-title" className="section-title">Benchmarks</h2>
          <a href="/benchmarks/">View all benchmarks</a>
        </div>
        <p>
          Turing 4B (browser) and Turing 9B (server) rarely flag human writing, and they miss
          fewer style imitations than Pangram. Pangram still catches more text that has been
          through a paid humanizer.
        </p>
        <HighlightsTable detectors={["te4b", "te9b", "pangram"]} />
        <p className="bench-note">
          Large figures for Turing are at full precision, with the compressed build below.
          Pangram&apos;s figures are published results; Epoch AI and the 7,635-text UChicago
          StealthGPT suite match directly, while Pangram&apos;s web page score uses its private
          781,981-page sample. {LEGACY_WEIGHTS_NOTE}{" "}
          <a href="/vs/pangram/" className="inline-doc-link">
            Compare Turing Eyes with Pangram and GPTZero
          </a>
          .
        </p>
      </section>
    );
  }

  return (
    <section className="bench container" aria-labelledby="bench-title">
      <h1 id="bench-title" className="section-title">AI detector benchmarks</h1>
      <p className="bench-lead">
        Turing Eyes ships two clean-room open-weight detectors: Turing 4B runs free inside your
        browser, and Turing 9B runs on the server for Heimdall Eyes. Both rarely flag human
        writing and lead on style imitation and spoken transcripts, while commercial detectors and
        Pangram-distilled EcoSlop-9B still catch more text rewritten by paid humanizers.
      </p>
      <ModelComparison />
      <p className="bench-note">These results are for Turing 4B and Turing 9B. {LEGACY_WEIGHTS_NOTE}</p>

      <BenchmarkTabs />

      <BayerDivider />
      <div className="bench-method">
        <section>
          <h2>Who measured what</h2>
          <p>
            Turing 4B and Turing 9B were evaluated at full parity across 132,617 pre-2022 FineWeb
            pages, all 7,635 UChicago StealthGPT texts (50+ words), all 7,308 UChicago frontier AI
            texts, all 6,482 ELLIPSE essays, and all 1,089 Epoch AI passages (including the 297
            imitation-only split). EcoSlop-9B, Voi-Slop-4B, and MELD 1B were measured on the exact
            same 13,090 matched documents (4,000 locked eval docs and 9,090 real-world docs). Every
            other row links to the place where its number was published. If a row used different
            texts, it says so under the name.
          </p>
        </section>
        <section>
          <h2>What the scores mean</h2>
          <p>
            AUROC is the chance that an AI text scores higher than a human one. &ldquo;Caught at 1% false flags&rdquo;
            is the share of AI text found when the cutoff lets 1% of human text be flagged by mistake.
          </p>
        </section>
        <section>
          <h2>Limits</h2>
          <p>
            Testing focused on English, and short or edited posts are harder to classify. A score
            alone cannot prove who wrote a text. The 98.16% DetectRL score that this page used to
            show belongs to the older model and pooled 16 test files, so it cannot be compared with
            the averages above.
          </p>
        </section>
      </div>
    </section>
  );
}
