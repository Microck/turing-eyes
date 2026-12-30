const site = feedLensSites.find((candidate) =>
  candidate.matchHost(location.hostname),
)
const { postSelector, containerSelector, extractText } = site
const cardSelector = site.cardSelector ?? containerSelector
const { display, detect, verdict, hasEnoughWords } = globalThis.feedLens
const tracked = new Map()
const visible = new Set()
let scanning = false
let threshold = null
let badgePrefs = feedLensDefaults
let summary

function updateProfile() {
  const profile = site.profile?.()
  const totals = { human: 0, ai_edited: 0, ai: 0 }
  let count = 0
  if (profile) {
    for (const { report, anchor, dismissed } of tracked.values()) {
      if (!report || report.error || dismissed || !profile.owns(anchor)) continue
      totals[verdict(report, threshold)]++
      count++
    }
  }
  const key = JSON.stringify(totals)
  if (
    summary?.host.isConnected &&
    summary.anchor === profile?.anchor &&
    summary.key === key
  )
    return
  summary?.host.remove()
  summary = undefined
  if (!count) return
  const { anchor } = profile
  const host = display(anchor, { profile: count, totals }, null, null, badgePrefs)
  host.dataset.profile = ""
  summary = { host, anchor, key }
  mount(summary)
}

function place(node, entry) {
  entry.anchor = site.byline(node.closest(containerSelector), node)
  entry.node = node
  if (!entry.host.isConnected) mount(entry)
  else scheduleLayout()
}

// Keep badges outside site layout, including flex gaps, transformed cards and slots.
function mount(entry) {
  entry.host.style.visibility = "hidden"
  document.documentElement.append(entry.host)
  entry.width = undefined
  scheduleLayout()
}

// Range rects ignore clipping, so a truncated name reports its full width.
function clippedRight(el, right, row) {
  for (; el; el = el === row ? null : el.parentElement) {
    const box = el.getBoundingClientRect()
    if (box.width && box.right < right && getComputedStyle(el).overflowX !== "visible")
      right = box.right
  }
  return right
}

// Find the card's painted background so a backed top-right badge blends cleanly.
function surfaceColor(el, target) {
  for (; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor
    const m = bg.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?/)
    if (m && (m[4] == null || parseFloat(m[4]) >= 0.95)) return bg
  }
  const [r, g, b] = getComputedStyle(target).color.match(/[\d.]+/g).map(Number)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 145 ? "#000000" : "#ffffff"
}

function placement({ anchor, node, width }) {
  const target = anchor ?? node
  const box = target.getBoundingClientRect()
  if (!box.height || box.bottom < 0 || box.top > innerHeight) return
  const range = document.createRange()
  range.selectNodeContents(target)
  const lines = Array.from(range.getClientRects()).filter(
    (r) => r.width && r.height,
  )
  const line = (anchor ? lines[0] : lines.at(-1)) ?? box
  const y = (line.top + line.bottom) / 2
  if (y < 8 || y > innerHeight - 8) return
  // Badges share a rail at the right of the post header, unless the site opts out.
  const alignRight = site.alignRight && !!anchor && !!node
  if (!alignRight) {
    const front = document.elementFromPoint(line.left + Math.min(5, line.width / 2), y)
    if (front && !target.contains(front) && !front.contains(target)) return
  }
  // A header can match cardSelector itself. Use the card that also holds the post.
  let row = target.closest(cardSelector)
  while (node && row && !row.contains(node))
    row = row.parentElement?.closest(cardSelector)
  row ??= target
  // An embedded post can have a frame of its own inside the card.
  for (let el = target; node && el !== row; el = el.parentElement)
    if (el !== node && el.contains(node) && parseFloat(getComputedStyle(el).borderRightWidth)) {
      row = el
      break
    }
  // Only a profile heading may look past its box for room. A post stays in its card,
  // unless the card has no box of its own (display: contents).
  while (
    row.parentElement &&
    (node
      ? !row.getBoundingClientRect().width
      : row.getBoundingClientRect().right < line.right + width + 12 ||
        getComputedStyle(row).display === "inline")
  )
    row = row.parentElement
  const bounds = row.getBoundingClientRect()
  let end = Math.min(innerWidth, bounds.right)
  if (alignRight) {
    // Match the card's own padding. A card that pads an inner wrapper gets 12px.
    const { paddingRight, borderRightWidth } = getComputedStyle(row)
    end -= Math.max(12, parseFloat(paddingRight) + parseFloat(borderRightWidth))
    end = Math.min(end, box.left + (site.railWidth ?? Infinity))
  }
  const lineRight = clippedRight(target, line.right, row)
  // Quora's menu and close buttons sit in a wrapper just outside the card, so measure
  // from the last ancestor that shares the card's left, right and top edges.
  let scope = row
  for (let el = row.parentElement; alignRight && el; el = el.parentElement) {
    const box = el.getBoundingClientRect()
    if (
      box.left < bounds.left - 16 ||
      box.right > bounds.right + 16 ||
      box.top < bounds.top - 16
    )
      break
    scope = el
  }

  // Text and controls of the card that cross a horizontal band, from left to right.
  function occupiedBetween(top, bottom) {
    const occupied = []
    function occupy(el, box, { left, right }, isControl) {
      right = clippedRight(el, right, row)
      if (right > left)
        occupied.push({ left, right, top: box.top, bottom: box.bottom, isControl })
    }
    function visit(el) {
      if (el.nodeType === Node.TEXT_NODE) {
        if (!el.textContent.trim()) return
        range.selectNodeContents(el)
        const rects = Array.from(range.getClientRects()).filter(
          (r) => r.bottom > top && r.top < bottom,
        )
        if (!rects.length) return
        const label = el.parentElement
        const style = getComputedStyle(label)
        // A label such as GitHub's "Author" paints past its text.
        const painted =
          alignRight &&
          (parseFloat(style.borderLeftWidth) || style.backgroundColor !== "rgba(0, 0, 0, 0)")
        const padLeft = painted
          ? parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth)
          : 0
        const padRight = painted
          ? parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth)
          : 0
        for (const r of rects)
          occupy(label, r, { left: r.left - padLeft, right: r.right + padRight }, false)
        return
      }
      if (
        el.nodeType !== Node.ELEMENT_NODE ||
        el.localName === "feed-lens-result"
      )
        return
      const r = el.getBoundingClientRect()
      if (r.height && (r.bottom <= top || r.top >= bottom)) return
      // A link stretched over the whole post or line takes no space from its text.
      // Media below the first line does.
      const stretched =
        r.left <= line.left &&
        r.right >= lineRight &&
        (r.top <= line.top || !el.matches("img,svg,video,canvas"))
      if (
        r.height && r.width && !el.contains(target) && !stretched &&
        (el.shadowRoot || el.matches('a,svg,img,button,input,[role="button"],time,video,canvas') ||
          (alignRight && el.matches('[data-testid="caret"]')))
      ) {
        const isControl =
          el.matches('button,[role="button"],[data-testid="caret"],img,svg,video,canvas') &&
          !el.closest("a")
        occupy(el, r, r, isControl)
      } else for (const child of el.childNodes) visit(child)
    }
    visit(scope)
    return occupied.sort((a, b) => a.left - b.left)
  }

  // Test the badge location, since a menu may cover only the author.
  function covered(x, right, y) {
    const front = document.elementsFromPoint((x + right) / 2, y)
      .find((el) => el.localName !== "feed-lens-result")
    // A layer of the same post, such as its stretched link, is not a menu.
    const samePost = front?.closest(containerSelector)?.contains(row)
    if (!front || samePost || row.contains(front) || front.contains(row)) return false
    // X puts a transparent click target across the viewport behind menus.
    const rect = front.getBoundingClientRect()
    const style = getComputedStyle(front)
    return (
      rect.width < document.body.clientWidth ||
      rect.height < innerHeight ||
      style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
      style.backgroundImage !== "none"
    )
  }

  // Put the badge at the right of the widest gap on the header line. When the line
  // is full, keep it pinned top-right before trailing buttons with an opaque backing
  // instead of dropping it to the bottom of the text.
  if (alignRight) {
    const occ = occupiedBetween(y - 7, y + 7)
    let start = lineRight + 6
    let right = end
    let gap = 0
    for (const r of occ) {
      const edge = Math.min(end, r.left - 6)
      if (edge - start > gap) {
        right = edge
        gap = edge - start
      }
      start = Math.max(start, r.right + 6)
    }
    if (end - start > gap) {
      right = end
      gap = end - start
    }
    const compact = gap < width
    if (!compact || gap >= 18) {
      const x = right - (compact ? 18 : width)
      return covered(x, right, y) ? null : { x, y, compact }
    }
    // Header row is packed: keep clear of trailing buttons/thumbnails on the right,
    // and paint the card's background under the compact badge over trailing text.
    let rightEdge = end
    for (let i = occ.length - 1; i >= 0; i--) {
      const r = occ[i]
      if (!r.isControl || r.left < line.left + 24) continue
      if (r.right >= rightEdge - 28) rightEdge = Math.min(rightEdge, r.left - 6)
    }
    const x = rightEdge - 18
    if (x < bounds.left || covered(x, rightEdge, y)) return null
    return { x, y, compact: true, backed: true, bg: surfaceColor(row, target) }
  }
  const occupied = occupiedBetween(y - 7, y + 7)
  let x = lineRight + 6
  let compact
  for (const r of occupied) {
    if (r.right < x - 5) continue
    if (r.left >= x + width + 4) break
    if (r.left >= x + 24) compact ??= x
    x = Math.max(x, r.right + 6)
  }
  if (x + width <= end - 3) return { x, y }
  if (x + 16 <= end - 2) compact ??= x
  if (compact != null) return { x: compact, y, compact: true }
  if (anchor) return node && placement({ node, width })
  if (box.bottom + 21 <= bounds.bottom && box.bottom + 24 < innerHeight) {
    // An authorless post can use the margin below it only if it is empty.
    for (const dy of [4, 20]) {
      for (let dx = 0; dx <= width; dx += 4) {
        const hit = document.elementFromPoint(box.left + dx, box.bottom + dy)
        if (!hit?.contains(target)) return
      }
    }
    return { x: box.left, y: box.bottom + 12 }
  }
}

let layout
function scheduleLayout() {
  layout ??= requestAnimationFrame(layoutBadges)
}

function onScroll(event) {
  if (event.target === document) return scheduleLayout()
  // Nested scrollers move independently of the document. Update before paint.
  cancelAnimationFrame(layout)
  layoutBadges()
}

function layoutBadges() {
  layout = undefined
  const entries = [...tracked.values()].filter((entry) => entry.host)
  if (summary) entries.push(summary)
  for (const entry of entries) entry.width ??= entry.host.offsetWidth
  const positions = entries.map(placement)
  // Document coordinates keep badges on the scrolling layer between layout passes.
  const left = window.scrollX
  const top = window.scrollY
  entries.forEach(({ host }, i) => {
    const pos = positions[i]
    host.style.visibility = pos ? "visible" : "hidden"
    if (!pos) {
      host.shadowRoot.querySelector(":popover-open")?.hidePopover()
      return
    }
    host.toggleAttribute("data-compact", !!pos.compact)
    host.toggleAttribute("data-backed", !!pos.backed)
    if (pos.backed) host.style.setProperty("--te-bg", pos.bg)
    else host.style.removeProperty("--te-bg")
    host.style.left = Math.round(pos.x + left) + "px"
    host.style.top = Math.round(pos.y + top - 9) + "px"
  })
  for (const { host } of entries) host.positionPanel?.()
}
const resize = new ResizeObserver(scheduleLayout)

function warmUp() {
  if (!document.hidden && tracked.size) feedLensApi.runtime.sendMessage({ warm: true })
}

// Draw a post's verdict unless the reader hid it. result.js uses the last argument
// for its report panel, which can hide this one badge.
function showVerdict(node, entry) {
  entry.host?.remove()
  entry.host = undefined
  if (entry.dismissed) return
  const meta = entry.report.error
    ? undefined
    : {
        text: entry.text,
        site: site.id,
        onDismiss() {
          entry.dismissed = true
          entry.host?.remove()
          entry.host = undefined
          updateProfile()
        },
      }
  entry.host = display(node, entry.report, threshold, null, badgePrefs, meta)
  if (entry.host) place(node, entry)
}

function showPending(node, entry, phase) {
  if (tracked.get(node) !== entry || !node.isConnected) return
  entry.host?.remove()
  entry.host = display(node, { pending: phase }, null, null, badgePrefs)
  place(node, entry)
}

async function scan() {
  if (document.hidden || scanning) return
  for (const node of visible) {
    const entry = tracked.get(node)
    if (!entry || entry.report) continue
    scanning = true
    let phase
    let elapsed = false
    function onPhase({ scanPhase }) {
      if (!scanPhase) return
      phase = scanPhase === "waiting" ? "Loading" : "Scanning"
      if (elapsed) showPending(node, entry, phase)
    }
    feedLensApi.runtime.onMessage.addListener(onPhase)
    const timer = setTimeout(() => {
      elapsed = true
      if (phase) showPending(node, entry, phase)
    }, 500)
    const report = await detect(entry.text)
    clearTimeout(timer)
    feedLensApi.runtime.onMessage.removeListener(onPhase)
    scanning = false
    entry.host?.remove()
    entry.host = undefined
    if (node.isConnected && tracked.get(node) === entry) {
      // Hydration can change the visible text while the GPU is busy.
      inspect(node)
      if (tracked.get(node) === entry) {
        entry.report = report
        entry.anchor = site.byline(node.closest(containerSelector), node)
        showVerdict(node, entry)
        updateProfile()
      }
    }
    scan()
    break
  }
}

const viewport = new IntersectionObserver((changes) => {
  for (const { target, isIntersecting } of changes) {
    if (isIntersecting && tracked.has(target)) visible.add(target)
    else visible.delete(target)
  }
  scan()
})

function forget(node, entry) {
  viewport.unobserve(node)
  visible.delete(node)
  tracked.delete(node)
  entry.host?.remove()
}

function visibleText(node, card) {
  // innerText includes lines hidden by CSS truncation.
  if (!node.getClientRects().length || getComputedStyle(node).visibility !== "visible")
    return ""
  const text = extractText(node)
  if (!hasEnoughWords(text)) return ""
  for (let el = node; el; el = el.parentElement) {
    const height = el.clientHeight
    if (
      el.scrollHeight > height + 1 &&
      ["hidden", "clip"].includes(getComputedStyle(el).overflowY)
    ) {
      // A line clamp on X leaves the complete text in the DOM.
      if (el === node && site.id === "x" && getComputedStyle(el).webkitLineClamp !== "none")
        continue
      if (el === node) return ""
      // A card can crop media below a fully visible post.
      const top = el.getBoundingClientRect().top + el.clientTop
      const range = document.createRange()
      range.selectNodeContents(node)
      const bounds = range.getBoundingClientRect()
      if (bounds.top < top - 1 || bounds.bottom > top + height + 1) return ""
    }
    if (el === card) break
  }
  return text
}

function inspect(node) {
  const entry = tracked.get(node)
  const card = node.closest(containerSelector)
  const text =
    card &&
    !site.skipPath?.test(location.pathname) &&
    (!site.eligible || site.eligible(card, node)) &&
    !node.isContentEditable &&
    !node.parentElement?.closest(postSelector)
      ? visibleText(node, card)
      : ""
  if (entry?.text === text) {
    if (entry.host) place(node, entry)
    return
  }
  if (entry) forget(node, entry)
  if (!text) return
  tracked.set(node, { text })
  if (tracked.size === 1) warmUp()
  viewport.observe(node)
}

const dirty = new Set()
let refresh
function collect(root) {
  if (root.matches(postSelector)) dirty.add(root)
  root.querySelectorAll(postSelector).forEach((node) => dirty.add(node))
}

let path = location.pathname
const changes = new MutationObserver((records) => {
  for (const { type, target, addedNodes } of records) {
    const source =
      target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement
    if (!source) continue
    const post = source.closest(postSelector)
    if (post) dirty.add(post)
    else {
      const card = source.closest(containerSelector)
      if (card) {
        collect(card)
        continue
      }
      if (type === "attributes" && source.childElementCount) collect(source)
    }
    for (const child of addedNodes)
      if (child.nodeType === Node.ELEMENT_NODE) collect(child)
  }
  refresh ??= requestAnimationFrame(() => {
    refresh = undefined
    if (path !== location.pathname && (site.skipPath || site.eligible)) {
      path = location.pathname
      collect(document.body)
    }
    for (const [node, entry] of tracked) {
      if (
        !node.isConnected ||
        !node.matches(postSelector) ||
        !node.closest(containerSelector)
      )
        forget(node, entry)
      else if (entry.host && !entry.host.isConnected) dirty.add(node)
    }
    for (const node of dirty)
      if (node.isConnected && node.matches(postSelector)) inspect(node)
    dirty.clear()
    updateProfile()
    scheduleLayout()
  })
})

function configure(settings) {
  document.removeEventListener("visibilitychange", warmUp)
  changes.disconnect()
  resize.disconnect()
  window.removeEventListener("scroll", onScroll, true)
  window.removeEventListener("resize", scheduleLayout)
  dirty.clear()
  cancelAnimationFrame(refresh)
  refresh = undefined
  if (settings.enabled && settings[site.id]) {
    document.addEventListener("visibilitychange", warmUp)
    window.addEventListener("scroll", onScroll, true)
    window.addEventListener("resize", scheduleLayout)
    resize.observe(document.body)
    changes.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "hidden",
        "class",
        "style",
        "aria-expanded",
        "open",
        "lang",
        "dir",
        "slot",
        "componentkey",
        "data-view-name",
        "data-testid",
        "href",
        "contenteditable",
      ],
    })
    document.querySelectorAll(postSelector).forEach(inspect)
  } else {
    for (const [node, entry] of tracked) forget(node, entry)
    updateProfile()
  }
}
document.addEventListener("visibilitychange", scan)

function rerenderAll() {
  for (const [node, entry] of tracked) {
    if (!entry.report || entry.report.error || !node.closest(containerSelector))
      continue
    showVerdict(node, entry)
  }
  summary?.host.remove()
  summary = undefined
  updateProfile()
}

feedLensApi.storage.local.onChanged.addListener((changes) => {
  let redraw = false
  if (changes.threshold) {
    threshold = changes.threshold.newValue
    redraw = true
  }
  for (const key of ["iconStyle", "badgeOutline"]) {
    if (changes[key]) {
      badgePrefs = { ...badgePrefs, [key]: changes[key].newValue ?? feedLensDefaults[key] }
      redraw = true
    }
  }
  if (changes.badges) {
    badgePrefs = {
      ...badgePrefs,
      badges: feedLensNormalizeBadges(changes.badges.newValue),
    }
    redraw = true
  }
  if (redraw) rerenderAll()
  if (changes.enabled || changes[site.id])
    feedLensApi.storage.local.get(feedLensDefaults).then(configure)
})
feedLensApi.storage.local.get(feedLensDefaults).then((settings) => {
  threshold = settings.threshold
  badgePrefs = {
    iconStyle: settings.iconStyle,
    badgeOutline: settings.badgeOutline,
    badges: feedLensNormalizeBadges(settings.badges),
  }
  configure(settings)
})
