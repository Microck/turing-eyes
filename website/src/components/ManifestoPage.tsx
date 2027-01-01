import { BayerPlate, type PlateId } from "./BayerPageGraphics";
import { PageHero, SiteLayout } from "./SiteLayout";

const MOVEMENTS: readonly { title: string; plate: Exclude<PlateId, "wings">; body: string }[] = [
  {
    title: "No account required",
    plate: "seraph",
    body: "Turing Eyes belongs to every reader who opens a feed, not to a subscriber list. Because the blindfolded seraph examines only statistical patterns in the text on screen and never the person or their browsing history, there is no account to create, no word cap to hit, and no paywall to cross. The model runs over WebGPU using Turing 4B INT4, a single 2.90 GB download that checks unlimited text with zero bytes of post content sent automatically.",
  },
  {
    title: "Locked inside the reader's machine",
    plate: "heart",
    body: "The ribcage locks around a steel heart because the weights live inside the reader's own GPU during scanning. Running a quantized 4B model locally makes every check free forever and private by construction, since no server ever sees what the detector reads. When a workload genuinely requires server compute, such as transcribing and scoring video audio in Heimdall Eyes (Turing 9B), Turing Eyes states the cost plainly instead of pretending everything can be free.",
  },
  {
    title: "Inspectable and calibrated",
    plate: "wheel",
    body: "The wheel studded with lenses represents open code, inspectable weights, and public benchmarks that anyone can audit. Fighting slop backfires if a detector falsely accuses human writers, so calibration is treated as a core obligation rather than an afterthought. The models are tuned to keep human false positives near zero, and every weight and benchmark stays open for the community to verify.",
  },
];

export function ManifestoPage() {
  return (
    <SiteLayout route="manifesto">
      <PageHero title="Manifesto">
        <p className="lead">
          Turing Eyes is an open-source browser extension that checks posts and comments across eleven social feeds locally on the reader's own GPU, so detection stays private, unlimited, and free. The mission is to rebuild trust in online writing by making synthetic text visible without asking anyone to give up their data.
        </p>
      </PageHero>

      <div className="band manifesto-band">
        <div className="container manifesto-list">
          {MOVEMENTS.map(({ title, plate, body }) => (
            <section key={title} className="manifesto-movement">
              <div className="manifesto-copy">
                <h2 className="title">{title}</h2>
                <p>{body}</p>
              </div>
              <div className="manifesto-art">
                <BayerPlate plate={plate} />
              </div>
            </section>
          ))}
        </div>

        <section className="manifesto-closing">
          <div className="container manifesto-closing-copy">
            <h2 className="title">Wings folded shut</h2>
            <p>
              The six wings fold shut over a detector that knows its own limits and states them honestly. Even a strong detector measures statistical patterns in text, never authorship itself, so no score should ever serve as the only evidence against anyone. Turing Eyes exists alongside other detectors fighting the same flood of unlabeled synthetic writing, each contributing to a shared effort to make online discourse more trustworthy again.
            </p>
            <p className="manifesto-links">
              <a href="/benchmarks/">Explore benchmarks</a> · <a href="/webgpu/">How WebGPU works</a> · <a href="/privacy/">Read the privacy policy</a>
            </p>
          </div>
          <BayerPlate plate="wings" className="wings" />
        </section>
      </div>
    </SiteLayout>
  );
}
