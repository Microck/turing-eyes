import { useState, type CSSProperties } from "react";
import { MODEL_REPOS } from "../data/benchmarks";
import { BAR_MASK, BAR_MASK_DENSE, BAR_MASK_SPARSE, BayerPlate } from "./BayerPageGraphics";
import { SegmentIndicator } from "./SegmentIndicator";
import { Dossier, DossierEntry, ExternalLink, InstallButtons, PageHero, SiteLayout } from "./SiteLayout";

type Currency = "usd" | "eur";

const LAUNCH_NOTICE_MAILTO =
  "mailto:turing-eyes@micr.dev?subject=Heimdall%20Eyes%20launch%20notice&body=Let%20me%20know%20when%20Heimdall%20Eyes%20opens.";

const COMMERCIAL_MAILTO =
  "mailto:turing-eyes@micr.dev?subject=Turing%20Eyes%20commercial%20license";

const CURRENCY_META: Record<
  Currency,
  {
    code: "USD" | "EUR";
    zero: string;
    monthly: string;
    perVideo: string;
    note: string;
    toggleLabel: string;
  }
> = {
  usd: {
    code: "USD",
    zero: "$0",
    monthly: "$8",
    perVideo: "$0.04",
    note: "€8 per month in the EU, VAT included",
    toggleLabel: "USD $",
  },
  eur: {
    code: "EUR",
    zero: "€0",
    monthly: "€8",
    perVideo: "€0.04",
    note: "$8 per month outside the EU, VAT included",
    toggleLabel: "EUR €",
  },
};

const TEXT_COST_MAX = 24;

function TextCostBars({ currency }: { currency: Currency }) {
  const money = CURRENCY_META[currency];
  const rows: readonly {
    name: string;
    detail: string;
    amount: number;
    label: string;
    ours?: boolean;
  }[] = [
    {
      name: "Turing Eyes",
      detail: "Unlimited local text checks, 358 ms median scan",
      amount: 0,
      label: `${money.zero}/mo`,
      ours: true,
    },
    {
      name: "Originality.ai",
      detail: "Pro, 200K words per month",
      amount: 14.95,
      label: "$14.95/mo",
    },
    {
      name: "Copyleaks",
      detail: "Personal, 25K words per month",
      amount: 16.99,
      label: "$16.99/mo",
    },
    {
      name: "Winston AI",
      detail: "Individual, 300K words per month",
      amount: 18,
      label: "$18/mo",
    },
    {
      name: "Pangram",
      detail: "Individual, 300K words per month",
      amount: 20,
      label: "$20/mo",
    },
    {
      name: "GPTZero",
      detail: "Premium, 300K words per month",
      amount: 23.99,
      label: "$23.99/mo",
    },
  ];

  return (
    <figure
      className="price-bars"
      aria-label="Monthly price comparison for text AI detection"
      style={
        {
          "--bar-dense": BAR_MASK_DENSE,
          "--bar-sparse": BAR_MASK_SPARSE,
        } as CSSProperties
      }
    >
      <ol>
        {rows.map(({ name, detail, amount, label, ours }) => (
          <li key={name} className={`price-bar-row ${ours ? "price-bar-row--free" : "price-bar-row--rival"}`}>
            <span className="price-bar-label">
              <strong>{name}</strong>
              <small>{detail}</small>
            </span>
            <span className="price-bar-track" aria-hidden="true">
              <span
                className="price-bar-fill-wrap"
                style={{ width: amount === 0 ? "2px" : `${(amount / TEXT_COST_MAX) * 100}%` }}
              >
                {amount > 0 && <span className="price-bar-fill" />}
              </span>
            </span>
            <span className="data">{label}</span>
          </li>
        ))}
      </ol>
      <figcaption>
        These are standard monthly USD rates for individual text-detection plans, verified January 1, 2027, and none of
        them check spoken YouTube scripts. <a href="/vs/pangram/">Compare with Pangram and GPTZero</a>.
      </figcaption>
    </figure>
  );
}

const SPEECH_MAX = 16;

function SpeechMetrics({ currency }: { currency: Currency }) {
  const money = CURRENCY_META[currency];
  const stats = [
    ["358 ms", "Median local post check (50 to 70 words)"],
    ["Instant", "Cached YouTube videos checked by any user"],
    ["0.50%", "False flags on 200 human YouTube transcripts"],
    [money.perVideo, "Per new YouTube video at 200 videos a month"],
  ] as const;

  const speechRows: readonly {
    name: string;
    detail: string;
    rate: number;
    label: string;
    ours?: boolean;
  }[] = [
    {
      name: "Heimdall Eyes",
      detail: "1 of 200 human YouTube transcripts flagged",
      rate: 0.5,
      label: "0.50%",
      ours: true,
    },
    {
      name: "EcoSlop-9B",
      detail: "21 of 200 flagged in default mode",
      rate: 10.5,
      label: "10.50%",
    },
    {
      name: "MELD 1B",
      detail: "31 of 200 flagged",
      rate: 15.5,
      label: "15.50%",
    },
  ];

  return (
    <div className="speech-block">
      <p className="speech-lead">
        Major cloud AI detectors only check written text or visual video frames. Heimdall Eyes checks whether a YouTube
        video&apos;s spoken script was written by AI, calibrated so real speakers are rarely flagged.
      </p>

      <dl className="metric-grid" aria-label="Speed and video-check metrics">
        {stats.map(([value, label]) => (
          <div key={label}>
            <dt>{value}</dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>

      <figure
        className="price-bars speech-bars"
        aria-label="False flags on 200 pre-2022 human YouTube transcripts, lower is better"
        style={
          {
            "--bar-dense": BAR_MASK_DENSE,
            "--bar-sparse": BAR_MASK_SPARSE,
          } as CSSProperties
        }
      >
        <p className="speech-bars-head">Human YouTube transcripts falsely flagged as AI (lower is better)</p>
        <ol>
          {speechRows.map(({ name, detail, rate, label, ours }) => (
            <li key={name} className={`price-bar-row ${ours ? "price-bar-row--heimdall" : "price-bar-row--rival"}`}>
              <span className="price-bar-label">
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              <span className="price-bar-track" aria-hidden="true">
                <span className="price-bar-fill-wrap" style={{ width: `${(rate / SPEECH_MAX) * 100}%` }}>
                  <span className="price-bar-fill" />
                </span>
              </span>
              <span className="data">{label}</span>
            </li>
          ))}
        </ol>
        <figcaption>
          Measured across 200 pre-2022 spoken YouTube transcripts. <a href="/benchmarks/">View all benchmarks</a> or{" "}
          <a href="/webgpu/">inspect local scan speeds</a>.
        </figcaption>
      </figure>
    </div>
  );
}

function TrialTimeline({ currency }: { currency: Currency }) {
  const money = CURRENCY_META[currency];
  return (
    <figure
      className="trial-visual"
      aria-label="Visual 7-day Heimdall Eyes trial timeline"
      style={
        {
          "--bar-trial": BAR_MASK,
          "--bar-paid": BAR_MASK_DENSE,
        } as CSSProperties
      }
    >
      <div className="trial-body">
        <div className="trial-rail" aria-hidden="true">
          <div className="trial-seg trial-seg--free">
            <span className="trial-seg-tag">7-day trial at {money.zero} for up to 40 new videos</span>
            <span className="trial-seg-bar">
              <span className="trial-seg-fill" />
            </span>
          </div>
          <div className="trial-seg trial-seg--paid">
            <span className="trial-seg-tag">
              {money.monthly} {money.code} a month for 200 new videos
            </span>
            <span className="trial-seg-bar">
              <span className="trial-seg-fill" />
            </span>
          </div>
        </div>

        <ol className="trial-stages">
          <li className="trial-stage">
            <span className="trial-dot trial-dot--start" aria-hidden="true" />
            <span className="trial-day">Day 0</span>
            <strong>{money.zero} today</strong>
            <p>
              Start with a payment card through <ExternalLink href="https://polar.sh">Polar</ExternalLink>, limited to
              one trial per person.
            </p>
          </li>
          <li className="trial-stage">
            <span className="trial-dot trial-dot--mid" aria-hidden="true" />
            <span className="trial-day">Days 1 to 7</span>
            <strong>Up to 40 new videos</strong>
            <p>
              Checks pause at 40 new videos while cached and failed scans stay free, and you can cancel anytime for{" "}
              {money.zero}.
            </p>
          </li>
          <li className="trial-stage trial-stage--paid">
            <span className="trial-dot trial-dot--paid" aria-hidden="true" />
            <span className="trial-day">Day 7</span>
            <strong>
              {money.monthly} {money.code} / month
            </strong>
            <p>Polar bills you monthly with VAT included for 200 new videos and no overage fees.</p>
          </li>
        </ol>
      </div>
      <figcaption>
        <strong>Local text checks keep working</strong>
        <span>Canceling Heimdall Eyes only stops YouTube video checks.</span>
      </figcaption>
    </figure>
  );
}

export function PricingPage() {
  const [currency, setCurrency] = useState<Currency>("usd");
  const money = CURRENCY_META[currency];

  return (
    <SiteLayout route="pricing">
      <div className="pricing-page">
        <PageHero
          title="Free local text detection, with optional YouTube video checks"
          plate={<BayerPlate plate="measure" />}
        >
          <div className="currency-bar">
            <div className="mode-toggle" role="group" aria-label="Display currency">
              {(["usd", "eur"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`mode-btn${currency === id ? " is-active" : ""}`}
                  aria-pressed={currency === id}
                  onClick={() => setCurrency(id)}
                >
                  {currency === id && <SegmentIndicator small />}
                  <span className="seg-content">{CURRENCY_META[id].toggleLabel}</span>
                </button>
              ))}
            </div>
            <span className="currency-note">{money.note}</span>
          </div>
        </PageHero>

        <section className="tiers-strip" aria-label="Plans">
          <div className="container tiers">
            <section className="tier-card tier-card--live" aria-labelledby="tier-free">
              <div className="tier-head">
                <h2 id="tier-free">Turing Eyes</h2>
              </div>
              <p className="tier-price">
                {money.zero} <span>forever</span>
              </p>
              <p className="tier-meta">Runs locally on your GPU without an account (358 ms median scan).</p>
              <ul>
                <li>
                  Automatic badges on <a href="/#platforms">11 sites</a> and YouTube comments
                </li>
                <li>Right-click checks on selections of at least 50 words</li>
                <li>Score breakdowns, custom AI cutoff, and 24-hour history</li>
                <li>2.90 GB one-time local cache, clearable anytime in Settings</li>
              </ul>
              <div className="tier-actions">
                <InstallButtons />
                <p className="tier-footnote">
                  Works in desktop Chrome, Chromium, and Firefox over <a href="/webgpu/">WebGPU</a> with{" "}
                  <a href="/privacy/">0 bytes sent</a>.
                </p>
              </div>
            </section>

            <section className="tier-card tier-card--planned" aria-labelledby="tier-video">
              <div className="tier-head">
                <h2 id="tier-video">Heimdall Eyes</h2>
                <span className="tier-status">Planned</span>
              </div>
              <p className="tier-price">
                {money.monthly} <span>{money.code} / month</span>
              </p>
              <p className="tier-meta">
                Checks spoken YouTube scripts at {money.perVideo} per new video, VAT included.
              </p>
              <ul>
                <li>Spots AI-written YouTube scripts, not just comments</li>
                <li>200 new videos a month, with cached and failed checks free</li>
                <li>Includes a 7-day trial for up to 40 new videos with a payment card</li>
                <li>Polar handles checkout, VAT receipts, and cancellation</li>
              </ul>
              <div className="tier-actions">
                <div className="tier-cta-row">
                  <a className="btn-secondary" href={LAUNCH_NOTICE_MAILTO}>
                    Email me at launch
                  </a>
                  <a className="plan-link" href="#trial-timeline">
                    How the trial works
                  </a>
                </div>
                <p className="tier-footnote">You will receive one email when checkout opens.</p>
              </div>
            </section>
          </div>
        </section>

        <Dossier>
          <DossierEntry title="Built for YouTube scripts" wide>
            <SpeechMetrics currency={currency} />
          </DossierEntry>

          <DossierEntry title="What cloud detectors charge for text alone" wide>
            <TextCostBars currency={currency} />
          </DossierEntry>

          <section id="trial-timeline" className="entry entry--wide">
            <h2 className="title">How the 7-day trial works</h2>
            <div className="entry-body">
              <TrialTimeline currency={currency} />
            </div>
          </section>
        </Dossier>

        <div className="container pricing-legal">
          <p>
            The extension is open source under{" "}
            <ExternalLink href="https://github.com/Microck/turing-eyes/blob/main/LICENSE">AGPL-3.0-only</ExternalLink>{" "}
            and the model weights are published under{" "}
            <ExternalLink href={MODEL_REPOS.te4bInt4}>CC BY-NC-SA 4.0</ExternalLink>, with commercial licenses
            available at <a href={COMMERCIAL_MAILTO}>turing-eyes@micr.dev</a>.
          </p>
        </div>
      </div>
    </SiteLayout>
  );
}
