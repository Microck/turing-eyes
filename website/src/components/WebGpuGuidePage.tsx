import type { ReactNode } from "react";
import { MODEL_REPOS } from "../data/benchmarks";
import { SITE_LINKS } from "../data/content";
import { BAR_MASK_DENSE, BayerPlate } from "./BayerPageGraphics";
import { FlowArrow, gridPath } from "./Icons";
import { Dossier, DossierEntry, ExternalLink, FactStrip, PageHero, SiteLayout } from "./SiteLayout";

const FACTS = [
  ["4B INT4", "Clean-room Qwen3.5-4B-Base backbone"],
  ["2.90 GB", "Downloaded once from Hugging Face"],
  ["358 ms", "Median warm scan for 50 to 70 word posts on a GTX 1660 SUPER"],
  ["0 bytes", "Post text or scan results sent automatically"],
] as const;

/** 61 embedding shards make a hexagon with five to a side. */
const SHARDS = [5, 6, 7, 8, 9, 8, 7, 6, 5].flatMap((width, row) =>
  Array.from({ length: width }, (_, i) => [(9 - width) * 5 + i * 10, row * 10]),
);

const STEPS: { name: string; detail: string; art: ReactNode }[] = [
  {
    name: "Post",
    detail: "At least 50 words",
    art: <path className="art-line" d="M0 10H92M0 28H92M0 46H92M0 64H92M0 82H54" />,
  },
  {
    name: "Local tokenizer",
    detail: "Up to 1,023 tokens, 512 sentences",
    art: <path className="art-line" d="M0 10H30M36 10H56M62 10H92M0 28H14M20 28H60M66 28H92M0 46H38M44 46H72M78 46H92M0 64H22M28 64H46M52 64H92M0 82H30M36 82H54" />,
  },
  {
    name: "Embeddings",
    detail: "61 INT8 shards",
    art: <path className="art-fill" d={SHARDS.map(([x, y]) => `M${x + 2} ${y + 2}h7v7h-7z`).join("")} />,
  },
  {
    name: "WGSL shaders",
    detail: "INT4, in groups of 32",
    // One group: 32 weights that share a scale.
    art: (
      <>
        <rect className="art-core" y="-14" width="120" height="120" />
        <path className="art-on-core" transform="translate(14 23)" d={gridPath(0, 32, 8, 8)} />
      </>
    ),
  },
  {
    name: "Classifier head",
    detail: "FP32, at 61 KB",
    art: <path className="art-line" d="M0 10L40 46M0 28L40 46M0 46H40M0 64L40 46M0 82L40 46M52 46L92 22M52 46H92M52 46L92 70M40 40H52V52H40Z" />,
  },
  {
    name: "Three scores",
    detail: "Human, Assisted, AI",
    art: (
      <>
        <path className="art-human" d="M0 14H30" />
        <path className="art-assisted" d="M0 46H18" />
        <path className="art-ai" d="M0 78H78" />
      </>
    ),
  },
];

function Pipeline() {
  return (
    <figure className="pipeline" aria-label="How one post is scored on your device">
      <ol>
        {STEPS.map(({ name, detail, art }, i) => (
          <li key={name} className="step">
            {i > 0 && <FlowArrow />}
            <svg className="step-art" viewBox="0 -14 120 120" aria-hidden="true">
              {art}
            </svg>
            <strong>{name}</strong>
            <span>{detail}</span>
          </li>
        ))}
      </ol>
      <figcaption>
        <strong>Your device</strong>
        <span>Every step runs locally in the browser.</span>
      </figcaption>
    </figure>
  );
}

const TIMES = [
  { name: "Warm scan, short post", detail: "50 to 70 words (median)", label: "358 ms", seconds: 0.358 },
  { name: "Warm scan, long post", detail: "205 words", label: "1.02 s", seconds: 1.02 },
  {
    name: "First scan",
    detail: "Loads weights and compiles shaders, excluding download",
    label: "7.5 s",
    seconds: 7.5,
  },
];

function Latency() {
  return (
    <figure className="latency">
      <ol>
        {TIMES.map(({ name, detail, label, seconds }) => (
          <li key={name}>
            <span className="latency-name">
              {name}
              <small>{detail}</small>
            </span>
            <span className="latency-track" aria-hidden="true">
              <span className="latency-bar" style={{ width: `${(seconds / 7.5) * 100}%` }}>
                <span className="latency-fill" style={{ maskImage: BAR_MASK_DENSE }} />
              </span>
            </span>
            <span className="data">{label}</span>
          </li>
        ))}
      </ol>
      <figcaption>
        Measured in Chromium on a GTX 1660 SUPER. Timing varies by GPU and driver.
      </figcaption>
    </figure>
  );
}

/** Counts files, because a bar of bytes would need sizes per part that are not published. */
function CacheMap() {
  return (
    <figure className="cache-map">
      <svg viewBox="0 0 588 24" shapeRendering="crispEdges" aria-hidden="true">
        <path className="cache-shards" d={gridPath(0, 61, 49, 10)} />
        <path className="cache-rest" d={gridPath(61, 98, 49, 9)} transform="translate(0.5 0.5)" />
      </svg>
      <dl>
        <div>
          <dt>61 shards</dt>
          <dd>INT8 embeddings, one file each</dd>
        </div>
        <div className="is-rest">
          <dt>37 files</dt>
          <dd>Everything else, with the INT4 projections and FP32 layer norms</dd>
        </div>
        <div className="is-rest">
          <dt>61 KB</dt>
          <dd>FP32 classifier head, about 0.002% of the 2.90 GB</dd>
        </div>
      </dl>
    </figure>
  );
}

export function WebGpuGuidePage() {
  return (
    <SiteLayout route="webgpu">
      <PageHero
        title="How WebGPU checks a post"
        plate={<BayerPlate plate="heart" />}
        after={<FactStrip label="WebGPU runtime" facts={FACTS} />}
      >
        <p className="lead">
          Turing Eyes runs on your GPU in desktop Chrome, Chromium and Firefox.
        </p>
      </PageHero>

      <Dossier>
        <DossierEntry title="How it runs in the browser" wide>
          <Pipeline />
        </DossierEntry>

        <DossierEntry title="Scan time" wide>
          <Latency />
        </DossierEntry>

        <DossierEntry title="98 cached files, 2.90 GB" wide>
          <CacheMap />
          <p className="webgpu-links">
            <ExternalLink href={SITE_LINKS.github}>Inspect the WebGPU runtime on GitHub</ExternalLink>, download{" "}
            <ExternalLink href={MODEL_REPOS.te4bInt4}>Turing 4B INT4 on Hugging Face</ExternalLink>, or{" "}
            <a href="/vs/pangram/">compare with Pangram and GPTZero</a>.
          </p>
        </DossierEntry>
      </Dossier>
    </SiteLayout>
  );
}
