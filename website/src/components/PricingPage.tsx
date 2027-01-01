import { useState, type CSSProperties } from "react";
import { MODEL_REPOS } from "../data/benchmarks";
import { BAR_MASK, BAR_MASK_DENSE, BAR_MASK_SPARSE, BayerPlate } from "./BayerPageGraphics";
import { PlatformIcon } from "./Icons";
import { SegmentIndicator } from "./SegmentIndicator";
import { Dossier, DossierEntry, ExternalLink, InstallButtons, PageHero, SiteLayout } from "./SiteLayout";

type Currency = "usd" | "eur";
type VerdictKey = "human" | "assisted" | "ai";
type SampleVideoId = "essay" | "workshop";

const WAITLIST_URL = "https://turing-eyes-api-prod.marcos-jaen-lego.workers.dev/v1/waitlist";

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
    note: string;
    toggleLabel: string;
  }
> = {
  usd: {
    code: "USD",
    zero: "$0",
    monthly: "$8",
    note: "€8 per month in the EU, VAT included",
    toggleLabel: "USD $",
  },
  eur: {
    code: "EUR",
    zero: "€0",
    monthly: "€8",
    note: "$8 per month outside the EU, VAT included",
    toggleLabel: "EUR €",
  },
};

const VERDICT_LABELS: Record<VerdictKey, string> = {
  human: "Human",
  assisted: "Assisted",
  ai: "AI",
};

interface VideoSegment {
  startSec: number;
  endSec: number;
  label: VerdictKey;
}

interface TranscriptPassage {
  id: string;
  startSec: number;
  label: VerdictKey;
  text: string;
}

interface VideoSample {
  id: SampleVideoId;
  tabLabel: string;
  title: string;
  channel: string;
  meta: string;
  avatar: string;
  durationSec: number;
  durationLabel: string;
  timingLabel: string;
  verdict: VerdictKey;
  scores: Record<VerdictKey, number>;
  segments: readonly VideoSegment[];
  passages: readonly TranscriptPassage[];
}

const VIDEO_SAMPLES: readonly VideoSample[] = [
  {
    id: "essay",
    tabLabel: "AI-scripted essay",
    title: "Why every modern coffee shop looks identical",
    channel: "Meridian Notes",
    meta: "184K views · 2 days ago",
    avatar: "/avatars/omar.webp",
    durationSec: 684,
    durationLabel: "11:24",
    timingLabel: "Cached hit · 92 ms",
    verdict: "ai",
    scores: { human: 11, assisted: 7, ai: 82 },
    segments: [
      { startSec: 0, endSec: 78, label: "human" },
      { startSec: 78, endSec: 396, label: "ai" },
      { startSec: 396, endSec: 472, label: "assisted" },
      { startSec: 472, endSec: 684, label: "ai" },
    ],
    passages: [
      {
        id: "p0",
        startSec: 0,
        label: "human",
        text: "I walked into three cafes in three different cities last week and genuinely thought they shared the same architect.",
      },
      {
        id: "p1",
        startSec: 78,
        label: "ai",
        text: "From Brooklyn to Berlin, a quiet visual consensus has reshaped the neighborhood cafe. Pale oak counters, terrazzo tables, and minimalist menus are not accidents of taste, they are the predictable result of algorithmic discovery.",
      },
      {
        id: "p2",
        startSec: 396,
        label: "assisted",
        text: "One shop owner in Manchester told me his fit-out budget left almost no room for custom joinery, so he ordered the same matte black pendant lamps everyone else uses.",
      },
      {
        id: "p3",
        startSec: 472,
        label: "ai",
        text: "When every physical room is engineered to photograph well on a six-inch screen, local character gives way to a frictionless template built for instant legibility.",
      },
    ],
  },
  {
    id: "workshop",
    tabLabel: "Human workshop",
    title: "Restoring a 1978 mechanical timer from a scrap bin",
    channel: "Bench & Lathe",
    meta: "62K views · 5 days ago",
    avatar: "/avatars/martin.webp",
    durationSec: 848,
    durationLabel: "14:08",
    timingLabel: "New check · 24 s",
    verdict: "human",
    scores: { human: 94, assisted: 4, ai: 2 },
    segments: [
      { startSec: 0, endSec: 520, label: "human" },
      { startSec: 520, endSec: 590, label: "assisted" },
      { startSec: 590, endSec: 848, label: "human" },
    ],
    passages: [
      {
        id: "w0",
        startSec: 0,
        label: "human",
        text: "Alright, before I even put a screwdriver near this casing, listen to what happens when you wind the brass spring past twenty minutes. That dry rattle means the escapement gear lost a tooth.",
      },
      {
        id: "w1",
        startSec: 520,
        label: "assisted",
        text: "For anyone replacing a bent arbor pin on this series, the original factory tolerance calls for a two-millimeter hardened steel dowel pressed flush with the backplate.",
      },
      {
        id: "w2",
        startSec: 590,
        label: "human",
        text: "I dropped the tiny washer twice on the garage floor, spent ten minutes with a magnet, and honestly that took longer than cutting the new bushing.",
      },
    ],
  },
];

function formatClock(sec: number) {
  const whole = Math.floor(sec);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function CrtGlyph({ label }: { label: VerdictKey }) {
  return (
    <svg className="yt-crt-glyph" width="10" height="10" viewBox="0 0 10 10" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      {label === "human" && <rect x="0" y="4" width="10" height="2" />}
      {label === "assisted" && (
        <>
          <rect x="2" y="2" width="6" height="2" />
          <rect x="0" y="6" width="10" height="2" />
        </>
      )}
      {label === "ai" && (
        <>
          <rect x="0" y="1" width="10" height="2" />
          <rect x="0" y="4" width="10" height="2" />
          <rect x="0" y="7" width="10" height="2" />
        </>
      )}
    </svg>
  );
}

function HeimdallYoutubeMock() {
  const [sampleId, setSampleId] = useState<SampleVideoId>("essay");
  const [hiddenLabels, setHiddenLabels] = useState<Record<VerdictKey, boolean>>({
    human: false,
    assisted: false,
    ai: false,
  });
  const [activeSec, setActiveSec] = useState<number>(78);

  const sample = VIDEO_SAMPLES.find((item) => item.id === sampleId) ?? VIDEO_SAMPLES[0];

  const selectSample = (nextId: SampleVideoId) => {
    setSampleId(nextId);
    setHiddenLabels({ human: false, assisted: false, ai: false });
    const next = VIDEO_SAMPLES.find((item) => item.id === nextId) ?? VIDEO_SAMPLES[0];
    setActiveSec(next.passages[nextId === "essay" ? 1 : 0].startSec);
  };

  const toggleLabel = (label: VerdictKey) => {
    setHiddenLabels((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const playheadPct = Math.min(98, Math.max(2, (activeSec / sample.durationSec) * 100));

  return (
    <div
      className="yt-mock-shell"
      style={
        {
          "--bar-dense": BAR_MASK_DENSE,
          "--bar-mid": BAR_MASK,
        } as CSSProperties
      }
    >
      <div className="yt-mock-toolbar">
        <div className="demo-platform-tabs" role="group" aria-label="Sample YouTube video">
          {VIDEO_SAMPLES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`demo-tab${sample.id === item.id ? " is-active" : ""}`}
              aria-pressed={sample.id === item.id}
              onClick={() => selectSample(item.id)}
            >
              {sample.id === item.id && <SegmentIndicator small />}
              <span className="seg-content">{item.tabLabel}</span>
            </button>
          ))}
        </div>
        <span className="yt-mock-hint">Click a score row to filter passages, or click a timestamp to move the playhead.</span>
      </div>

      <div className="yt-mock-grid">
        <div className="yt-watch-card">
          <div className="yt-player-frame">
            <div className="yt-player-canvas" aria-hidden="true">
              <div className="yt-player-badge-top">
                <PlatformIcon id="youtube" size={14} />
                <span>YouTube watch page</span>
              </div>
              <div className="yt-player-center">
                <span className="yt-play-button">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M4.5 2.75L13 8l-8.5 5.25V2.75Z" />
                  </svg>
                </span>
                <span className="yt-player-timecode">
                  {formatClock(activeSec)} / {sample.durationLabel}
                </span>
              </div>
            </div>

            <div className="yt-scrubber-wrap" aria-label="YouTube scrubber bar with Heimdall Eyes segments">
              <div className="yt-scrubber-track">
                {sample.segments.map((seg, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`yt-scrubber-seg yt-tone--${seg.label}${hiddenLabels[seg.label] ? " is-dimmed" : ""}`}
                    style={{
                      left: `${(seg.startSec / sample.durationSec) * 100}%`,
                      width: `${((seg.endSec - seg.startSec) / sample.durationSec) * 100}%`,
                    }}
                    aria-label={`${VERDICT_LABELS[seg.label]} from ${formatClock(seg.startSec)} to ${formatClock(seg.endSec)}`}
                    onClick={() => setActiveSec(seg.startSec)}
                  />
                ))}
                <span className="yt-scrubber-head" style={{ left: `${playheadPct}%` }} aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="yt-watch-meta">
            <h3 className="yt-watch-title">{sample.title}</h3>
            <div className="yt-watch-bar">
              <div className="yt-channel">
                <img src={sample.avatar} alt="" width={34} height={34} className="yt-channel-avatar" loading="lazy" />
                <div>
                  <span className="yt-channel-name">{sample.channel}</span>
                  <span className="yt-channel-sub">{sample.meta}</span>
                </div>
              </div>
              <div className="yt-action-pills">
                <span className="yt-native-pill" aria-hidden="true">Like</span>
                <span className="yt-native-pill" aria-hidden="true">Share</span>
                <span className={`yt-heimdall-btn yt-tone--${sample.verdict}`}>
                  <CrtGlyph label={sample.verdict} />
                  <span>
                    {VERDICT_LABELS[sample.verdict]} {sample.scores[sample.verdict]}%
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="yt-panel-card">
          <div className="yt-panel-top">
            <div className={`yt-panel-kpi yt-tone--${sample.verdict}`}>
              <div className="yt-kpi-row">
                <strong>{sample.scores[sample.verdict]}%</strong>
                <span className="yt-dither-chip">
                  <CrtGlyph label={sample.verdict} />
                  {VERDICT_LABELS[sample.verdict]}
                </span>
              </div>
              <span className="yt-panel-sub">
                {sample.durationLabel} · {sample.timingLabel}
              </span>
            </div>

            <div className="yt-panel-scores">
              {(["human", "assisted", "ai"] as const).map((key) => {
                const pressed = !hiddenLabels[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={`yt-score-row yt-tone--${key}`}
                    aria-pressed={pressed}
                    onClick={() => toggleLabel(key)}
                  >
                    <span className="yt-score-name">{VERDICT_LABELS[key]}</span>
                    <span className="yt-score-track" aria-hidden="true">
                      <span className="yt-score-bar" style={{ width: `${sample.scores[key]}%` }}>
                        <span className="yt-score-fill" />
                      </span>
                    </span>
                    <span className="yt-score-val">{sample.scores[key]}%</span>
                  </button>
                );
              })}

              <div className="yt-prog-track" role="group" aria-label="Transcript verdict timeline">
                {sample.segments.map((seg, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`yt-prog-seg yt-tone--${seg.label}${hiddenLabels[seg.label] ? " is-dimmed" : ""}`}
                    style={{
                      left: `${(seg.startSec / sample.durationSec) * 100}%`,
                      width: `${((seg.endSec - seg.startSec) / sample.durationSec) * 100}%`,
                    }}
                    aria-label={`Jump to ${formatClock(seg.startSec)} (${VERDICT_LABELS[seg.label]})`}
                    onClick={() => setActiveSec(seg.startSec)}
                  />
                ))}
              </div>
              <div className="yt-prog-axis" aria-hidden="true">
                <span>0:00</span>
                <span>{sample.durationLabel}</span>
              </div>
            </div>
          </div>

          <div className="yt-transcript">
            {sample.passages
              .filter((p) => !hiddenLabels[p.label])
              .map((p) => {
                const isCurrent = activeSec >= p.startSec &&
                  sample.passages.find((other) => other.startSec > p.startSec && activeSec >= other.startSec) === undefined;
                return (
                  <div
                    key={p.id}
                    className={`yt-passage yt-tone--${p.label}${isCurrent ? " is-active" : ""}`}
                  >
                    <button
                      type="button"
                      className="yt-ts"
                      onClick={() => setActiveSec(p.startSec)}
                    >
                      {formatClock(p.startSec)}
                    </button>
                    <p>{p.text}</p>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}

const SPEECH_MAX = 16;

function SpeechMetrics() {
  const stats = [
    ["50 to 150 ms", "Cached YouTube videos already checked by any user (free)"],
    ["~25 s", "Brand-new video fetched, transcribed, and scored end to end"],
    ["Up to 3 hours", "Maximum duration per video, including YouTube Shorts"],
    ["0.50%", "False flags on 200 pre-2022 human YouTube transcripts"],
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
        video&apos;s spoken script was written by AI, overlays segments directly on the YouTube scrubber bar, and builds
        a shareable timestamped transcript report.
      </p>

      <HeimdallYoutubeMock />

      <dl className="metric-grid" aria-label="Heimdall Eyes speed, limits, and accuracy">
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
          Measured across 200 pre-2022 spoken YouTube transcripts. Private, age-restricted, or no-speech videos return a
          clear error and never count toward your limit. <a href="/benchmarks/">View all benchmarks</a> or{" "}
          <a href="/webgpu/">inspect local scan speeds</a>.
        </figcaption>
      </figure>
    </div>
  );
}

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

type WaitlistStatus = "idle" | "submitting" | "saved" | "exists" | "error";

const EMAIL_CHECK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function LaunchWaitlistForm({ currency }: { currency: Currency }) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<WaitlistStatus>("idle");
  const [errorKind, setErrorKind] = useState<"invalid" | "rate" | "server" | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_CHECK.test(trimmed)) {
      setStatus("error");
      setErrorKind("invalid");
      return;
    }

    setStatus("submitting");
    setErrorKind(null);

    try {
      const response = await fetch(WAITLIST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          currency,
          source: "pricing",
          website,
        }),
      });

      if (response.ok) {
        const data = (await response.json().catch(() => null)) as { alreadySubscribed?: boolean } | null;
        setStatus(data?.alreadySubscribed ? "exists" : "saved");
        return;
      }

      const body = (await response.json().catch(() => null)) as { code?: string } | null;
      if (response.status === 400 || body?.code === "invalid_email") {
        setStatus("error");
        setErrorKind("invalid");
      } else if (response.status === 429 || body?.code === "rate_limited") {
        setStatus("error");
        setErrorKind("rate");
      } else {
        setStatus("error");
        setErrorKind("server");
      }
    } catch {
      setStatus("error");
      setErrorKind("server");
    }
  };

  if (status === "saved" || status === "exists") {
    return (
      <div className="tier-actions">
        <div className="waitlist-done" role="status" aria-live="polite">
          <span className="waitlist-done-dot" aria-hidden="true" />
          <span>
            {status === "exists"
              ? "That email is already on the launch list."
              : "You are on the list for launch."}
          </span>
        </div>
        <p className="tier-footnote">You will receive one email when checkout opens.</p>
      </div>
    );
  }

  return (
    <div className="tier-actions">
      <form className="waitlist-form" onSubmit={handleSubmit} noValidate>
        <input
          className="waitlist-input"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-label="Email address for Heimdall Eyes launch notice"
          aria-invalid={status === "error"}
          aria-describedby="heimdall-waitlist-note"
          value={email}
          disabled={status === "submitting"}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status === "error") {
              setStatus("idle");
              setErrorKind(null);
            }
          }}
          required
        />
        <input
          className="waitlist-trap"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
        <button type="submit" className="btn-heimdall" disabled={status === "submitting"}>
          {status === "submitting" ? "Saving..." : "Email me at launch"}
        </button>
      </form>
      {status === "error" ? (
        <p id="heimdall-waitlist-note" className="tier-footnote waitlist-error" role="alert">
          {errorKind === "invalid" && "Enter a valid email address, such as name@example.com."}
          {errorKind === "rate" && "Too many signup attempts from this connection. Wait a minute and try again."}
          {errorKind === "server" && (
            <>
              Could not save your email right now. Try again or write to{" "}
              <a href={LAUNCH_NOTICE_MAILTO}>turing-eyes@micr.dev</a>.
            </>
          )}
        </p>
      ) : (
        <p id="heimdall-waitlist-note" className="tier-footnote">
          You will receive one email when checkout opens.
        </p>
      )}
    </div>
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
                  Desktop Chrome, Chromium, and Firefox over <a href="/webgpu/">WebGPU</a> with{" "}
                  <a href="/privacy/">0 bytes sent</a>.
                </p>
              </div>
            </section>

            <section className="tier-card tier-card--heimdall" aria-labelledby="tier-video">
              <div className="tier-head">
                <h2 id="tier-video">Heimdall Eyes</h2>
                <span className="tier-status tier-status--heimdall">Planned</span>
              </div>
              <p className="tier-price">
                {money.monthly} <span>{money.code} / month</span>
              </p>
              <p className="tier-meta">200 new YouTube videos a month, VAT included.</p>
              <ul>
                <li>Scrubber timeline and timestamped transcript for videos and Shorts</li>
                <li>Cached videos and failed scans stay free and never count toward your limit</li>
                <li>Includes a 7-day trial for up to 40 new videos with a payment card</li>
                <li>Polar handles checkout, VAT receipts, and cancellation</li>
              </ul>
              <LaunchWaitlistForm currency={currency} />
            </section>
          </div>
        </section>

        <Dossier>
          <DossierEntry title="How Heimdall Eyes works on YouTube" wide>
            <SpeechMetrics />
          </DossierEntry>

          <DossierEntry title="What cloud detectors charge for text alone" wide>
            <TextCostBars currency={currency} />
          </DossierEntry>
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
