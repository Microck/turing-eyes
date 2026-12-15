const feedLensApi = globalThis.browser ?? chrome

function profileAt(pattern, header, linkPattern = pattern) {
  return () => {
    const owner = location.pathname.match(pattern)?.[1]
    const anchor = owner && document.querySelector(header)
    if (!anchor) return
    return {
      anchor,
      owns(link) {
        const path =
          link?.closest("a[href]")?.pathname ??
          link?.querySelector("a[href]")?.pathname
        return (
          path?.match(linkPattern)?.[1]?.toLowerCase() === owner.toLowerCase()
        )
      },
    }
  }
}

function githubText(node) {
  // Discussions repeat the accepted answer inside the question card.
  if (node.matches(".js-discussion .comment-body:not(.js-comment-body)"))
    return ""
  const copy = node.cloneNode(true)
  for (const child of copy.querySelectorAll("pre, code, blockquote, [hidden]"))
    child.replaceWith(" ")
  for (const block of copy.querySelectorAll(
    "p, li, br, div, tr, h1, h2, h3, h4, h5, h6",
  ))
    block.after("\n")
  return copy.textContent.trim()
}

const xPostSelector = 'article [data-testid="tweetText"], article div[dir="auto"][lang]'

const feedLensSites = [
  {
    id: "x",
    label: "X",
    hosts: ["x.com"],
    skipPath: /^\/(messages|i\/chat)(?:\/|$)/,
    postSelector: xPostSelector,
    containerSelector: "article",
    extractText(node) {
      let fullText
      function receive(event) {
        if (typeof event.detail === "string") fullText = event.detail
      }
      node.addEventListener("turing-eyes:post", receive)
      node.dispatchEvent(new Event("turing-eyes:read"))
      node.removeEventListener("turing-eyes:post", receive)
      if (fullText) return fullText.trim()

      if (node.querySelector(":scope > button[lang]")) return ""
      const post = node.closest('[role="link"], article')
      for (const more of post.querySelectorAll('[data-testid="tweet-text-show-more-link"]')) {
        if (!more.getClientRects().length) continue
        // A link wrapping only the expansion control is not a quoted post.
        let owner = more.closest('[role="link"], article')
        while (owner !== post) {
          const text = owner.querySelector(xPostSelector)
          if (text && !text.contains(more)) break
          owner = owner.parentElement.closest('[role="link"], article')
        }
        if (owner === post) return ""
      }
      return node.innerText.trim()
    },
    eligible(card, node) {
      if (card.matches('[data-testid="notification"]')) return false
      if (/^\/notifications(?:\/|$)/.test(location.pathname))
        return card.matches('[data-testid="tweet"]') && node.matches('[data-testid="tweetText"]')
      return node.matches('[data-testid="tweetText"]') ||
        !!node.closest('[data-href*="/status/"]') ||
        !!card.querySelector('a[href*="/status/"]')
    },
    byline(card, node) {
      // A quote can have its own author inside the same article.
      let author
      for (const candidate of card.querySelectorAll(
        '[data-testid="User-Name"], header, a[href*="/status/"] time, a[href^="/"]',
      )) {
        if (
          !(
            candidate.compareDocumentPosition(node) &
            Node.DOCUMENT_POSITION_FOLLOWING
          )
        )
          break
        if (candidate.closest("article") !== card) continue
        if (candidate.matches("a")) {
          if (
            !/^\/[\w]+\/?$/.test(candidate.pathname) ||
            !candidate.textContent.trim() ||
            candidate.closest('[data-testid="tweetText"],div[lang]') ||
            author?.pathname === candidate.pathname
          )
            continue
        }
        author = candidate
      }
      return author?.closest("a") ?? author?.querySelector("a[href]") ?? author
    },
    profile: profileAt(
      /^\/([^/]+)(?:\/with_replies|\/articles|\/media)?\/?$/i,
      '[data-testid="UserName"], main h1:not(.sr-only)',
      /^\/([^/]+)(?:\/status\/\d+)?\/?$/i,
    ),
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    hosts: ["www.linkedin.com"],
    skipPath: /^\/(notifications|messaging)(?:\/|$)/,
    postSelector:
      '.feed-shared-update-v2 .update-components-text, [data-view-name="feed-commentary"], [componentkey^="update-card-focus"] [data-testid="expandable-text-box"]',
    containerSelector:
      '.feed-shared-update-v2, article, [role="article"], [data-view-name="feed-full-update"], [componentkey^="update-card-focus"]',
    byline(card, node) {
      // A repost and its embedded post can share one LinkedIn card.
      const authors = card.querySelectorAll(
        '.update-components-actor__name, [data-view-name="feed-actor"] a, header a[href*="/in/"], [componentkey^="update-card-focus"] div > a:is([href*="/in/"], [href*="/company/"]):has(p)',
      )
      return Array.from(authors).findLast(
        (author) => author.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
      )
    },
    profile: profileAt(
      /^\/in\/([^/]+)/i,
      "main h1, .pv-top-card h1, .scaffold-layout__aside h3",
    ),
  },
  {
    id: "reddit",
    label: "Reddit",
    hosts: ["www.reddit.com", "old.reddit.com"],
    skipPath: /^\/(message|notifications|chat)(?:\/|$)/,
    postSelector:
      'shreddit-post [slot="text-body"], shreddit-comment [slot="comment"], .thing .usertext-body .md',
    containerSelector: "shreddit-post, shreddit-comment, .thing",
    byline: (card) =>
      card.querySelector(
        '[slot="authorName"], [slot="author-name"], .tagline a.author, a[href^="/user/"]',
      ),
    profile: profileAt(
      /^\/(?:user|u)\/([^/]+)(?:\/(?:comments|submitted|posts|overview|gilded))?\/?$/i,
      "shreddit-profile-header h1, [data-testid='profile-name'], .side .titlebox h1, .pagename, main h1",
    ),
  },
  {
    id: "bluesky",
    label: "Bluesky",
    hosts: ["bsky.app"],
    skipPath: /^\/(notifications|messages)(?:\/|$)/,
    postSelector: '[data-testid="postText"]',
    containerSelector:
      '[data-testid^="feedItem-by-"], [data-testid^="postThreadItem-by-"], article, [role="article"]',
    byline: (card) =>
      card.querySelector(
        'a[href^="/profile/"]:not([href*="/post/"], [aria-label^="Reposted"], :has(img,svg))',
      ),
    profile: profileAt(
      /^\/profile\/([^/]+)(?:\/(?:replies|media|posts))?\/?$/,
      '[data-testid="profileHeaderDisplayName"], [data-testid="profileHeaderHandle"], [data-testid="profileView"] h1',
    ),
  },
  {
    id: "threads",
    label: "Threads",
    hosts: ["*.threads.net", "*.threads.com"],
    skipPath: /^\/(activity|notifications|messages)(?:\/|$)/,
    postSelector:
      'span[dir="auto"]:not(:has(span[dir="auto"])), [data-pressable-container] [dir="auto"][lang]',
    containerSelector:
      'article, [role="article"], [data-pressable-container], [aria-posinset]',
    byline: (card) =>
      card.querySelector('a[href^="/@"]:not([href*="/post/"]):not(:has(img))'),
  },
  {
    id: "hn",
    label: "Hacker News",
    hosts: ["news.ycombinator.com"],
    postSelector: ".commtext, .toptext",
    containerSelector: ".athing, .fatitem, .comment-tree tr, tr:has(.toptext)",
    byline: (card) =>
      card.querySelector('.comhead .hnuser, .comhead a[href^="user?id="]') ??
      card.closest(".fatitem")?.querySelector(".subtext .hnuser"),
    profile() {
      const owner = new URLSearchParams(location.search).get("id")
      const anchor =
        document.querySelector(".pagetop .topsel, .pagetop font[color]") ??
        document.querySelector(".pagetop b, #hnmain .hnname")
      if (
        !owner ||
        !anchor ||
        !/^\/(threads|submitted|user)$/.test(location.pathname)
      )
        return
      return { anchor, owns: (link) => link?.textContent.trim() === owner }
    },
  },
  {
    id: "substack",
    label: "Substack",
    hosts: ["*.substack.com"],
    postSelector:
      '.post-content .available-content .body, .post-content .body.markup, article .available-content .body.markup, .FeedProseMirror, .note-body, [data-testid="note-body"], .comment-body, [class*="noteBody"]',
    containerSelector:
      'article, [data-entity-key], .post-content, .note, .comment, .note-card, [data-testid="note"], [class*="noteContainer"], [role="article"]',
    extractText(node) {
      // Embedded Notes load later and belong to other authors.
      if (!node.matches(".body") || !node.children.length)
        return node.innerText.trim()
      return Array.from(node.children)
        .filter(
          (child) =>
            !child.matches(".pencraft") && child.getClientRects().length,
        )
        .map((child) => child.innerText)
        .join("\n")
        .trim()
    },
    byline: (card) =>
      card.querySelector(
        '.byline-names a, .post-author a, .byline-wrapper time, a[href*="/@"]:not(:has(img))',
      ) ?? card.querySelector(".byline-names"),
    profile: profileAt(
      /^\/@([^/]+)\/?$/,
      'main h1, [data-testid="profile-name"], .profile-header h1, a:not([href]) > [data-base-ui-tooltip-trigger]',
    ),
  },
  {
    id: "github",
    label: "GitHub",
    hosts: ["github.com"],
    postSelector:
      '.comment-body, [data-testid="markdown-body"], [data-testid="issue-body"] .markdown-body',
    containerSelector:
      '.timeline-comment, .js-comment:has(.timeline-comment-header), [data-testid="issue-body"], [data-testid="issue-comment"], [data-testid^="comment-viewer-outer-box"], [id^="issuecomment-"], [id^="discussioncomment-"], .TimelineItem',
    extractText: githubText,
    byline: (card) =>
      card.querySelector(
        '.timeline-comment-header-text a[href], a[class*="authorLoginLink"], a[data-hovercard-type="user"]:not(:has(img)), .timeline-comment-header .author, a.author, [data-testid="actor-link"], [data-testid="comment-header"] a[href], [data-testid="issue-comment-header"] a[href], [data-testid="issue-body-header"] a[href], [class*="CommentHeader"] a[href]:not(:has(img))',
      ),
    profile: profileAt(/^\/([^/]+)\/?$/, ".vcard-names .p-nickname"),
  },
  {
    id: "medium",
    label: "Medium",
    hosts: ["*.medium.com"],
    postSelector: 'article:has(section, [data-testid="post-preview"])',
    containerSelector: "article",
    extractText(card) {
      const preview = card.querySelector('[data-testid="post-preview"]')
      if (preview) return preview.innerText.trim()
      return Array.from(
        card.querySelectorAll("section:not(section section)"),
        (section) => section.innerText,
      )
        .join("\n")
        .trim()
    },
    byline: (card) =>
      card.querySelector(
        '[data-testid="authorName"], a[href*="/@"]:not(:has(img))',
      ),
  },
  {
    id: "youtube",
    label: "YouTube",
    hosts: ["*.youtube.com"],
    postSelector:
      "ytd-comment-view-model #content-text, ytd-comment-renderer #content-text",
    containerSelector: "ytd-comment-view-model, ytd-comment-renderer",
    byline: (card) => card.querySelector("#author-text, #header-author a"),
  },
  {
    id: "quora",
    label: "Quora",
    hosts: ["*.quora.com"],
    postSelector:
      ".q-text.qu-truncateLines--5, .puppeteer_test_answer_content, .Answer .answer_content, [data-testid='answer-content']",
    containerSelector:
      '.Answer, .q-box:has(a[href*="/profile/"]):has(.puppeteer_test_answer_content), [class*="dom_annotate_question_answer_item"], article, [role="article"]',
    byline: (card) =>
      card.querySelector('a[href*="/profile/"]:not(:has(img)), .user'),
  },
].map((site) => ({
  extractText: (node) => node.innerText.trim(),
  matchHost: (host) =>
    site.hosts.some((domain) =>
      domain.startsWith("*.")
        ? host === domain.slice(2) || host.endsWith(domain.slice(1))
        : host === domain,
    ),
  ...site,
}))

const feedLensBadgeDefaults = {
  ai: { show: true, label: "AI", showScore: false, opacity: 100, tint: 11 },
  ai_edited: {
    show: true,
    label: "Assisted",
    showScore: false,
    opacity: 100,
    tint: 11,
  },
  human: { show: true, label: "Human", showScore: false, opacity: 88, tint: 10 },
}

const feedLensDefaults = {
  enabled: false,
  selection: false,
  threshold: null,
  iconStyle: "crt",
  badgeOutline: "dither",
  badges: feedLensBadgeDefaults,
  scanLog: [],
  ...Object.fromEntries(feedLensSites.map(({ id }) => [id, true])),
}

function feedLensNormalizeBadges(saved) {
  const out = {}
  for (const [k, def] of Object.entries(feedLensBadgeDefaults)) {
    out[k] = { ...def, ...(saved?.[k] || {}) }
  }
  return out
}

function feedLensBadgeOutline(style, strength = 68) {
  if (style === "none") return ""
  const edge = `color-mix(in srgb,currentColor ${strength}%,transparent)`
  if (style === "plain") return `box-shadow:inset 0 0 0 1px ${edge};`
  const h = `repeating-linear-gradient(90deg,${edge} 0 2px,transparent 2px 4px)`
  const v = `repeating-linear-gradient(180deg,${edge} 0 2px,transparent 2px 4px)`
  return `background-image:${h},${h},${v},${v};
    background-repeat:repeat-x,repeat-x,repeat-y,repeat-y;
    background-size:4px 1px,4px 1px,1px 4px,1px 4px;
    background-position:0 0,0 100%,0 0,100% 0;`
}
