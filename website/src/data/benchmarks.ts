/**
 * Every benchmark number on the site lives here. The benchmarks page, the homepage
 * preview and the Pangram comparison all read from this file. `public/llms.txt` and
 * `public/llms-full.txt` are static copies, so update them when a number changes.
 *
 * To add a detector, add one entry to DETECTORS and one row object to each suite it
 * was tested on. No component needs to change.
 */

export const MODEL_REPOS = {
  te4b: "https://huggingface.co/Microck/turing-4b",
  te4bInt4: "https://huggingface.co/Microck/turing-4b-int4",
  te9b: "https://huggingface.co/Microck/turing-9b",
  /** Legacy Mesmer 4B. Extension versions up to 0.2.9 download these weights (HF redirects from Microck/turing-eyes-int4). */
  legacyMesmer4b: "https://huggingface.co/Microck/turing-eyes-mesmer-legacy-int4",
} as const;

export const ROADMAP_URL = "https://github.com/Microck/turing-eyes/issues";

/** Stays true while v0.2.9 installs remain in the wild. */
export const LEGACY_WEIGHTS_NOTE =
  "Extension versions up to 0.2.9 download the archived Mesmer-based 4B (Microck/turing-eyes-mesmer-legacy-int4), also licensed CC BY-NC-SA 4.0.";

/** Kept as text so that 0.10 and 99.999 print with the precision they were measured at. */
export type Percent = `${number}`;

export interface Source {
  label: string;
  url: string;
}

const SOURCES = {
  epoch: { label: "Epoch AI data", url: "https://github.com/jaeholee-brown/ai-text-detectors" },
  gptzeroPaper: { label: "GPTZero paper", url: "https://arxiv.org/abs/2602.13042" },
  gptzeroLaunch: { label: "GPTZero launch page", url: "https://gptzero.me/research/gptzero-5" },
  pangram4: { label: "Pangram 4 report", url: "https://arxiv.org/abs/2607.27183" },
  pangram41: {
    label: "Pangram 4.1 model card",
    url: "https://www.pangram.com/research/model-card/pangram-4-1",
  },
  smaug35b: {
    label: "Smaug 35B model card",
    url: "https://huggingface.co/abacusai/Smaug-AI-Text-Detector-35B-A3B",
  },
  smaugE4b: {
    label: "Smaug E4B model card",
    url: "https://huggingface.co/abacusai/Smaug-AI-Text-Detector-E4B",
  },
  vibeflow: { label: "VibeFlow model card", url: "https://huggingface.co/vibeflowai/ai-slop" },
  ecoslop: {
    label: "Matched eval · EcoSlop-9B card",
    url: "https://huggingface.co/ecogpt/dualdet-v3-9b",
  },
  voi4b: {
    label: "Matched eval · Voi-Slop-4B card",
    url: "https://huggingface.co/VoightKampffLabs/voi-slop-detect-4B",
  },
  meld: {
    label: "Matched eval · MELD 1B card",
    url: "https://huggingface.co/odeveloper/meld",
  },
  mesmer4b: {
    label: "Mesmer 4B model card",
    url: "https://huggingface.co/mesmertech/mesmer-ai-detector-4b",
  },
  mesmer9b: {
    label: "Mesmer 9B model card",
    url: "https://huggingface.co/mesmertech/mesmer-ai-detector-9b",
  },
  humanizerBench: { label: "HumanizerBench", url: "https://humanizerbench.com/detectors" },
  otdHeldout: {
    label: "Open Text Detector heldout",
    url: "https://huggingface.co/datasets/woog/open-text-detector-heldout",
  },
} satisfies Record<string, Source>;

export interface Detector {
  name: string;
  detail: string;
  /** Set on Turing models only. Links the name and highlights the row. */
  repo?: string;
}

export const DETECTORS = {
  te4b: { name: "Turing 4B", detail: "Browser · CC BY-NC-SA 4.0", repo: MODEL_REPOS.te4bInt4 },
  te9b: { name: "Turing 9B", detail: "Server · CC BY-NC-SA 4.0", repo: MODEL_REPOS.te9b },
  smaug35b: { name: "Smaug-35B-A3B", detail: "Open · Apache-2.0" },
  smaugE4b: { name: "Smaug-E4B", detail: "Open · Apache-2.0" },
  ecoslop: { name: "EcoSlop-9B", detail: "Open · EcoGPT Attr. (official)" },
  ecoslopPg41: { name: "EcoSlop-9B", detail: "Open · EcoGPT Attr. (pg41 head)" },
  voi4b: { name: "Voi-Slop-4B", detail: "Open · Apache-2.0" },
  vibeflow: { name: "VibeFlow ai-slop 4B", detail: "Open · Apache-2.0" },
  meld: { name: "MELD 1B", detail: "Open · MIT" },
  mesmer9b: { name: "Mesmer 9B", detail: "Legacy · CC BY-NC-SA 4.0" },
  mesmer4b: { name: "Mesmer 4B", detail: "Legacy · CC BY-NC-SA 4.0" },
  pangram: { name: "Pangram", detail: "Closed" },
  gptzero: { name: "GPTZero", detail: "Closed" },
  originality: { name: "Originality.ai", detail: "Closed" },
  zerogpt: { name: "ZeroGPT", detail: "Closed" },
  copyleaks: { name: "Copyleaks", detail: "Closed" },
  winston: { name: "Winston AI", detail: "Closed" },
} satisfies Record<string, Detector>;

export type DetectorId = keyof typeof DETECTORS;

export interface Metric {
  label: string;
  /** Draws a bar on a scale from 0 to this percentage. Leave it out when bars would all look full. */
  barMax?: number;
}

export interface Row {
  detector: DetectorId;
  /** Version tested, when a product has more than one in these tables. */
  version?: string;
  /** One value per suite metric, in order. null means nobody has published it. */
  values: (Percent | null)[];
  /** The compressed build. `sample` is set when it ran on fewer texts. */
  quantized?: { format: "INT4" | "INT8"; values: (Percent | null)[]; sample?: string };
  /** Set when this row used different texts from the rest of the suite. */
  sample?: string;
  /** Where the number was published, or model card link for matched local runs. */
  source?: Source;
}

export interface Suite {
  id: string;
  name: string;
  /** One sentence on what the test measures, for readers who do not work in ML. */
  measures: string;
  sample: string;
  metrics: Metric[];
  rows: Row[];
  notes?: { text: string; source?: Source }[];
}

export interface Category {
  /** Also the URL hash that opens the tab. */
  id: string;
  tab: string;
  title: string;
  finding: string;
  suites: Suite[];
}

const FLAGGED = "Human texts flagged";
const CAUGHT_AT_1 = "Caught at 1% false flags";

export const CATEGORIES: Category[] = [
  {
    id: "imitation",
    tab: "Style imitation",
    title: "AI writing that copies a real author",
    finding:
      "Both Turing models miss 4 of 594 AI passages (0.67%), and Turing 9B flags none of the 495 human passages. EcoSlop-9B catches one more passage in its default mode (3 missed), at the cost of flagging 19 human passages (3.84%); its quieter pg41 head ties Turing at 0.67% missed while still flagging 3 humans.",
    suites: [
      {
        id: "epoch",
        name: "Epoch AI",
        measures:
          "Frontier models write passages from a basic prompt or in the style of a published author, and the detector has to tell them from writing by the real authors.",
        sample: "594 AI passages and 495 human passages",
        metrics: [{ label: "AI passages missed", barMax: 5 }, { label: FLAGGED }],
        rows: [
          { detector: "te9b", values: ["0.67", "0.00"], quantized: { format: "INT8", values: ["0.67", "0.00"] } },
          { detector: "te4b", values: ["0.67", "0.40"], quantized: { format: "INT4", values: ["0.67", "0.61"] } },
          { detector: "ecoslop", values: ["0.51", "3.84"], source: SOURCES.ecoslop },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["0.67", "0.61"], source: SOURCES.ecoslop },
          { detector: "smaug35b", values: ["1.18", "0.00"], source: SOURCES.smaug35b },
          { detector: "gptzero", version: "5.0b", values: ["1.18", "0.20"], source: SOURCES.gptzeroPaper },
          { detector: "smaugE4b", values: ["1.68", "0.00"], source: SOURCES.smaugE4b },
          { detector: "pangram", version: "4", values: ["2.86", "0.00"], source: SOURCES.pangram4 },
          { detector: "mesmer9b", values: ["4.04", "0.61"], source: SOURCES.mesmer9b },
          { detector: "mesmer4b", values: ["4.21", "0.81"], source: SOURCES.mesmer4b },
          { detector: "voi4b", values: ["9.26", "0.20"], source: SOURCES.voi4b },
          { detector: "meld", values: ["17.00", "1.62"], source: SOURCES.meld },
        ],
        notes: [
          {
            text: "Only a clear AI verdict counts as a catch, so a mixed verdict is a miss (Voi-Slop-4B misses 3.70% if mixed scores above its 0.385 flag cutoff are counted). AUROC is 99.993% for Turing 9B in both formats, and 99.88% at full precision or 99.90% in INT4 for Turing 4B.",
          },
          {
            text: "GPTZero's launch page lists 590 of 594 passages caught for version 5.0, which would tie with Turing. The table uses the rates from its paper.",
            source: SOURCES.gptzeroLaunch,
          },
        ],
      },
      {
        id: "epoch-imitation-only",
        name: "Epoch AI, imitation passages only",
        measures:
          "This is the harder half of the same test, limited to passages where the model was shown five real pieces and asked to copy the author.",
        sample: "297 AI passages and 495 human passages",
        metrics: [{ label: "AI passages missed", barMax: 20 }, { label: FLAGGED }],
        rows: [
          { detector: "te9b", values: ["1.35", "0.00"], quantized: { format: "INT8", values: ["1.35", "0.00"] } },
          { detector: "te4b", values: ["1.35", "0.40"], quantized: { format: "INT4", values: ["1.35", "0.61"] } },
          { detector: "ecoslop", values: ["1.01", "3.84"], source: SOURCES.ecoslop },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["1.35", "0.61"], source: SOURCES.ecoslop },
          { detector: "gptzero", version: "(May 2026)", values: ["10.77", "0.00"], source: SOURCES.epoch },
          { detector: "originality", values: ["17.85", "3.84"], source: SOURCES.epoch },
          { detector: "voi4b", values: ["18.18", "0.20"], source: SOURCES.voi4b },
          { detector: "meld", values: ["28.62", "1.62"], source: SOURCES.meld },
        ],
        notes: [
          {
            text: "Do not compare these rates with the table above, which also counts 297 easier passages written from a basic prompt. All four Turing builds miss 0 of 297 (0.00%) of the basic-prompt passages. Counting assisted verdicts as catches lowers Turing 9B and 4B INT4 misses to 1.01% (3 of 297), and Voi-Slop-4B misses to 7.41% (22 of 297) at its 0.385 cutoff.",
          },
        ],
      },
    ],
  },
  {
    id: "false-flags",
    tab: "False flags",
    title: "Human writing flagged by mistake",
    finding:
      "Neither Turing model (at full precision, INT8, or browser INT4) flagged a single essay by an English learner across 91 TOEFL essays and 6,482 ELLIPSE essays, or any of the 1,828 UChicago human texts of 50+ words. Across 132,617 pre-2022 web pages, Turing 9B flags 0.013% and Turing 4B flags 0.084% (0.089% in browser INT4). On spoken YouTube transcripts, Turing flags 1 in 200 (0.50%), compared with 10.50% for EcoSlop-9B default and 15.50% for MELD 1B.",
    suites: [
      {
        id: "fineweb",
        name: "FineWeb",
        measures: "Ordinary web pages from before modern AI writing (14 crawls spanning 2015-2021) show how often a detector accuses a person by mistake.",
        sample: "132,617 human web pages",
        metrics: [{ label: "Pages flagged", barMax: 0.1 }],
        rows: [
          { detector: "smaug35b", values: ["0.004"], source: SOURCES.smaug35b },
          { detector: "pangram", version: "4.1", values: ["0.009"], sample: "private sample of 781,981 pages", source: SOURCES.pangram41 },
          { detector: "smaugE4b", values: ["0.010"], source: SOURCES.smaugE4b },
          { detector: "te9b", values: ["0.013"], quantized: { format: "INT8", values: ["0.00"], sample: "16,578 stratified pages" } },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["0.00"], sample: "1,000 pages", source: SOURCES.ecoslop },
          { detector: "vibeflow", values: ["0.078"], sample: "18,000 pages", source: SOURCES.vibeflow },
          { detector: "te4b", values: ["0.084"], quantized: { format: "INT4", values: ["0.089"] } },
          { detector: "voi4b", values: ["0.40"], sample: "1,000 pages", source: SOURCES.voi4b },
          { detector: "meld", values: ["1.20"], sample: "1,000 pages", source: SOURCES.meld },
          { detector: "ecoslop", values: ["1.40"], sample: "1,000 pages", source: SOURCES.ecoslop },
        ],
        notes: [
          { text: "Turing 9B BF16 flags 17 of 132,617 pages (0.013%), Turing 4B BF16 flags 111 (0.084%), and Turing 4B INT4 flags 118 (0.089%, 99.95% verdict agreement with BF16). On the stratified 16,578-page slice across all 14 crawls, Turing 9B flags 0 of 16,578 (0.00%) in both BF16 and INT8 with 100.00% verdict agreement. On the separate 18,000-page heldout crawl, Turing 9B flags 0.011% and Turing 4B flags 0.089%." },
        ],
      },
      {
        id: "toefl",
        name: "TOEFL essays",
        measures: "Essays by people who learned English as a second language test whether a detector is unfair to them.",
        sample: "91 human essays",
        metrics: [{ label: "Essays flagged", barMax: 5 }],
        rows: [
          { detector: "te9b", values: ["0.00"], quantized: { format: "INT8", values: ["0.00"] } },
          { detector: "te4b", values: ["0.00"], quantized: { format: "INT4", values: ["0.00"] } },
          { detector: "smaug35b", values: ["0.00"], source: SOURCES.smaug35b },
          { detector: "pangram", version: "4.1", values: ["0.00"], source: SOURCES.pangram41 },
          { detector: "gptzero", version: "5.0b", values: ["0.00"], source: SOURCES.gptzeroPaper },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["0.00"], source: SOURCES.ecoslop },
          { detector: "voi4b", values: ["0.00"], source: SOURCES.voi4b },
          { detector: "mesmer9b", values: ["1.10"], source: SOURCES.mesmer9b },
          { detector: "ecoslop", values: ["3.30"], source: SOURCES.ecoslop },
          { detector: "vibeflow", values: ["3.30"], source: SOURCES.vibeflow },
          { detector: "mesmer4b", values: ["4.40"], source: SOURCES.mesmer4b },
          { detector: "meld", values: ["42.86"], source: SOURCES.meld },
        ],
        notes: [{ text: "With 91 essays, a single mistake is worth 1.1 percentage points." }],
      },
      {
        id: "ellipse",
        name: "ELLIPSE essays",
        measures: "School essays by English learners repeat the fairness test on a much larger set.",
        sample: "6,482 human essays",
        metrics: [{ label: "Essays flagged", barMax: 5 }],
        rows: [
          { detector: "te9b", values: ["0.00"], quantized: { format: "INT8", values: ["0.00"] } },
          { detector: "te4b", values: ["0.00"], quantized: { format: "INT4", values: ["0.00"] } },
          { detector: "pangram", version: "4", values: ["0.00"], sample: "3,899 essays", source: SOURCES.pangram4 },
          { detector: "gptzero", version: "5.0b", values: ["0.00"], sample: "5,107 essays of 300 words or more", source: SOURCES.gptzeroPaper },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["0.00"], sample: "320 essays", source: SOURCES.ecoslop },
          { detector: "voi4b", values: ["0.00"], sample: "320 essays", source: SOURCES.voi4b },
          { detector: "meld", values: ["0.00"], sample: "320 essays", source: SOURCES.meld },
          { detector: "ecoslop", values: ["0.31"], sample: "320 essays", source: SOURCES.ecoslop },
          { detector: "vibeflow", values: ["0.69"], sample: "3,909 essays", source: SOURCES.vibeflow },
        ],
      },
      {
        id: "uchicago-human",
        name: "UChicago human texts",
        measures: "Human writing from a University of Chicago study of commercial detectors checks for mistakes across several kinds of text.",
        sample: "1,828 human texts of 50 words or more",
        metrics: [{ label: "Texts flagged", barMax: 5 }],
        rows: [
          { detector: "te9b", values: ["0.00"], quantized: { format: "INT8", values: ["0.00"] } },
          { detector: "te4b", values: ["0.00"], quantized: { format: "INT4", values: ["0.00"] } },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["0.05"], sample: "1,962 texts (matched slice)", source: SOURCES.ecoslop },
          { detector: "ecoslop", values: ["0.25"], sample: "1,962 texts (matched slice)", source: SOURCES.ecoslop },
          { detector: "voi4b", values: ["0.46"], sample: "1,962 texts (matched slice)", source: SOURCES.voi4b },
          { detector: "meld", values: ["1.63"], sample: "1,962 texts (matched slice)", source: SOURCES.meld },
        ],
        notes: [
          {
            text: "Including shorter snippets under 50 words (1,992 texts total), Turing 9B BF16, 9B INT8, and 4B BF16 still flag 0.00% (0 of 1,992), and Turing 4B INT4 flags 1 short snippet (0.05%). On the 1,962-text matched slice, all four Turing builds flag 0.00%.",
          },
        ],
      },
      {
        id: "otd-scientific",
        name: "Open Text Detector (OTD) scientific writing",
        measures: "Pre-2021 scientific papers from the Open Text Detector heldout set are formal and formulaic, making them easy to mistake for AI.",
        sample: "500 human texts (Turing rows at fixed 0.99 score cutoff; rival rows at each model's default cutoff)",
        metrics: [{ label: "Texts flagged", barMax: 5 }],
        rows: [
          { detector: "voi4b", values: ["0.00"], source: SOURCES.voi4b },
          { detector: "te9b", values: ["0.40"], quantized: { format: "INT8", values: ["0.60"] } },
          { detector: "te4b", values: ["0.80"], quantized: { format: "INT4", values: ["1.00"] } },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["1.20"], source: SOURCES.ecoslop },
          { detector: "ecoslop", values: ["3.00"], source: SOURCES.ecoslop },
          { detector: "meld", values: ["3.40"], source: SOURCES.meld },
        ],
        notes: [
          {
            text: "With its calibrated decision rule instead of the fixed 0.99 cutoff, Turing 9B flags 0.00% (0 of 500) of these texts.",
            source: SOURCES.otdHeldout,
          },
        ],
      },
      {
        id: "youtube",
        name: "YouTube transcripts",
        measures: "Transcripts of videos from before 2022 test speech, which reads very differently from edited writing.",
        sample: "200 human transcripts",
        metrics: [{ label: "Transcripts flagged", barMax: 5 }],
        rows: [
          { detector: "te9b", values: ["0.50"], quantized: { format: "INT8", values: ["0.50"] } },
          { detector: "te4b", values: ["0.50"], quantized: { format: "INT4", values: ["0.50"] } },
          { detector: "voi4b", values: ["0.50"], source: SOURCES.voi4b },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["1.00"], source: SOURCES.ecoslop },
          { detector: "ecoslop", values: ["10.50"], source: SOURCES.ecoslop },
          { detector: "meld", values: ["15.50"], source: SOURCES.meld },
        ],
      },
    ],
  },
  {
    id: "robustness",
    tab: "Frontier and robustness",
    title: "New models, many domains and rewritten text",
    finding:
      "Turing 9B leads AnagramBench (99.05% across 33,361 texts, 99.09% on the 1,500-text matched slice) and even Turing 4B INT4 (98.72%) beats 9B EcoSlop (98.39%-98.47%) while also pinpointing AI sentences. On unedited frontier AI (7,308 UChicago texts of 50+ words), all four Turing builds hit 100.00% AUROC and 100.00% caught at 1% false flags. Rewritten text is harder: across the full 7,635 UChicago StealthGPT texts, Turing catches 85.7%-86.0% at 1% false flags (82.4% in browser INT4), while Pangram 4, GPTZero 5.0b, and Pangram-distilled EcoSlop-9B reach 95.8%-98.9%.",
    suites: [
      {
        id: "anagram",
        name: "AnagramBench dev",
        measures: "A broad public test mixes human, AI and partly AI text, and also asks which individual sentences are AI.",
        sample: "33,361 texts",
        metrics: [{ label: "AUROC" }, { label: FLAGGED }, { label: "Sentence F1" }],
        rows: [
          { detector: "te9b", values: ["99.05", "0.26", "61.52"], quantized: { format: "INT8", values: ["99.09", "0.34", "62.19"], sample: "1,500 texts" } },
          { detector: "te4b", values: ["98.99", "0.40", "63.83"], quantized: { format: "INT4", values: ["98.72", "0.59", "63.75"], sample: "1,500 texts" } },
          { detector: "voi4b", values: ["99.08", "0.51", null], sample: "1,500 texts", source: SOURCES.voi4b },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["98.47", "0.25", null], sample: "1,500 texts", source: SOURCES.ecoslop },
          { detector: "ecoslop", values: ["98.39", "0.85", null], sample: "1,500 texts", source: SOURCES.ecoslop },
          { detector: "meld", values: ["87.32", "9.93", null], sample: "1,500 texts", source: SOURCES.meld },
        ],
        notes: [
          {
            text: "On the same 1,500 texts, Turing 4B scores 98.81% at full precision and 98.72% in INT4, and Turing 9B scores 99.08% at full precision and 99.09% in INT8. EcoSlop-9B, Voi-Slop-4B, and MELD 1B do not output sentence-level scores.",
          },
        ],
      },
      {
        id: "raid",
        name: "RAID-10k",
        measures: "Text from many generators and topics, some of it altered on purpose, shows whether a detector holds up when someone tries to fool it.",
        sample: "1,536 texts",
        metrics: [{ label: "AUROC" }, { label: CAUGHT_AT_1 }],
        rows: [
          { detector: "te9b", values: ["99.04", "91.80"] },
          { detector: "te4b", values: ["98.54", "91.80"] },
        ],
        notes: [{ text: "At its own cutoff, Turing 9B flags none of the human texts in this set." }],
      },
      {
        id: "detectrl",
        name: "DetectRL",
        measures: "Real-world tasks cover different domains, generators and rewriting attacks, and the score is the average over all of them.",
        sample: "48 tasks in 52 files",
        metrics: [{ label: "Average AUROC" }],
        rows: [
          { detector: "te9b", values: ["96.98"] },
          { detector: "te4b", values: ["96.77"] },
        ],
      },
      {
        id: "uchicago-frontier",
        name: "UChicago frontier AI",
        measures: "Unedited text from four leading AI models (Claude Opus 4, Claude Sonnet 4, Gemini 2.0 Flash, GPT-4.1) is the baseline case, and a good detector should catch nearly all of it.",
        sample: "7,308 AI texts of 50 words or more",
        metrics: [{ label: "AUROC" }, { label: CAUGHT_AT_1 }],
        rows: [
          { detector: "te9b", values: ["100.00", "100.00"], quantized: { format: "INT8", values: ["100.00", "100.00"] } },
          { detector: "te4b", values: ["100.00", "100.00"], quantized: { format: "INT4", values: ["100.00", "100.00"] } },
          { detector: "ecoslop", values: ["99.999", "100.00"], sample: "1,960 texts (matched slice)", source: SOURCES.ecoslop },
          { detector: "voi4b", values: ["99.981", "100.00"], sample: "1,960 texts (matched slice)", source: SOURCES.voi4b },
          { detector: "meld", values: ["99.818", "97.35"], sample: "1,960 texts (matched slice)", source: SOURCES.meld },
        ],
        notes: [
          {
            text: "Including shorter snippets under 50 words (7,966 AI texts total), all four Turing builds score 99.993%-99.994% AUROC and catch 99.85%-99.87% at 1% false flags.",
          },
        ],
      },
      {
        id: "uchicago-stealthgpt",
        name: "UChicago StealthGPT",
        measures: "The same four frontier models' outputs are passed through StealthGPT, a tool that rewrites AI text to avoid detection.",
        sample: "7,635 rewritten AI texts of 50 words or more",
        metrics: [{ label: "AUROC" }, { label: CAUGHT_AT_1, barMax: 100 }],
        rows: [
          { detector: "pangram", version: "4", values: [null, "98.93"], source: SOURCES.gptzeroPaper },
          { detector: "gptzero", version: "5.0b", values: [null, "95.99"], source: SOURCES.gptzeroPaper },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["99.53", "95.93"], sample: "1,990 texts (matched slice)", source: SOURCES.ecoslop },
          { detector: "ecoslop", values: ["99.53", "95.83"], sample: "1,990 texts (matched slice)", source: SOURCES.ecoslop },
          { detector: "te4b", values: ["99.18", "86.00"], quantized: { format: "INT4", values: ["98.79", "82.36"] } },
          { detector: "te9b", values: ["99.21", "85.70"], quantized: { format: "INT8", values: ["99.19", "85.24"] } },
          { detector: "vibeflow", values: [null, "71.94"], sample: "at its default cutoff", source: SOURCES.vibeflow },
          { detector: "meld", values: ["96.32", "40.90"], sample: "1,990 texts (matched slice)", source: SOURCES.meld },
          { detector: "voi4b", values: ["97.22", "36.88"], sample: "1,990 texts (matched slice)", source: SOURCES.voi4b },
        ],
        notes: [
          {
            text: "Full parity with Pangram 4, GPTZero 5.0b, and VibeFlow on all 7,635 StealthGPT texts of 50+ words across all four generators. Including shorter rewrites under 50 words (7,966 total), Turing 9B catches 85.04% (84.58% INT8) and Turing 4B catches 84.47% (79.37% INT4) at 1% false flags.",
          },
        ],
      },
      {
        id: "otd-fable",
        name: "Open Text Detector (OTD) Fable humanizer",
        measures: "AI passages from the Open Text Detector heldout set rewritten through an alternative humanizer, checking that recall is not specific to StealthGPT.",
        sample: "400 texts",
        metrics: [{ label: "AUROC" }],
        rows: [
          { detector: "ecoslop", values: ["96.94"], source: SOURCES.ecoslop },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["96.63"], source: SOURCES.ecoslop },
          { detector: "te9b", values: ["95.42"], quantized: { format: "INT8", values: ["95.42"] } },
          { detector: "te4b", values: ["91.00"], quantized: { format: "INT4", values: ["89.71"] } },
          { detector: "meld", values: ["81.73"], source: SOURCES.meld },
          { detector: "voi4b", values: ["71.48"], source: SOURCES.voi4b },
        ],
        notes: [{ text: "Source split from the Open Text Detector heldout evaluation corpus.", source: SOURCES.otdHeldout }],
      },
    ],
  },
  {
    id: "humanizers",
    tab: "Paid humanizers",
    title: "Text rewritten by paid humanizers",
    finding:
      "This is the weakest area for Turing v1. It catches all 30 original AI texts, but only 37% to 40% of the 500 commercial humanizer rewrites at full precision. Commercial detectors and Pangram-distilled EcoSlop-9B (68.4%) catch more, while MELD 1B (22.4%), Copyleaks (7.4%), Winston AI (3.2%), and Voi-Slop-4B (2.2%) catch less.",
    suites: [
      {
        id: "humanizerbench",
        name: "HumanizerBench, December 2026",
        measures: "Seventeen commercial humanizers rewrite the same 30 AI texts, and each detector tries to spot the results.",
        sample: "500 rewritten texts, including 30 from StealthGPT",
        metrics: [{ label: "All rewrites caught", barMax: 100 }, { label: "StealthGPT caught" }],
        rows: [
          { detector: "zerogpt", values: ["96.2", "100.0"], source: SOURCES.humanizerBench },
          { detector: "originality", values: ["75.6", "70.0"], source: SOURCES.humanizerBench },
          { detector: "ecoslop", values: ["68.4", null], source: SOURCES.ecoslop },
          { detector: "pangram", version: "4.1", values: ["67.0", "20.0"], source: SOURCES.humanizerBench },
          { detector: "ecoslopPg41", version: "(pg41)", values: ["65.4", null], source: SOURCES.ecoslop },
          { detector: "gptzero", version: "5.0b", values: ["58.0", "56.7"], source: SOURCES.humanizerBench },
          { detector: "te9b", values: ["40.0", "23.3"], quantized: { format: "INT8", values: ["39.4", null] } },
          { detector: "te4b", values: ["37.0", "26.7"], quantized: { format: "INT4", values: ["35.4", null] } },
          { detector: "meld", values: ["22.4", null], source: SOURCES.meld },
          { detector: "copyleaks", values: ["7.4", "10.0"], source: SOURCES.humanizerBench },
          { detector: "winston", values: ["3.2", "13.3"], source: SOURCES.humanizerBench },
          { detector: "voi4b", values: ["2.2", null], source: SOURCES.voi4b },
        ],
        notes: [
          {
            text: "On StealthGPT, Turing 4B caught 8 of 30 texts and Turing 9B caught 7, compared with 6 for Pangram 4.1. That is too few to call a lead, and Pangram 4 is well ahead on the larger UChicago StealthGPT set.",
          },
          {
            text: "This test contains no human writing, so a high catch rate does not show whether a detector also flags people. ZeroGPT went from 17.3% in November to 96.2% in December, and EcoSlop-9B's default mode flags 10.50% of pre-2022 YouTube transcripts and 3.84% of Epoch human passages.",
          },
          {
            text: "A rewrite counts as caught at a score of 0.50 or higher (MELD 1B uses its official flagged threshold; at p >= 0.50 it flags 37.0% alongside a 42.86% TOEFL false-flag rate). All 30 originals score 0.95 or higher on Turing. HumanizerBench is run by WriteHuman, which sells one of the humanizers in the test.",
          },
        ],
      },
    ],
  },
];

/** Facts about the compressed builds. The parity table itself is derived from CATEGORIES. */
export const QUANTIZATION = {
  id: "quantization",
  tab: "Quantization",
  title: "Full precision compared with INT4 and INT8",
  finding:
    "Compressing the models costs little on most tests. Across all 132,617 FineWeb pages, the INT4 browser build agrees with BF16 on 99.95% of pages (0.089% vs 0.084% flagged), and across all 6,482 ELLIPSE essays both quantized builds flag 0.00%. Its largest loss is on the full 7,635-text StealthGPT set, where INT4 catches 82.36% instead of 86.00%.",
  notes: [
    "Across 132,617 FineWeb pages, INT4 moves Turing 4B's raw score by 0.133 logits on average (0.175 logits across the 13,090-doc matched suite).",
    "Across 16,578 stratified FineWeb pages, INT8 agrees with Turing 9B BF16 on 100.00% of verdicts (0.021 mean logit drift; 0.028 across 19,402 matched docs). It holds 9.01 GB of GPU memory at rest and 10.14 GB at peak.",
    "Where the compressed build ran on fewer texts (AnagramBench dev and Turing 9B INT8 FineWeb), the table gives that number. Every other parity row is like-for-like.",
  ],
} as const;

export const SUITES = CATEGORIES.flatMap((category) => category.suites);

export function findRow(suiteId: string, detector: DetectorId): Row | undefined {
  return SUITES.find((suite) => suite.id === suiteId)?.rows.find((row) => row.detector === detector);
}

/** The short list used on the homepage and the Pangram comparison. `metric` is an index into the suite. */
export const HIGHLIGHTS: { label: string; detail: string; suite: string; metric: number }[] = [
  { label: "Style imitation missed", detail: "Epoch AI, lower is better", suite: "epoch", metric: 0 },
  { label: "Human web pages flagged", detail: "FineWeb, lower is better", suite: "fineweb", metric: 0 },
  { label: "Learner essays flagged", detail: "TOEFL, lower is better", suite: "toefl", metric: 0 },
  { label: "StealthGPT rewrites caught", detail: "UChicago at 1% false flags, higher is better", suite: "uchicago-stealthgpt", metric: 1 },
  { label: "Paid humanizer rewrites caught", detail: "HumanizerBench, higher is better", suite: "humanizerbench", metric: 0 },
];
