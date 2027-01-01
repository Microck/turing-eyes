import { findRow, type DetectorId } from "../data/benchmarks";
import { BREAKDOWN_WARNING, SITE_LINKS } from "../data/content";
import { HighlightsTable, TableScroll } from "./Benchmarks";
import { fullName } from "./Charts";
import { DetectorLogo, type ComparedBrand } from "./Icons";
import { Dossier, DossierEntry, ExternalLink, PageHero, SiteLayout, SpecRows } from "./SiteLayout";

/** Filled is full support or the best result of the three, half is partial, and empty is none or the weakest result. */
type Fill = "full" | "half" | "none";

const result = (suite: string, detector: DetectorId) => {
  const row = findRow(suite, detector)!;
  return `${row.values[0]}% with ${fullName(row)}`;
};

type Cell = [Fill, string];
const TRADE_OFFS: [string, Cell, Cell, Cell][] = [
  ["$0 forever", ["full", "Unlimited scans"], ["half", "2,000 free words a day"], ["half", "10,000 free words a month"]],
  ["100% local", ["full", "Runs on your GPU"], ["none", "Cloud servers"], ["none", "Cloud servers"]],
  ["No account", ["full", "None needed"], ["none", "Required"], ["none", "Required for the extension"]],
  ["Automatic feed checks", ["full", "11 sites"], ["half", "5 sites, on paid plans"], ["full", "9 sites, plus 4 optional"]],
  ["Open source", ["full", "AGPL-3.0-only code, public weights"], ["half", "Some model checkpoints"], ["none", "Closed"]],
  [
    "Epoch AI passages missed",
    ["full", result("epoch", "te4b")],
    ["none", result("epoch", "pangram")],
    ["half", result("epoch", "gptzero")],
  ],
  [
    "Human essays flagged (ELLIPSE)",
    ["full", "0.00% on 6,482 essays"],
    ["full", "0.00% on 3,899 essays"],
    ["full", "0.00% on 5,107 essays"],
  ],
  ["Images and classrooms", ["none", "Text only"], ["half", "AI image detection"], ["half", "Docs, Canvas, and Classroom"]],
];

function FillMark({ fill }: { fill: Fill }) {
  return (
    <svg className="fill-mark" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      {fill !== "none" && <path d={fill === "full" ? "M2 10A8 8 0 0 1 18 10A8 8 0 0 1 2 10Z" : "M10 2A8 8 0 0 0 10 18Z"} />}
    </svg>
  );
}

const PRODUCTS: readonly { id: ComparedBrand; name: string }[] = [
  { id: "turing", name: "Turing Eyes" },
  { id: "pangram", name: "Pangram" },
  { id: "gptzero", name: "GPTZero" },
];

function ProductLabel({ id, name, size = 20 }: { id: ComparedBrand; name: string; size?: number }) {
  return (
    <span className="product-label">
      <DetectorLogo id={id} size={size} />
      <span>{name}</span>
    </span>
  );
}

function VsHeroMarks() {
  return (
    <div className="vs-hero-marks" aria-hidden="true">
      <span className="vs-mark-item vs-mark-item--ours">
        <DetectorLogo id="turing" size={20} />
        <span>Turing Eyes</span>
      </span>
      <span className="vs-mark-sep">vs</span>
      <span className="vs-mark-item">
        <DetectorLogo id="pangram" size={20} />
        <span>Pangram</span>
      </span>
      <span className="vs-mark-item">
        <DetectorLogo id="gptzero" size={20} />
        <span>GPTZero</span>
      </span>
    </div>
  );
}

/**
 * Below 768px each question is a card with the three products side by side, so none of them is off screen. The
 * roles repeat what the tags say, because that layout changes `display` and browsers then stop treating the
 * tags as a table.
 */
function TradeOffs() {
  return (
    <>
      <TableScroll label="Trade-offs at a glance">
        <table role="table" className="trade-offs" aria-label="Trade-offs at a glance">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">Trade-off</th>
              {PRODUCTS.map(({ id, name }) => (
                <th role="columnheader" scope="col" key={id}>
                  <ProductLabel id={id} name={name} size={20} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {TRADE_OFFS.map(([name, ...cells]) => (
              <tr role="row" key={name}>
                <th role="rowheader" scope="row">{name}</th>
                {cells.map(([fill, label], i) => (
                  <td role="cell" key={i} className={i === 0 ? "is-ours" : undefined}>
                    <span className="trade-mobile-head" aria-hidden="true">
                      <DetectorLogo id={PRODUCTS[i].id} size={16} />
                      <span>{PRODUCTS[i].name}</span>
                    </span>
                    <FillMark fill={fill} />
                    <span className="trade-cell-label">{label}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="trade-key">
        <span>
          <FillMark fill="full" /> Yes, or the best of the three
        </span>
        <span>
          <FillMark fill="half" /> Partly, or second
        </span>
        <span>
          <FillMark fill="none" /> No, or the weakest
        </span>
      </p>
    </>
  );
}

export function VsPangramPage() {
  return (
    <SiteLayout route="pangram">
      <PageHero title="Turing Eyes vs Pangram and GPTZero">
        <VsHeroMarks />
      </PageHero>

      <Dossier>
        <DossierEntry title="Trade-offs at a glance" wide>
          <TradeOffs />
        </DossierEntry>

        <DossierEntry title="Full specs, benchmarks and sources" fold>
            <TableScroll label="Side-by-side comparison">
              <table className="bench-text">
                <thead>
                  <tr>
                    <th scope="col">Criterion</th>
                    {PRODUCTS.map(({ id, name }) => (
                      <th scope="col" key={id}>
                        <ProductLabel id={id} name={name} size={18} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Price</th>
                    <td>$0 forever (open source)</td>
                    <td>Free tier (2,000 words/day); paid subscription plans</td>
                    <td>Free tier (10,000 words/mo); paid subscription plans</td>
                  </tr>
                  <tr>
                    <th scope="row">Where text runs</th>
                    <td>100% local on your GPU via WebGPU (0 bytes sent)</td>
                    <td>Cloud API servers</td>
                    <td>Cloud API servers</td>
                  </tr>
                  <tr>
                    <th scope="row">Account required</th>
                    <td>No</td>
                    <td>Yes</td>
                    <td>Yes for the browser extension</td>
                  </tr>
                  <tr>
                    <th scope="row">Browsers</th>
                    <td>Desktop Chrome, Chromium, Firefox (WebGPU)</td>
                    <td>Chrome, Firefox</td>
                    <td>Chrome, Edge, Firefox</td>
                  </tr>
                  <tr>
                    <th scope="row">Auto feed badges</th>
                    <td>11 sites (X, LinkedIn, Reddit, Bluesky, Threads, HN, Substack, GitHub, Medium, YouTube, Quora) + right-click</td>
                    <td>Feed Scanner on X, LinkedIn, Reddit, Substack, and Medium (paid plans) + right-click</td>
                    <td>AI Vision on 9 default sites plus 4 optional sites, including X, LinkedIn, Reddit, and YouTube (100 scans/hour on the free plan) + Google Docs</td>
                  </tr>
                  <tr>
                    <th scope="row">Minimum length</th>
                    <td>50 words</td>
                    <td>50 words</td>
                    <td>250 characters in its Word add-in</td>
                  </tr>
                  <tr>
                    <th scope="row">Local disk / GPU</th>
                    <td>2.90 GB one-time cache + WebGPU-capable GPU</td>
                    <td>None (cloud)</td>
                    <td>None (cloud)</td>
                  </tr>
                  <tr>
                    <th scope="row">Open source</th>
                    <td>Yes (AGPL-3.0-only extension and website code; Turing 4B and 9B weights CC BY-NC-SA 4.0)</td>
                    <td>Closed-source commercial product (open EditLens checkpoints on HF)</td>
                    <td>Closed-source commercial product</td>
                  </tr>
                </tbody>
              </table>
            </TableScroll>
          <p>
            Both Turing models miss fewer of the 594 AI passages on Epoch AI while keeping false flags at 0.00% on TOEFL and ELLIPSE.
          </p>
          <HighlightsTable detectors={["te4b", "te9b", "pangram", "gptzero"]} />
          {/* Competitor facts go stale. Recheck these pages and the date when the table changes. */}
          <SpecRows
            rows={[
              ["Checked", "Pangram and GPTZero details were checked on December 31, 2026."],
              ["Turing figures", "Measured by Turing Eyes at full precision, with the compressed build below."],
              ["Rival figures", "Taken from published reports on Pangram 4 and 4.1 and GPTZero 5.0b."],
              [
                "Web page samples",
                "Pangram 4.1 flags 0.009% of its own private sample of 781,981 pages. Turing 9B flags 0.013% and Turing 4B flags 0.084% of 132,617 public FineWeb pages.",
              ],
              [
                "Pangram sources",
                <>
                  <ExternalLink href="https://www.pangram.com/knowledge-hub/pangram-subscription-tiers">Pangram plans</ExternalLink>,{" "}
                  <ExternalLink href="https://www.pangram.com/knowledge-hub/what-is-the-pangram-chrome-extension">Pangram extension</ExternalLink>,{" "}
                  <ExternalLink href="https://www.pangram.com/solutions/chrome-extension">Feed Scanner</ExternalLink>,{" "}
                  <ExternalLink href="https://addons.mozilla.org/firefox/addon/pangram-ai-detection/">Firefox add-on</ExternalLink>, and{" "}
                  <ExternalLink href="https://www.pangram.com/knowledge-hub/minimum-and-maximum-input-sizes">minimum length</ExternalLink>.
                </>,
              ],
              [
                "GPTZero sources",
                <>
                  <ExternalLink href="https://support.gptzero.me/articles/1272562776-what-is-the-difference-between-the-free-and-paid-for-plans">GPTZero plans</ExternalLink>,{" "}
                  <ExternalLink href="https://support.gptzero.me/articles/1675846160-ai-vision">AI Vision and browsers</ExternalLink>, and{" "}
                  <ExternalLink href="https://support.gptzero.me/articles/8893155578-how-can-i-use-the-microsoft-word-add-in-to-check-for-ai">Word add-in</ExternalLink>.
                </>,
              ],
              ["Limits", BREAKDOWN_WARNING],
              ["Every source", <a href="/benchmarks/">View all benchmarks</a>],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="Which one fits?">
          <SpecRows rows={[
            [
              "Turing Eyes",
              <>Choose <a href="/pricing/">free feed checks</a> without an account if your browser <a href="/webgpu/">supports WebGPU</a>. The <ExternalLink href={SITE_LINKS.github}>code is public</ExternalLink>.</>,
              <ProductLabel id="turing" name="Turing Eyes" size={20} />,
            ],
            [
              "Pangram",
              "Choose Pangram for AI image detection or a cloud workflow without a local model download.",
              <ProductLabel id="pangram" name="Pangram" size={20} />,
            ],
            [
              "GPTZero",
              "Choose GPTZero for writing replay in Google Docs, Canvas and Classroom integrations, or institutional reporting.",
              <ProductLabel id="gptzero" name="GPTZero" size={20} />,
            ],
          ]} />
        </DossierEntry>
      </Dossier>
    </SiteLayout>
  );
}
