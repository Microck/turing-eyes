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

function isAbove(el, node) {
  return !!(el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
}

// Some headers have no author markup, such as quotes and deleted accounts.
function headerAbove(card, node) {
  const words = document.createTreeWalker(card, NodeFilter.SHOW_TEXT)
  while (words.nextNode() && !node.contains(words.currentNode)) {
    const el = words.currentNode.parentElement
    // Screen reader labels are usually 1px tall.
    if (words.currentNode.data.trim() && el.getBoundingClientRect().height >= 8)
      return el
  }
}

// Skip avatar links, hidden names and the authors of nested replies.
function authorAbove(card, node, selector) {
  return Array.from(card.querySelectorAll(selector)).find(
    (el) =>
      el.textContent.trim() &&
      el.getClientRects().length &&
      // On Medium the post is the card, so its author sits inside it.
      (node === card || isAbove(el, node)),
  )
}

// X Articles render with data-article-part="body" on the current web client (both
// inside <article> on /status/ pages and standalone in /article/ focus mode) and
// twitterArticleRichTextView / longformRichTextComponent on the classic client.
const xArticleSelector =
  '[data-article-part="body"], [data-testid="twitterArticleRichTextView"], [data-testid="longformRichTextComponent"]'
// The nested article reader shares its enclosing tweet's author row.
const xContainerSelector =
  'article:not(article [data-testid="twitterArticleReadView"]), [data-testid="twitterArticleReadView"]:not(article *), :not(article *):has(> [data-article-part="body"])'
// A quote is a card inside the article of the post that quotes it.
const xCardSelector = `[role="link"], [data-href*="/status/"], ${xContainerSelector}`
const xPostSelector = `article [data-testid="tweetText"], article div[dir="auto"][lang], ${xArticleSelector}`

function xArticleText(node) {
  const copy = node.cloneNode(true)
  // Drop inline Tailwind <style>, code blocks, LaTeX math, SVG icons and embedded tweets.
  for (const skip of copy.querySelectorAll(
    'style, script, svg, pre, [role="math"], article, [data-slot="embedded-tweet-frame"], [data-testid="tweet"], [hidden]',
  ))
    skip.remove()
  for (const block of copy.querySelectorAll(
    'p, li, br, h1, h2, h3, h4, h5, h6, blockquote, [data-block="true"]',
  ))
    block.after("\n")
  return copy.textContent
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

const feedLensSites = [
  {
    id: "x",
    label: "X",
    hosts: ["x.com"],
    skipPath: /^\/(messages|i\/chat)(?:\/|$)/,
    postSelector: xPostSelector,
    containerSelector: xContainerSelector,
    cardSelector: xCardSelector,
    extractText(node) {
      if (node.matches(xArticleSelector)) return xArticleText(node)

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
      if (node.matches(xArticleSelector)) return true
      return node.matches('[data-testid="tweetText"]') ||
        !!node.closest('[data-href*="/status/"]') ||
        !!card.querySelector('a[href*="/status/"]')
    },
    byline(card, node) {
      // Search the quote before the article, or it takes the outer author.
      let post = node.closest(xCardSelector)
      while (post) {
        const above = Array.from(
          post.querySelectorAll(
            '[data-testid="User-Name"], header, a[href*="/status/"] time, a[href^="/"]',
          ),
        ).filter((el) => el.closest(xContainerSelector) === card && isAbove(el, node))
        // "Replying to @name" also links to a profile, below the author.
        const author =
          above.findLast((el) => !el.matches("a")) ??
          above.findLast(
            (el) =>
              /^\/\w+\/?$/.test(el.pathname) &&
              /^[^@]/.test(el.textContent.trim()) &&
              !el.closest('[data-testid="tweetText"],div[lang]'),
          )
        if (author)
          return (
            author.closest("a") ??
            Array.from(author.querySelectorAll("a[href]")).find((link) =>
              link.textContent.trim(),
            ) ??
            author
          )
        const header = headerAbove(post, node)
        if (header || post === card) return header
        post = post.parentElement.closest(xCardSelector)
      }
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
      return (
        Array.from(authors).findLast((author) => isAbove(author, node)) ??
        headerAbove(card, node)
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
    // Comments on old.reddit.com are as wide as the window.
    railWidth: 700,
    skipPath: /^\/(message|notifications|chat)(?:\/|$)/,
    postSelector:
      'shreddit-post [slot="text-body"], shreddit-comment [slot="comment"], .thing .usertext-body .md',
    containerSelector: "shreddit-post, shreddit-comment, .thing",
    byline: (card, node) =>
      authorAbove(
        card,
        node,
        '[slot="authorName"], [slot="author-name"], .tagline a.author, a[href^="/user/"]',
      ) ?? headerAbove(card, node),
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
    byline: (card, node) =>
      authorAbove(
        card,
        node,
        'a[href^="/profile/"]:not([href*="/post/"], [aria-label^="Reposted"], :has(img,svg))',
      ) ?? headerAbove(card, node),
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
    byline: (card, node) =>
      authorAbove(card, node, 'a[href^="/@"]:not([href*="/post/"]):not(:has(img))') ??
      headerAbove(card, node),
  },
  {
    id: "hn",
    label: "Hacker News",
    hosts: ["news.ycombinator.com"],
    // Rows are as wide as the window, so keep the badge after the links by the author.
    alignRight: false,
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
    byline: (card, node) =>
      authorAbove(
        card,
        node,
        '.byline-names a, .post-author a, .byline-wrapper time, a[href*="/@"]:not(:has(img))',
      ) ??
      authorAbove(card, node, ".byline-names") ??
      headerAbove(card, node),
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
    byline: (card, node) =>
      authorAbove(
        card,
        node,
        '.timeline-comment-header-text a[href], a[class*="authorLoginLink"], a[data-hovercard-type="user"]:not(:has(img)), .timeline-comment-header .author, a.author, [data-testid="actor-link"], [data-testid="comment-header"] a[href], [data-testid="issue-comment-header"] a[href], [data-testid="issue-body-header"] a[href], [class*="CommentHeader"] a[href]:not(:has(img))',
      ) ?? headerAbove(card, node),
    profile: profileAt(/^\/([^/]+)\/?$/, ".vcard-names .p-nickname"),
  },
  {
    id: "medium",
    label: "Medium",
    hosts: ["*.medium.com"],
    // A story's article is as wide as the window, with the text in a 680px column.
    railWidth: 620,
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
    byline: (card, node) =>
      authorAbove(
        card,
        node,
        '[data-testid="authorName"], a[href*="/@"]:not(:has(img))',
      ),
  },
  {
    id: "youtube",
    label: "YouTube",
    hosts: ["*.youtube.com"],
    // Comments fill the space beside the sidebar.
    railWidth: 660,
    postSelector:
      "ytd-comment-view-model #content-text, ytd-comment-renderer #content-text",
    containerSelector: "ytd-comment-view-model, ytd-comment-renderer",
    byline: (card, node) =>
      authorAbove(card, node, "#author-text, #header-author a") ??
      headerAbove(card, node),
  },
  {
    id: "quora",
    label: "Quora",
    hosts: ["*.quora.com"],
    postSelector:
      ".q-text.qu-truncateLines--5, .puppeteer_test_answer_content, .Answer .answer_content, [data-testid='answer-content']",
    containerSelector:
      '.Answer, .q-box:has(a[href*="/profile/"]):has(.puppeteer_test_answer_content), [class*="dom_annotate_question_answer_item"], article, [role="article"]',
    byline: (card, node) =>
      authorAbove(card, node, 'a[href*="/profile/"]:not(:has(img)), .user') ??
      headerAbove(card, node),
  },
].map((site) => ({
  // Post badges go at the right of the header. railWidth caps their distance, in pixels,
  // from the start of the author's name where cards can be much wider than the text.
  alignRight: true,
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
