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
  rightClickEnabled: true,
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
    author: "Side B",
    handle: "@sidebweekly",
    time: "2h",
    avatar: "/avatars/pigeon.webp",
    text: "A record shop in Leeds just turned its slowest night into a sold out event. The idea is simple. Bring a record you love, play one song and tell the room why you picked it. No DJ, no guest list. Just a few chairs and a reason to stay for one more song.",
    scores: { ai: 62, assisted: 18, human: 20 } as PostScores,
    stats: { replies: "14", reposts: "6", likes: "89", views: "4.2K" },
  },
  xQuote: {
    author: "jo",
    handle: "@jo_on_45",
    time: "4h",
    avatar: "/avatars/terrier.webp",
    text: "dad took his old copy of blue to the record shop last night and got up to tell a room full of strangers how he met my mum. he left out the bit where she went home with his mate so i had to get up and tell them that too",
    scores: { ai: 4, assisted: 9, human: 87 } as PostScores,
  },
  linkedin: {
    author: "Darren Cole",
    role: "General Manager at Calder Street Books",
    time: "3h",
    avatar: "/avatars/david.webp",
    paragraphs: ["In May I put a chair next to the till. A customer had asked if she could sit down while her grandson picked a book. I realised the only seat in the shop was mine.", "We now have six chairs, a coffee pot and a Thursday morning book group. The first meeting had two people. Yesterday I had to borrow chairs from the café next door."],
    scores: { ai: 27, assisted: 66, human: 7 } as PostScores,
    reactions: "148",
    comments: "23 comments",
    reposts: "9 reposts",
  },
  reddit: {
    subreddit: "r/ExperiencedDevs",
    author: "u/leftpadagain",
    time: "4h ago",
    title: "Do you still write code when you’re on call?",
    body: "I’m on call one week out of six. I get maybe two actual pages that week but every question in Slack gets routed to me because my name is at the top of the channel. I’ve had the same PR open since Monday. Is this just how it works at smaller companies?",
    scores: { ai: 3, assisted: 6, human: 91 } as PostScores,
    upvotes: "284",
    comments: "47",
  },
};

export const EXTRA_PLATFORM_EXAMPLES = {
  bluesky: {
    author: "kit 🌱",
    handle: "@pondnoise.bsky.social",
    time: "52m",
    avatar: "/avatars/frog.webp",
    text: "i made a tiny site that plays the sound of the pond by my house when you open it. i was going to cut out the bit where a guy on a bike sneezes but that’s the only way i can tell if it’s on or if i left the window open",
    scores: { ai: 5, assisted: 8, human: 87 } as PostScores,
    replies: "19",
    reposts: "31",
    likes: "164",
  },
  threads: {
    author: "nicoshootsfilm",
    time: "1h",
    avatar: "/avatars/omar.webp",
    text: "If you want to get better at taking photos, try this for a week. Pick one street, one lens and one time of day. Give yourself ten shots each time you go out. By day four you’ll notice the way the light hits a window you’ve walked past a hundred times.",
    scores: { ai: 79, assisted: 14, human: 7 } as PostScores,
    likes: "412",
    replies: "28",
    reposts: "63",
    shares: "19",
  },
  hn: {
    author: "hexchair",
    time: "38 minutes ago",
    text: "I ran a little photo hosting site in college. The thing that finally got me to shut it down was a bill for a single 12 MB GIF. Someone had put it in their forum signature. I still have the email from the guy asking if I could put it back up for the weekend.",
    scores: { ai: 2, assisted: 5, human: 93 } as PostScores,
  },
  substack: {
    author: "Ruth Bell",
    publication: "The Last Bus Home",
    time: "3h",
    avatar: "/avatars/claire.webp",
    title: "The pub that opens at seven in the morning",
    body: "I got to the Crown at 7.15 on a wet Tuesday. Three men in orange jackets were halfway through a game of pool. At the bar, a nurse was trying to order a round of toast for the table. Everyone in the room had just finished work, except me and the woman making the toast.",
    scores: { ai: 21, assisted: 53, human: 26 } as PostScores,
    likes: "94",
    comments: "18",
    restacks: "12",
  },
  github: {
    repoOwner: "soundyard",
    repoName: "player",
    prNumber: "#418",
    author: "milo-wav",
    role: "Contributor",
    time: "14 minutes ago",
    avatar: "/avatars/camp.webp",
    beforeCode: "Thanks for catching this. The player was saving its position after the next track had already started, which explains why the first few seconds kept repeating. I moved the save into ",
    code1: "pause()",
    midCode: " and added a test in ",
    code2: "queue.test.ts",
    afterCode: " that skips twice in quick succession. Could you try it again with shuffle on?",
    scores: { ai: 81, assisted: 12, human: 7 } as PostScores,
    thumbsUp: "2",
  },
  medium: {
    author: "June Park",
    publication: "The Darkroom",
    date: "Dec 11",
    readTime: "5 min read",
    avatar: "/avatars/hana.webp",
    title: "I took the same photo every day for a year",
    body: "The first photo was an accident. I was testing a secondhand camera on my way to work and pointed it at the empty lot across from the station. A week later a fence went up. By September I could see the outline of someone’s kitchen through the gap between two buses.",
    scores: { ai: 24, assisted: 49, human: 27 } as PostScores,
    claps: "312",
    responses: "14",
  },
  youtube: {
    videoTitle: "I fixed a $12 cassette deck with a rubber band",
    handle: "@tapehead_87",
    time: "6 hours ago",
    avatar: "/avatars/martin.webp",
    text: "For anyone following along at 6:42, take a photo of the belt before you pull it off. Mine had a twist in it that I missed the first time around. If the tape plays backwards after you put the cover back on, check that first. It’ll save you a second trip to the parts shop.",
    scores: { ai: 76, assisted: 16, human: 8 } as PostScores,
    likes: "37",
    repliesCount: "4 replies",
  },
  quora: {
    author: "Maya Shah",
    credential: "Fostered rescue cats for 6 years",
    updated: "Updated Tue",
    avatar: "/avatars/priya.webp",
    question: "How do I get a new cat to come out from under the bed?",
    body: "I spent most of a Saturday lying on the floor with a tin of tuna. Nothing. That evening I sat down to fold laundry and she came out to sit in the basket. Leave food, water and a litter tray nearby, give the cat a quiet room and get on with your day.",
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
    sender: "Miles Reed",
    address: "miles@framebyframe.example",
    subject: "A short film about Calder Street Books",
    time: "10:14 AM",
    avatar: "/avatars/martin.webp",
    before: "Hi Darren,",
    selected: "I saw your post about the Thursday book group and thought it would make a lovely short film. We’re putting together a series on independent shops in Leeds and would love to feature yours. We’d bring a crew of two, film before opening and send you a cut to review before it goes live.",
    after: "Could I ring you on Tuesday morning?",
    scores: { ai: 84, assisted: 11, human: 5 },
  },
  {
    id: "memo",
    label: "Assisted update",
    sender: "Darren Cole",
    address: "darren@calderbooks.example",
    subject: "Thursday book group is moving upstairs",
    time: "10:41 AM",
    avatar: "/avatars/david.webp",
    before: "Hi everyone,",
    selected: "Starting this Thursday, the book group will meet in the upstairs room. We had fourteen people last week and the queue for the till ended up outside. Please leave the ground floor chairs where they are and set out the folding ones upstairs. The café is lending us four more until the new ones arrive.",
    after: "I’ll pick up the keys on my way in.",
    scores: { ai: 30, assisted: 65, human: 5 },
  },
  {
    id: "reply",
    label: "Human reply",
    sender: "Lena Brooks",
    address: "lena@calderbooks.example",
    subject: "Re: Thursday book group is moving upstairs",
    time: "11:02 AM",
    avatar: "/avatars/elena.webp",
    before: "Hey Darren,",
    selected: "Just a heads up, Pat can’t do the stairs at the moment. I said I’d save her a place by the window like last time. Could we put the group in the back by the travel books instead? I can get there half an hour early and move the two display tables out of the way.",
    after: "I’ve got the spare key so no need to wait for me.",
    scores: { ai: 4, assisted: 7, human: 89 },
  },
];
