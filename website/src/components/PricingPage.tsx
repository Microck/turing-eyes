import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { MODEL_REPOS } from "../data/benchmarks";
import { BAR_MASK, BAR_MASK_DENSE, BAR_MASK_SPARSE, BayerPlate } from "./BayerPageGraphics";
import { AppMark } from "./Icons";
import { SegmentIndicator } from "./SegmentIndicator";
import { Dossier, DossierEntry, ExternalLink, InstallButtons, PageHero, SiteLayout } from "./SiteLayout";

type Currency = "usd" | "eur";
type VerdictKey = "human" | "assisted" | "ai";
type SampleVideoId = "minecraft" | "vrglove";
type PanelMode = "drawer" | "rail";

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
  }
> = {
  usd: {
    code: "USD",
    zero: "$0",
    monthly: "$8",
  },
  eur: {
    code: "EUR",
    zero: "€0",
    monthly: "€8",
  },
};

// EU-27 and Eurozone IANA timezones so currency follows the visitor's region locally with zero network calls.
const EU_TIMEZONES = new Set([
  "Europe/Vienna",
  "Europe/Brussels",
  "Europe/Sofia",
  "Europe/Zagreb",
  "Asia/Nicosia",
  "Europe/Nicosia",
  "Europe/Prague",
  "Europe/Copenhagen",
  "Europe/Tallinn",
  "Europe/Helsinki",
  "Europe/Mariehamn",
  "Europe/Paris",
  "America/Guadeloupe",
  "America/Martinique",
  "America/Cayenne",
  "Indian/Reunion",
  "Indian/Mayotte",
  "Europe/Berlin",
  "Europe/Busingen",
  "Europe/Athens",
  "Europe/Budapest",
  "Europe/Dublin",
  "Europe/Rome",
  "Europe/Riga",
  "Europe/Vilnius",
  "Europe/Luxembourg",
  "Europe/Malta",
  "Europe/Amsterdam",
  "Europe/Warsaw",
  "Europe/Lisbon",
  "Atlantic/Madeira",
  "Atlantic/Azores",
  "Europe/Bucharest",
  "Europe/Bratislava",
  "Europe/Ljubljana",
  "Europe/Madrid",
  "Atlantic/Canary",
  "Africa/Ceuta",
  "Europe/Stockholm",
  "Europe/Andorra",
  "Europe/Monaco",
  "Europe/San_Marino",
  "Europe/Vatican",
]);

const EU_REGIONS = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "AD", "MC", "SM", "VA",
]);

let cachedVisitorCurrency: Currency | null = null;

function getVisitorCurrency(): Currency {
  if (cachedVisitorCurrency) return cachedVisitorCurrency;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && EU_TIMEZONES.has(tz)) {
      cachedVisitorCurrency = "eur";
      return "eur";
    }
    // Only inspect browser locale region tags when the timezone is missing or generic UTC.
    if (!tz || tz === "UTC" || tz === "Etc/UTC" || tz === "Etc/GMT") {
      const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
      for (const locale of locales) {
        const region = locale?.split(/[-_]/)[1]?.toUpperCase();
        if (region && EU_REGIONS.has(region)) {
          cachedVisitorCurrency = "eur";
          return "eur";
        }
      }
    }
  } catch {
    // Fall through to USD when Intl or navigator is unavailable.
  }
  cachedVisitorCurrency = "usd";
  return "usd";
}

function subscribeNoop() {
  return () => {};
}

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
  chapter: string;
  label: VerdictKey;
  text: string;
}

interface VideoSample {
  id: SampleVideoId;
  videoId: string;
  tabLabel: string;
  title: string;
  channel: string;
  subscribers: string;
  likes: string;
  viewsAge: string;
  tags: string;
  description: string;
  avatar: string;
  frame: string;
  durationSec: number;
  durationLabel: string;
  verdict: VerdictKey;
  scores: Record<VerdictKey, number>;
  segments: readonly VideoSegment[];
  passages: readonly TranscriptPassage[];
}

const VIDEO_SAMPLES: readonly VideoSample[] = [
  {
    id: "minecraft",
    videoId: "9t2fV52jMA8",
    tabLabel: "AI script",
    title: "Running Minecraft Until It Beats Itself",
    channel: "RedLogic",
    subscribers: "96.8K subscribers",
    likes: "225K",
    viewsAge: "8.7M views · Sep 2026",
    tags: "#minecraft #simulation",
    description:
      "I built a custom simulation to test whether Minecraft could theoretically beat the Ender Dragon without a player.",
    avatar: "/youtube/yt-9t2fV52jMA8-av.webp",
    frame: "/youtube/yt-9t2fV52jMA8.webp",
    durationSec: 685,
    durationLabel: "11:25",
    verdict: "ai",
    scores: { human: 19.1, assisted: 0, ai: 80.9 },
    segments: [
      { startSec: 0, endSec: 6, label: "human" },
      { startSec: 6, endSec: 192, label: "ai" },
      { startSec: 192, endSec: 212, label: "human" },
      { startSec: 212, endSec: 215, label: "ai" },
      { startSec: 215, endSec: 222, label: "human" },
      { startSec: 222, endSec: 229, label: "ai" },
      { startSec: 229, endSec: 240, label: "human" },
      { startSec: 240, endSec: 597, label: "ai" },
      { startSec: 597, endSec: 685, label: "human" },
    ],
    passages: [
      {
        id: "m0",
        startSec: 6,
        chapter: "When the world runs idle",
        label: "ai",
        text: "No player joined, no commands were run, no one placed a single block. Minecraft just beat Minecraft. Minecraft isn't frozen when the player is idle.",
      },
      {
        id: "m1",
        startSec: 192,
        chapter: "First carved pumpkin",
        label: "human",
        text: "The carved pumpkin was grabbed at this outpost over 40,000 blocks away from the stronghold, and the first TNT was grabbed from this mansion nearly 300,000 blocks away.",
      },
      {
        id: "m2",
        startSec: 240,
        chapter: "Opening the stronghold route",
        label: "ai",
        text: "Plenty of snow golems had made it into this region before, but most were killed before they could meaningfully contribute to the route. This golem would be different.",
      },
      {
        id: "m3",
        startSec: 597,
        chapter: "Year 1.975 billion",
        label: "human",
        text: "One more useful explosion would do it. And in the year 1.975 billion, it finally happened. Without a single player entering the world, Minecraft had just beaten Minecraft.",
      },
    ],
  },
  {
    id: "vrglove",
    videoId: "eax7zgx3JAM",
    tabLabel: "Human video",
    title: "Feeling an Object That Doesn't Exist ($5 VR Glove)",
    channel: "MinikPide",
    subscribers: "16.2K subscribers",
    likes: "45K",
    viewsAge: "3.3M views · Dec 2026",
    tags: "#vr #diy #esp32",
    description:
      "I spent 4 months trying to build a force feedback VR glove for $5 using a 3D printer, an ESP32, and questionable decisions.",
    avatar: "/youtube/yt-eax7zgx3JAM-av.webp",
    frame: "/youtube/yt-eax7zgx3JAM.webp",
    durationSec: 334,
    durationLabel: "5:34",
    verdict: "human",
    scores: { human: 93, assisted: 2.7, ai: 4.2 },
    segments: [
      { startSec: 0, endSec: 7, label: "assisted" },
      { startSec: 7, endSec: 145, label: "human" },
      { startSec: 145, endSec: 149, label: "ai" },
      { startSec: 149, endSec: 187, label: "human" },
      { startSec: 187, endSec: 193, label: "ai" },
      { startSec: 193, endSec: 334, label: "human" },
    ],
    passages: [
      {
        id: "g0",
        startSec: 0,
        chapter: "Haptic feedback",
        label: "assisted",
        text: "Nothing in real life is stopping my finger, yet here I cannot close it because a virtual cube on my screen is blocking the way.",
      },
      {
        id: "g1",
        startSec: 7,
        chapter: "Building under $5",
        label: "human",
        text: "Move the cube away and it frees up instantly. This is what is called a haptic feedback VR glove. The commercial ones cost anywhere from hundreds to thousands of dollars, so I wanted to make one under $5 per finger.",
      },
      {
        id: "g2",
        startSec: 145,
        chapter: "Linking to the fingertip",
        label: "ai",
        text: "So I skipped the complex math, which I can't understand anyways, and connected the linkage straight to the tip.",
      },
      {
        id: "g3",
        startSec: 310,
        chapter: "Final $5.28 cost",
        label: "human",
        text: "Adding the cable and other material to our build, our total cost ended up being $5.28. So despite spending zero dollars on editing, we missed our goal of $5 by 28 cents.",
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

function HeimdallPanel({
  sample,
  hiddenLabels,
  activeSec,
  playheadPct,
  rail,
  onToggleLabel,
  onSeek,
}: {
  sample: VideoSample;
  hiddenLabels: Record<VerdictKey, boolean>;
  activeSec: number;
  playheadPct: number;
  rail: boolean;
  onToggleLabel: (label: VerdictKey) => void;
  onSeek: (sec: number) => void;
}) {
  return (
    <div className={`yt-watch-te-panel${rail ? " yt-watch-te-panel--rail" : ""}`}>
      <div className="yt-watch-te-top">
        <div className={`yt-watch-te-kpi yt-tone--${sample.verdict}`}>
          <div className="yt-watch-te-brand">
            <AppMark size={15} />
            <span>Heimdall Eyes</span>
          </div>
          <div className="yt-watch-te-kpi-row">
            <strong>{sample.scores[sample.verdict]}%</strong>
            <span className="yt-watch-dither-chip">
              <CrtGlyph label={sample.verdict} />
              {VERDICT_LABELS[sample.verdict]}
            </span>
          </div>
          <span className="yt-watch-te-sub">
            {sample.videoId} · {sample.durationLabel}
          </span>
        </div>

        <div className="yt-watch-te-scores">
          {(["human", "assisted", "ai"] as const).map((key) => {
            const pressed = !hiddenLabels[key];
            return (
              <button
                key={key}
                type="button"
                className={`yt-watch-score-row yt-tone--${key}`}
                aria-pressed={pressed}
                onClick={() => onToggleLabel(key)}
              >
                <span className="yt-watch-score-name">{VERDICT_LABELS[key]}</span>
                <span className="yt-watch-score-track" aria-hidden="true">
                  {sample.scores[key] > 0 && (
                    <span className="yt-watch-score-bar" style={{ width: `${sample.scores[key]}%` }}>
                      <span className="yt-watch-score-fill" />
                    </span>
                  )}
                </span>
                <span className="yt-watch-score-val">{sample.scores[key]}%</span>
              </button>
            );
          })}

          <div className="yt-watch-prog-track" role="group" aria-label="Transcript verdict timeline">
            {sample.segments.map((seg, i) => (
              <button
                key={i}
                type="button"
                className={`yt-watch-prog-seg yt-tone--${seg.label}${hiddenLabels[seg.label] ? " is-dimmed" : ""}`}
                style={{
                  left: `${(seg.startSec / sample.durationSec) * 100}%`,
                  width: `${((seg.endSec - seg.startSec) / sample.durationSec) * 100}%`,
                }}
                aria-label={`Jump to ${formatClock(seg.startSec)} (${VERDICT_LABELS[seg.label]})`}
                onClick={() => onSeek(seg.startSec)}
              />
            ))}
            <span className="yt-watch-prog-head" style={{ left: `${playheadPct}%` }} aria-hidden="true" />
          </div>
          <div className="yt-watch-prog-axis" aria-hidden="true">
            <span>0:00</span>
            <span>{sample.durationLabel}</span>
          </div>
        </div>
      </div>

      <div className="yt-watch-transcript">
        {sample.passages
          .filter((p) => !hiddenLabels[p.label])
          .map((p) => {
            const isCurrent =
              activeSec >= p.startSec &&
              sample.passages.find((other) => other.startSec > p.startSec && activeSec >= other.startSec) ===
                undefined;
            return (
              <div key={p.id} className={`yt-watch-passage yt-tone--${p.label}${isCurrent ? " is-active" : ""}`}>
                <button type="button" className="yt-watch-ts" onClick={() => onSeek(p.startSec)}>
                  {formatClock(p.startSec)}
                </button>
                <p>{p.text}</p>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function HeimdallYoutubeMock() {
  const [sampleId, setSampleId] = useState<SampleVideoId>("minecraft");
  const [panelMode, setPanelMode] = useState<PanelMode>("rail");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [hiddenLabels, setHiddenLabels] = useState<Record<VerdictKey, boolean>>({
    human: false,
    assisted: false,
    ai: false,
  });
  const [activeSec, setActiveSec] = useState<number>(240);

  const sample = VIDEO_SAMPLES.find((item) => item.id === sampleId) ?? VIDEO_SAMPLES[0];

  const selectSample = (nextId: SampleVideoId) => {
    setSampleId(nextId);
    setHiddenLabels({ human: false, assisted: false, ai: false });
    const next = VIDEO_SAMPLES.find((item) => item.id === nextId) ?? VIDEO_SAMPLES[0];
    setActiveSec(next.passages[nextId === "minecraft" ? 2 : 1].startSec);
  };

  const toggleLabel = (label: VerdictKey) => {
    setHiddenLabels((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const activePassage =
    [...sample.passages].reverse().find((p) => activeSec >= p.startSec) ?? sample.passages[0];
  const playheadPct = Math.min(97, Math.max(2, (activeSec / sample.durationSec) * 100));

  return (
    <div
      className="yt-watch-shell"
      style={
        {
          "--bar-dense": BAR_MASK_DENSE,
          "--bar-mid": BAR_MASK,
        } as CSSProperties
      }
    >
      <div className="yt-watch-toolbar">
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

        <div className="demo-platform-tabs" role="group" aria-label="Transcript panel position">
          {(
            [
              ["rail", "Sidebar"],
              ["drawer", "Below video"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={`demo-tab${panelMode === mode ? " is-active" : ""}`}
              aria-pressed={panelMode === mode}
              onClick={() => {
                setPanelMode(mode);
                if (mode === "drawer") setDrawerOpen(true);
              }}
            >
              {panelMode === mode && <SegmentIndicator small />}
              <span className="seg-content">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="yt-watch-window">
        <header className="yt-watch-masthead" aria-hidden="true">
          <div className="yt-watch-mast-left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
            </svg>
            <span className="yt-watch-logo">
              <svg width="24" height="17" viewBox="0 0 28 20" fill="none">
                <rect width="28" height="20" rx="5" fill="#ff0033" />
                <path d="M11.5 6.2L18 10l-6.5 3.8V6.2Z" fill="#ffffff" />
              </svg>
              <span>YouTube</span>
            </span>
          </div>

          <div className="yt-watch-search-wrap">
            <div className="yt-watch-search">
              <span>Search</span>
              <span className="yt-watch-search-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-4.2-4.2" strokeLinecap="round" />
                </svg>
              </span>
            </div>
            <span className="yt-watch-mic">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 1 2 0 7 7 0 0 1-6 6.93V21h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.07A7 7 0 0 1 5 11a1 1 0 1 1 2 0 5 5 0 0 0 10 0Z" />
              </svg>
            </span>
          </div>

          <div className="yt-watch-mast-right">
            <span className="yt-watch-create-pill">+ Create</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M18 15v-4a6 6 0 1 0-12 0v4l-2 2h16l-2-2Z" strokeLinejoin="round" />
              <path d="M9.5 19a2.5 2.5 0 0 0 5 0" strokeLinecap="round" />
            </svg>
            <img src="/avatars/sara.webp" alt="" width={26} height={26} className="yt-watch-user-avatar" loading="lazy" />
          </div>
        </header>

        <div className={`yt-watch-layout${panelMode === "drawer" ? " yt-watch-layout--drawer" : ""}`}>
          <div className="yt-watch-primary">
            <div className="yt-watch-player">
              <img
                src={sample.frame}
                alt={sample.title}
                width={960}
                height={540}
                className="yt-watch-frame"
                loading="lazy"
              />
              <div className="yt-watch-player-scrim" aria-hidden="true" />

              <div className="yt-watch-hud">
                <div className="yt-watch-scrubber" role="group" aria-label="YouTube scrubber with Heimdall Eyes segments">
                  <div className="yt-watch-track">
                    <span className="yt-watch-buffered" style={{ width: `${Math.min(100, playheadPct + 18)}%` }} aria-hidden="true" />
                    <span className="yt-watch-played" style={{ width: `${playheadPct}%` }} aria-hidden="true" />
                    {sample.segments.map((seg, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`yt-watch-scrub-seg yt-watch-scrub-seg--${seg.label}${hiddenLabels[seg.label] ? " is-dimmed" : ""}`}
                        style={{
                          left: `${(seg.startSec / sample.durationSec) * 100}%`,
                          width: `${((seg.endSec - seg.startSec) / sample.durationSec) * 100}%`,
                        }}
                        aria-label={`${VERDICT_LABELS[seg.label]} from ${formatClock(seg.startSec)} to ${formatClock(seg.endSec)}`}
                        onClick={() => setActiveSec(seg.startSec)}
                      />
                    ))}
                    <span className="yt-watch-scrub-dot" style={{ left: `${playheadPct}%` }} aria-hidden="true" />
                  </div>
                </div>

                <div className="yt-watch-controls" aria-hidden="true">
                  <div className="yt-watch-ctrl-left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z" />
                    </svg>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M5 6l9 6-9 6V6Zm11 0h2.5v12H16V6Z" />
                    </svg>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M4 9v6h4l5 4V5L8 9H4Zm11.5 3a3.5 3.5 0 0 0-2-3.15v6.3a3.5 3.5 0 0 0 2-3.15Zm0-7.2v1.8a5.8 5.8 0 0 1 0 10.8v1.8a7.6 7.6 0 0 0 0-14.4Z" />
                    </svg>
                    <span className="yt-watch-time">
                      {formatClock(activeSec)} / {sample.durationLabel}
                    </span>
                    <span className="yt-watch-chapter">· {activePassage.chapter} ›</span>
                  </div>

                  <div className="yt-watch-ctrl-right">
                    <span className="yt-watch-cc">CC</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
                    </svg>
                    <svg width="17" height="14" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="1.5" y="1.5" width="19" height="13" rx="2" />
                    </svg>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <h3 className="yt-watch-h1">{sample.title}</h3>

            <div className="yt-watch-toprow">
              <div className="yt-watch-owner">
                <img src={sample.avatar} alt="" width={36} height={36} className="yt-watch-channel-avatar" loading="lazy" />
                <div className="yt-watch-owner-text">
                  <span className="yt-watch-channel-name">
                    {sample.channel}
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="#aaaaaa" aria-hidden="true">
                      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm3.3 5.3-4 4a.75.75 0 0 1-1.06 0l-1.7-1.7a.75.75 0 0 1 1.06-1.06l1.17 1.17 3.47-3.47a.75.75 0 0 1 1.06 1.06Z" />
                    </svg>
                  </span>
                  <span className="yt-watch-channel-subs">{sample.subscribers}</span>
                </div>
                <span className="yt-watch-subscribe" aria-hidden="true">Subscribe</span>
              </div>

              <div className="yt-watch-actions">
                <button
                  type="button"
                  className={`yt-watch-te-btn yt-tone--${sample.verdict}`}
                  aria-expanded={panelMode === "drawer" ? drawerOpen : true}
                  onClick={() => {
                    if (panelMode === "rail") {
                      setPanelMode("drawer");
                      setDrawerOpen(true);
                    } else {
                      setDrawerOpen((open) => !open);
                    }
                  }}
                >
                  <CrtGlyph label={sample.verdict} />
                  <span>
                    {VERDICT_LABELS[sample.verdict]} {sample.scores[sample.verdict]}%
                  </span>
                  <svg
                    className={`yt-watch-te-caret${panelMode === "drawer" && drawerOpen ? " is-open" : ""}`}
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M3 4.5L6 7.5L9 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                <span className="yt-watch-like-pill" aria-hidden="true">
                  <span className="yt-watch-like-seg">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M7 10v10M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" strokeLinejoin="round" />
                    </svg>
                    {sample.likes}
                  </span>
                  <span className="yt-watch-like-div" />
                  <span className="yt-watch-like-seg">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M17 14V4M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" strokeLinejoin="round" />
                    </svg>
                  </span>
                </span>

                <span className="yt-watch-pill" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d="M14 5l7 7-7 7v-4.5c-5 0-8.5 1.5-11 5 1-5 4-9.5 11-10.5V5Z" strokeLinejoin="round" />
                  </svg>
                  Share
                </span>

                <span className="yt-watch-more" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="5" cy="12" r="1.8" />
                    <circle cx="12" cy="12" r="1.8" />
                    <circle cx="19" cy="12" r="1.8" />
                  </svg>
                </span>
              </div>
            </div>

            <div
              className={`yt-watch-drawer-slot${panelMode === "drawer" && drawerOpen ? " is-open" : ""}`}
              aria-hidden={!(panelMode === "drawer" && drawerOpen)}
              inert={!(panelMode === "drawer" && drawerOpen)}
            >
              <div className="yt-watch-drawer-inner">
                <HeimdallPanel
                  sample={sample}
                  hiddenLabels={hiddenLabels}
                  activeSec={activeSec}
                  playheadPct={playheadPct}
                  rail={false}
                  onToggleLabel={toggleLabel}
                  onSeek={setActiveSec}
                />
              </div>
            </div>

            <div className="yt-watch-desc" aria-hidden="true">
              <div className="yt-watch-desc-meta">
                <strong>{sample.viewsAge}</strong>
                <span>{sample.tags}</span>
              </div>
              <p>
                {sample.description} <strong>...more</strong>
              </p>
            </div>
          </div>

          <aside
            className={`yt-watch-secondary${panelMode === "rail" ? "" : " is-hidden"}`}
            aria-label="Heimdall Eyes panel"
            aria-hidden={panelMode !== "rail"}
            inert={panelMode !== "rail"}
          >
            <HeimdallPanel
              sample={sample}
              hiddenLabels={hiddenLabels}
              activeSec={activeSec}
              playheadPct={playheadPct}
              rail={true}
              onToggleLabel={toggleLabel}
              onSeek={setActiveSec}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}

const SPEECH_MAX = 16;

function SpeechMetrics() {
  const stats = [
    ["100 to 200 ms", "Cached YouTube videos already checked by any user (free)"],
    ["20 to 35 s", "Typical 10-minute brand-new video (~2 to 3 min for 2-hour videos)"],
    ["Up to 3 hours", "Maximum video length. YouTube Shorts are excluded."],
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
          Measured across 200 pre-2022 spoken YouTube transcripts. Private, age-restricted, or under-50-word videos
          return a clear error and never count toward your limit. <a href="/benchmarks/">View all benchmarks</a> or{" "}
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
          aria-describedby={status === "error" ? "heimdall-waitlist-note" : undefined}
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
      {status === "error" && (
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
      )}
    </div>
  );
}

export function PricingPage() {
  const currency = useSyncExternalStore<Currency>(subscribeNoop, getVisitorCurrency, () => "usd");
  const money = CURRENCY_META[currency];

  return (
    <SiteLayout route="pricing">
      <div className="pricing-page">
        <PageHero
          title="Free local text detection, with optional YouTube video checks"
          plate={<BayerPlate plate="measure" />}
        />

        <section className="tiers-strip" aria-label="Plans">
          <div className="container tiers">
            <section className="tier-card tier-card--live" aria-labelledby="tier-free">
              <div className="tier-head">
                <h2 id="tier-free">Turing Eyes</h2>
              </div>
              <p className="tier-price">
                {money.zero} <span>forever</span>
              </p>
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
              <ul>
                <li>Adds AI detection for YouTube videos (200 new videos a month)</li>
                <li>Timestamped transcript and timeline for videos with at least 50 spoken words</li>
                <li>Cached videos and failed scans stay free and never count toward your limit</li>
                <li>Includes a 7-day trial for up to 40 new videos with a payment card</li>
                <li>More features coming soon</li>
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
