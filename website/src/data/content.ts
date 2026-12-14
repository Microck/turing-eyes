export type Category = "ai" | "assisted" | "human";
export type ScoringMode = "custom" | "automatic";
export type BadgeStyle = "crt" | "classic";
export type BadgeOutline = "dither" | "plain" | "none";
export type PlatformId =
  | "x"
  | "linkedin"
  | "reddit"
  | "bluesky"
  | "threads"
  | "hn"
  | "substack"
  | "github"
  | "medium"
  | "youtube"
  | "quora";

/**
 * Central release links. Swap store URLs to the published listing IDs once live.
 */
export const SITE_LINKS = {
  chrome: "https://chromewebstore.google.com/detail/turing-eyes/npokhclheibgaabmcbcgpiaaibbhodpj",
  firefox: "https://github.com/Microck/turing-eyes#firefox",
  github: "https://github.com/Microck/turing-eyes",
} as const;

export interface PostScores {
  ai: number;
  assisted: number;
  human: number;
}

export interface CategoryBadgeSettings {
  visible: boolean;
  label: string;
  showScore: boolean;
  opacity: number;
  fillTint: number;
}

export interface BadgePreferences {
  style: BadgeStyle;
  outline: BadgeOutline;
  rightClickEnabled: boolean;
  categories: Record<Category, CategoryBadgeSettings>;
}

export const DEFAULT_BADGE_PREFS: BadgePreferences = {
  style: "crt",
  outline: "dither",
  rightClickEnabled: false,
  categories: {
    ai: {
      visible: true,
      label: "AI",
      showScore: false,
      opacity: 100,
      fillTint: 11,
    },
    assisted: {
      visible: true,
      label: "Assisted",
      showScore: false,
      opacity: 100,
      fillTint: 11,
    },
    human: {
      visible: true,
      label: "Human",
      showScore: false,
      opacity: 88,
      fillTint: 10,
    },
  },
};

export interface PlatformInfo {
  id: PlatformId;
  name: string;
  defaultEnabled: boolean;
}

export const SUPPORTED_PLATFORMS: PlatformInfo[] = [
  { id: "x", name: "X", defaultEnabled: true },
  { id: "linkedin", name: "LinkedIn", defaultEnabled: true },
  { id: "reddit", name: "Reddit", defaultEnabled: true },
  { id: "bluesky", name: "Bluesky", defaultEnabled: true },
  { id: "threads", name: "Threads", defaultEnabled: true },
  { id: "hn", name: "Hacker News", defaultEnabled: true },
  { id: "substack", name: "Substack", defaultEnabled: true },
  { id: "github", name: "GitHub", defaultEnabled: true },
  { id: "medium", name: "Medium", defaultEnabled: true },
  { id: "youtube", name: "YouTube", defaultEnabled: true },
  { id: "quora", name: "Quora", defaultEnabled: true },
];

export const BREAKDOWN_WARNING =
  "No detector can prove who wrote a text. Never use a result as the only evidence against anyone.";

export function previewScore(category: Category, mode: ScoringMode) {
  if (category === "human") return mode === "automatic" ? 92 : 8;
  return category === "ai" ? 94 : 73;
}

export const AUTO_CUTOFF = 60.84;

export function classifyScores(scores: PostScores, mode: ScoringMode, cutoff: number) {
  const { ai, assisted, human } = scores;
  const combined = ai + assisted;
  const automatic = mode === "automatic";
  const value = automatic ? ai + assisted / 2 : combined;
  let category: Category = "human";
  if (automatic) {
    if (ai >= assisted && value >= AUTO_CUTOFF) category = "ai";
    else if (100 - human >= 90.7) category = "assisted";
  } else if (combined >= cutoff) {
    category = ai >= assisted ? "ai" : "assisted";
  }
  return {
    category,
    badgeValue: automatic ? scores[category] : combined,
    displayValue: value,
    delta: automatic ? null : combined - cutoff,
    gaugeLabel: automatic ? "AI score" : "Combined AI",
  };
}

export const CATEGORY_META: Record<Category, { name: string; color: string }> = {
  ai: { name: "AI", color: "var(--ai)" },
  assisted: { name: "Assisted", color: "var(--ed)" },
  human: { name: "Human", color: "var(--hu)" },
};

export const HERO_EXAMPLES = {
  xMain: {
    author: "Elena Vance",
    handle: "@elenavance",
    time: "2h",
    avatar: "/avatars/elena.webp",
    text: "Most teams mistake motion for velocity during quarterly planning. When leadership aligns around a three-step operational framework, cross-functional bottlenecks disappear before they compound into missed commitments. Start by auditing recurring standups, document clear ownership across every workstream, and review cycle times every Friday afternoon. Small structural habits quietly reshape how fast an organization delivers without adding headcount.",
    scores: { ai: 62, assisted: 18, human: 20 } as PostScores,
    stats: { replies: "14", reposts: "6", likes: "89", views: "4.2K" },
  },
  xQuote: {
    author: "Priya Nair",
    handle: "@priyanair_dev",
    time: "4h",
    avatar: "/avatars/priya.webp",
    text: "Honestly our Friday reviews got twice as useful the week we stopped making slide decks and pasted raw deploy timelines into a plain text note. Half the blockers we kept debating in planning meetings were just flaky staging runs that took one engineer twenty minutes to trace once we looked at the logs together.",
    scores: { ai: 4, assisted: 9, human: 87 } as PostScores,
  },
  linkedin: {
    author: "David Okafor",
    role: "Director of Platform Operations, Northwind Logistics",
    time: "3h",
    avatar: "/avatars/david.webp",
    paragraphs: [
      "After six months migrating our regional freight dispatch service off a legacy queue, one lesson stood out above the architecture diagrams. The hardest part was never throughput or schema design.",
      "It was getting three warehouse teams to trust automated exception alerts enough to stop maintaining parallel spreadsheets. Once we surfaced clear retry reasons inside their existing terminal screen, manual overrides dropped within two weeks.",
    ],
    scores: { ai: 27, assisted: 66, human: 7 } as PostScores,
    reactions: "148",
    comments: "23 comments",
    reposts: "9 reposts",
  },
  reddit: {
    subreddit: "r/ExperiencedDevs",
    author: "u/meridian_pg",
    time: "4h ago",
    title: "Dropping our Postgres batch insert size from 4k to 500 cut p99 write latency in half",
    body: "We spent two days staring at WAL lock contention graphs on Postgres 15 before someone actually ran pg_stat_activity during a spike instead of guessing from dashboards. Bigger batches looked nicer in our synthetic benchmark, except in production they held relation extension locks long enough to pile up concurrent workers behind every flush. Cutting batch size to 500 looked backwards on paper and fixed p99 immediately.",
    scores: { ai: 3, assisted: 6, human: 91 } as PostScores,
    upvotes: "284",
    comments: "47",
  },
};

export const EXTRA_PLATFORM_EXAMPLES = {
  bluesky: {
    author: "Sara Lindholm",
    handle: "@saralindholm.bsky.social",
    time: "52m",
    avatar: "/avatars/sara.webp",
    text: "Spent the morning proofing our studio's print catalog in OKLCH after noticing our muted sage green kept shifting gray on uncoated stock. Checking lightness gaps before touching chroma saved two test presses. Most color bugs I run into now come from picking hex values on a glossy laptop display and hoping the paper matches.",
    scores: { ai: 5, assisted: 8, human: 87 } as PostScores,
    replies: "19",
    reposts: "31",
    likes: "164",
  },
  threads: {
    author: "omar.khalil",
    time: "1h",
    avatar: "/avatars/omar.webp",
    text: "Unpopular opinion for founders building lean teams in 2026: real leverage comes from designing repeatable decision systems rather than working longer hours. When you document core operating principles, empower autonomous contributors, and eliminate low-value status meetings, your organization compounds momentum every single week without burning out top performers or sacrificing execution speed.",
    scores: { ai: 79, assisted: 14, human: 7 } as PostScores,
    likes: "412",
    replies: "28",
    reposts: "63",
    shares: "19",
  },
  hn: {
    author: "k_alvarez",
    time: "38 minutes ago",
    text: "We hit this exact packet drop pattern after moving our edge nodes to Linux 6.8 last winter. Running pwru during a traffic spike showed conntrack dropping retransmitted SYN packets before they even reached our Go listener. Raising nf_conntrack_buckets and pinning RSS queues to dedicated cores fixed the tail latency without touching application code or rewriting the proxy.",
    scores: { ai: 2, assisted: 5, human: 93 } as PostScores,
  },
  substack: {
    author: "Claire Beaumont",
    publication: "Field Notes on Supply Chains",
    time: "3h",
    avatar: "/avatars/claire.webp",
    title: "Why port congestion indexes lag real container delays by three weeks",
    body: "Public vessel-waiting trackers count ships anchored outside major terminals, yet inland bottlenecks usually begin long before anchorage queues form. When drayage chassis tighten across regional depots, dwell times rise quietly inside yard gates while headline shipping benchmarks still report normal turnaround. By the time index providers publish an alert, freight forwarders have already rerouted two weeks of bookings.",
    scores: { ai: 21, assisted: 53, human: 26 } as PostScores,
    likes: "94",
    comments: "18",
    restacks: "12",
  },
  github: {
    repoOwner: "northwind",
    repoName: "transport-sdk",
    prNumber: "#418",
    author: "m-kovacs",
    role: "Contributor",
    time: "14 minutes ago",
    avatar: "/avatars/martin.webp",
    beforeCode: "This pull request seamlessly enhances resilience across the request pipeline by introducing comprehensive retry orchestration in ",
    code1: "client.ts",
    midCode: " alongside configurable backoff defaults in ",
    code2: "RetryPolicy",
    afterCode: ". These improvements ensure optimal backward compatibility for downstream consumers while elevating observability and error handling across distributed workloads.",
    scores: { ai: 81, assisted: 12, human: 7 } as PostScores,
    thumbsUp: "2",
  },
  medium: {
    author: "Hana Yoshida",
    publication: "Systems Weekly",
    date: "Dec 11",
    readTime: "5 min read",
    avatar: "/avatars/hana.webp",
    title: "Five caching habits that quietly break multi-region read replicas",
    body: "Teams reach for read-through caching as soon as replica lag shows up in weekly incident reviews, yet cache invalidation often magnifies stale reads across regions. When write confirmations return before cross-region replication settles, warming keys from a lagging follower locks outdated payloads into edge memory for the entire TTL window.",
    scores: { ai: 24, assisted: 49, human: 27 } as PostScores,
    claps: "312",
    responses: "14",
  },
  youtube: {
    videoTitle: "How WebGPU compute shaders run quantized models in the browser",
    handle: "@tomas_builds",
    time: "6 hours ago",
    avatar: "/avatars/omar.webp",
    text: "This breakdown delivers tremendous clarity on a technical topic that many developers overlook when building client-side applications. Your step-by-step explanation of memory buffers and shader workgroups makes complex GPU concepts genuinely approachable, highlighting both the practical tradeoffs and the broader potential of running local inference directly inside modern web browsers.",
    scores: { ai: 76, assisted: 16, human: 8 } as PostScores,
    likes: "37",
    repliesCount: "4 replies",
  },
  quora: {
    author: "Priya Nair",
    credential: "Distributed systems engineer (8 years)",
    updated: "Updated Tue",
    avatar: "/avatars/priya.webp",
    question: "Why do SQLite writes occasionally stall when WAL mode is enabled?",
    body: "WAL lets readers run alongside a writer, so people assume checkpoints never block. In practice, a long-running read transaction pins old frames in the WAL file until that reader closes. Once the WAL grows past the auto-checkpoint threshold, subsequent writers spend extra time trying to flush pages back to the main database file and hit busy timeouts unless you bound read durations.",
    scores: { ai: 5, assisted: 7, human: 88 } as PostScores,
    upvotes: "64",
    comments: "11",
    shares: "6",
  },
};

export function getPlatformScores(id: PlatformId): PostScores {
  switch (id) {
    case "x":
      return HERO_EXAMPLES.xMain.scores;
    case "linkedin":
      return HERO_EXAMPLES.linkedin.scores;
    case "reddit":
      return HERO_EXAMPLES.reddit.scores;
    case "bluesky":
      return EXTRA_PLATFORM_EXAMPLES.bluesky.scores;
    case "threads":
      return EXTRA_PLATFORM_EXAMPLES.threads.scores;
    case "hn":
      return EXTRA_PLATFORM_EXAMPLES.hn.scores;
    case "substack":
      return EXTRA_PLATFORM_EXAMPLES.substack.scores;
    case "github":
      return EXTRA_PLATFORM_EXAMPLES.github.scores;
    case "medium":
      return EXTRA_PLATFORM_EXAMPLES.medium.scores;
    case "youtube":
      return EXTRA_PLATFORM_EXAMPLES.youtube.scores;
    case "quora":
      return EXTRA_PLATFORM_EXAMPLES.quora.scores;
  }
}

// 142 illustrative post scores (0..100) across 24 hours.
// Exactly 19 posts score >= 70 (13% of 142 scanned).
export const HISTOGRAM_BUCKETS: number[] = [
  5, 11, 21, 31, 22, 13, 6, 4, 2, 2, 2, 2, 1, 1,
  1, 2, 4, 6, 4, 2,
];

export const SCANNED_SCORES: number[] = HISTOGRAM_BUCKETS.flatMap((count, bucketIdx) => {
  const base = bucketIdx * 5;
  return Array.from({ length: count }, (_, i) => {
    const spread = count > 1 ? Math.floor((i * 4) / (count - 1)) : 2;
    return Math.min(100, base + spread);
  });
});

// 24-hour peak curve values (0..100) sampled across 49 intervals (every 30 minutes).
export const OSCILLOSCOPE_SAMPLES: number[] = [
  16, 15, 14, 17, 26, 42, 62, 76, 84, 82, 71, 56,
  40, 31, 28, 34, 48, 66, 80, 88, 91, 87, 75, 58,
  44, 37, 35, 42, 57, 73, 83, 86, 81, 69, 53, 44,
  41, 49, 63, 77, 85, 89, 85, 76, 65, 56, 48, 42, 36,
];

export interface SelectionSample {
  id: "outreach" | "memo" | "reply";
  label: string;
  sender: string;
  address: string;
  subject: string;
  time: string;
  avatar: string;
  before: string;
  selected: string;
  after: string;
  scores: PostScores;
}

export const SELECTION_SAMPLES: SelectionSample[] = [
  {
    id: "outreach",
    label: "AI outreach",
    sender: "Martin Kovacs",
    address: "martin@scaleops.example",
    subject: "Quick question about your Q4 roadmap",
    time: "10:14 AM",
    avatar: "/avatars/martin.webp",
    before: "Hi there,",
    selected:
      "I hope this note finds you well. In today's rapidly evolving digital landscape, engineering leaders are constantly seeking resilient ways to unlock transformative velocity across distributed workflows. I noticed your team's recent momentum and wanted to share how our unified automation platform empowers modern organizations to streamline operational clarity, foster seamless collaboration, and drive measurable efficiency gains without disrupting existing pipelines.",
    after: "Would Tuesday afternoon work for a quick 15-minute intro?",
    scores: { ai: 84, assisted: 11, human: 5 },
  },
  {
    id: "memo",
    label: "Assisted update",
    sender: "David Okafor",
    address: "david@northwind.example",
    subject: "Warehouse exception alerts rollout",
    time: "10:41 AM",
    avatar: "/avatars/david.webp",
    before: "Team,",
    selected:
      "Following our rollout of automated dispatch retries across the three regional hubs, exception handling is now significantly more predictable for shift supervisors. Rather than maintaining parallel spreadsheets for failed manifests, floor teams can inspect retry reasons inside their existing terminal view and escalate stalled shipments before afternoon departure windows close.",
    after: "Please flag any lingering manifest mismatches in #ops-dispatch.",
    scores: { ai: 30, assisted: 65, human: 5 },
  },
  {
    id: "reply",
    label: "Human reply",
    sender: "Priya Nair",
    address: "priya@northwind.example",
    subject: "Re: Staging queue timeout notes",
    time: "11:02 AM",
    avatar: "/avatars/priya.webp",
    before: "Hey,",
    selected:
      "I reproduced the retry storm on staging twenty minutes ago by choking the worker pool down to two threads. The backoff timer resets to zero whenever the upstream proxy returns a 502 with an empty body, so all four consumers hammer the same shard at once. Patching the status check in worker.ts stopped the loop completely, and I pushed the branch if you want to test it before lunch.",
    after: "Let me know if you see any stray retries in Grafana.",
    scores: { ai: 4, assisted: 7, human: 89 },
  },
];
