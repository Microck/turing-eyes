import {
  clearModelCache,
  downloadAllWeights,
  getModelStatus,
} from "./weights.js"

const BAYER_ORDER = 4
const BAYER_CELL = 2
const BAYER_4X4 = [
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)
const ACC = "#f26d6b"
const HU = "#34d399"
const GREY = "#8e8e9a"

function svgNode(markup) {
  const svg = markup.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ')
  const parsed = new DOMParser().parseFromString(svg, "image/svg+xml")
  return document.importNode(parsed.documentElement, true)
}

function ditherRows(rows) {
  let d = ""
  for (let y = 0; y < rows.length; y++) {
    const level = rows[y]
    const rowOff = (y % BAYER_ORDER) * BAYER_ORDER
    let start = -1
    for (let x = 0; x <= BAYER_ORDER; x++) {
      const inked = x < BAYER_ORDER && level > BAYER_4X4[rowOff + x]
      if (inked && start < 0) start = x
      else if (!inked && start >= 0) {
        d += `M${start} ${y}h${x - start}v1h${-(x - start)}z`
        start = -1
      }
    }
  }
  return d
}

const rampLevels = (rows, fade, from, to) =>
  Array.from({ length: rows }, (_, r) =>
    r < fade ? from + ((to - from) * r) / fade : to,
  )

function makePattern(id, color, rows, x = 0, y = 0) {
  return `<pattern id="${id}" x="${x}" y="${y}" width="${BAYER_ORDER * BAYER_CELL}" height="${rows.length * BAYER_CELL}" patternUnits="userSpaceOnUse" shape-rendering="crispEdges"><path d="${ditherRows(rows)}" transform="scale(${BAYER_CELL})" fill="${color}"/></pattern>`
}

function fieldPath(cols, rows, evalTone) {
  let d = ""
  for (let y = 0; y < rows; y++) {
    const rowOff = (y % BAYER_ORDER) * BAYER_ORDER
    let start = -1
    for (let x = 0; x <= cols; x++) {
      const inked =
        x < cols && evalTone(x, y) > BAYER_4X4[rowOff + (x % BAYER_ORDER)]
      if (inked && start < 0) start = x
      else if (!inked && start >= 0) {
        d += `M${start * BAYER_CELL} ${y * BAYER_CELL}h${(x - start) * BAYER_CELL}v${BAYER_CELL}h${-(x - start) * BAYER_CELL}z`
        start = -1
      }
    }
  }
  return d
}

const BADGE_META = [
  { key: "ai", sample: 94, title: "AI", color: "#f26d6b" },
  { key: "ai_edited", sample: 73, title: "Assisted", color: "#efab42" },
  { key: "human", sample: 92, title: "Human", color: "#34d399" },
]

const CRT_SVG = {
  ai: '<svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><rect x="0" y="1" width="10" height="2"/><rect x="0" y="4" width="10" height="2"/><rect x="0" y="7" width="10" height="2"/></svg>',
  ai_edited:
    '<svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="2"/><rect x="0" y="6" width="10" height="2"/></svg>',
  human:
    '<svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><rect x="0" y="4" width="10" height="2"/></svg>',
}

const CLASSIC_SVG = {
  ai: '<svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v3M4 5h12a2 2 0 0 1 2 2v9H2V7a2 2 0 0 1 2-2ZM7 9v1m6-1v1m-6 3h6"/></svg>',
  ai_edited:
    '<svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3Q8 10 1 10Q8 10 8 18Q8 10 15 10Q8 10 8 3ZM16 1v6m-3-3h6"/></svg>',
  human:
    '<svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9a7 7 0 0 1 14 0M6 17c1-2 1-5 1-8a3 3 0 0 1 6 0c0 3 0 6 1 8M3 14l.5-2M10 9c0 4 0 7-1 9M17 12l.5 2"/></svg>',
}

function brandMarkSVG(active) {
  const pcol = active ? ACC : "#f4f4f6"
  return `<svg width="22" height="14" viewBox="0 6 32 20" fill="none" aria-hidden="true">
    <g fill="#f4f4f6">
      <path d="M 1.5 15.5 L 1.5 14.55 C 5.2 10.75 9.8 7.1 16 7.1 C 22.2 7.1 26.8 10.75 30.5 14.55 L 30.5 15.5 L 28.45 15.5 C 25.0 12.1 21.1 9.15 16 9.15 C 10.9 9.15 7.0 12.1 3.55 15.5 Z"/>
      <path d="M 1.5 16.5 L 3.55 16.5 C 7.0 19.9 10.9 22.85 16 22.85 C 21.1 22.85 25.0 19.9 28.45 16.5 L 30.5 16.5 L 30.5 17.45 C 26.8 21.25 22.2 24.9 16 24.9 C 9.8 24.9 5.2 21.25 1.5 17.45 Z"/>
      <path d="M 10.1 15.1 L 10.1 13.35 A 2.85 2.85 0 0 1 12.95 10.5 L 15.1 10.5 L 15.1 11.95 L 12.95 11.95 A 1.4 1.4 0 0 0 11.55 13.35 L 11.55 15.1 Z M 16.9 10.5 L 19.05 10.5 A 2.85 2.85 0 0 1 21.9 13.35 L 21.9 15.1 L 20.45 15.1 L 20.45 13.35 A 1.4 1.4 0 0 0 19.05 11.95 L 16.9 11.95 Z M 21.9 16.9 L 21.9 18.65 A 2.85 2.85 0 0 1 19.05 21.5 L 16.9 21.5 L 16.9 20.05 L 19.05 20.05 A 1.4 1.4 0 0 0 20.45 18.65 L 20.45 16.9 Z M 15.1 21.5 L 12.95 21.5 A 2.85 2.85 0 0 1 10.1 18.65 L 10.1 16.9 L 11.55 16.9 L 11.55 18.65 A 1.4 1.4 0 0 0 12.95 20.05 L 15.1 20.05 Z"/>
      <rect x="15.58" y="10.5" width="0.84" height="2.45"/>
      <rect x="15.58" y="19.05" width="0.84" height="2.45"/>
      <rect x="10.1" y="15.58" width="2.45" height="0.84"/>
      <rect x="19.45" y="15.58" width="2.45" height="0.84"/>
    </g>
    <rect x="14.0" y="14.0" width="4.0" height="4.0" rx="0.82" fill="${pcol}"/>
  </svg>`
}

function todayEntries(scanLog) {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000
  return (Array.isArray(scanLog) ? scanLog : []).filter(
    (e) => e && typeof e.score === "number" && e.t >= cutoff,
  )
}

function isFlagged(entry, threshold) {
  if (threshold == null) return entry.verdict === "ai" || entry.verdict === "ai_edited"
  return entry.score >= threshold
}

function renderTrace(entries, enabled, threshold) {
  const W = 316
  const H = 62
  const padT = 8
  const padB = 6
  const cut = threshold == null ? 70 : threshold
  const cols = Math.ceil(W / BAYER_CELL)
  const rows = Math.ceil(H / BAYER_CELL)
  const yFor = (s) =>
    padT + ((100 - Math.max(0, Math.min(100, s))) / 100) * (H - padT - padB)
  const trigY = Math.round(yFor(cut)) + 0.5
  const grat = [0.25, 0.5, 0.75]
    .map(
      (f) =>
        `<line x1="${Math.round(f * W) + 0.5}" x2="${Math.round(f * W) + 0.5}" y1="0" y2="${H}" stroke="rgb(255 255 255 / 0.045)"/>`,
    )
    .join("")

  if (!enabled || !entries.length) {
    const baseY = H - padB - 4 + 0.5
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      ${grat}
      <line x1="0" x2="${W}" y1="${trigY}" y2="${trigY}" stroke="rgb(255 255 255 / 0.22)" stroke-dasharray="2 2"/>
      <line x1="0" x2="${W}" y1="${baseY}" y2="${baseY}" stroke="rgb(255 255 255 / 0.16)" stroke-width="1"/>
    </svg>`
  }

  // Bucket last 24h into 24 hourly peak slices and smooth slightly
  const now = Date.now()
  const hourMs = 60 * 60 * 1000
  const slices = Array.from({ length: 24 }, () => ({ peak: 0, count: 0, flagged: 0 }))
  for (const e of entries) {
    const ageH = Math.floor((now - e.t) / hourMs)
    const idx = Math.max(0, Math.min(23, 23 - ageH))
    slices[idx].count++
    if (e.score > slices[idx].peak) slices[idx].peak = e.score
    if (isFlagged(e, threshold)) slices[idx].flagged++
  }
  const trace = slices.map((_, i) => {
    const a = slices[Math.max(0, i - 1)].peak
    const b = slices[i].peak
    const c = slices[Math.min(23, i + 1)].peak
    return a * 0.16 + b * 0.68 + c * 0.16
  })
  const scoreAt = (u) => {
    const pos = u * 23
    const i0 = Math.floor(pos)
    const i1 = Math.min(23, i0 + 1)
    const t = pos - i0
    return trace[i0] * (1 - t) + trace[i1] * t
  }

  const belowPath = fieldPath(cols, rows, (cx, cy) => {
    const u = (cx + 0.5) / cols
    const ridgeY = yFor(scoreAt(u))
    const py = (cy + 0.5) * BAYER_CELL
    if (py < Math.max(ridgeY, trigY) || py > H - padB) return 0
    const depth = (py - ridgeY) / Math.max(12, H - padB - ridgeY)
    return Math.max(0.06, 0.34 * Math.pow(1 - depth, 1.3))
  })
  const abovePath = fieldPath(cols, rows, (cx, cy) => {
    const u = (cx + 0.5) / cols
    const ridgeY = yFor(scoreAt(u))
    const py = (cy + 0.5) * BAYER_CELL
    if (py < ridgeY || py >= trigY) return 0
    const span = Math.max(6, trigY - ridgeY)
    const depth = (py - ridgeY) / span
    return Math.max(0.28, 0.92 * Math.pow(1 - depth * 0.55, 1.1))
  })

  const pts = []
  for (let i = 0; i <= 72; i++) {
    const u = i / 72
    pts.push(`${i === 0 ? "M" : "L"}${(u * W).toFixed(1)} ${yFor(scoreAt(u)).toFixed(1)}`)
  }
  const ridgeD = pts.join(" ")
  const trigLblY = trigY > 15 ? trigY - 3 : trigY + 9
  const trigLbl = threshold == null ? `AUTO ${cut}%` : `${cut}%`

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs>
      <clipPath id="os-tr-hi"><rect x="0" y="0" width="${W}" height="${Math.max(0, trigY)}"/></clipPath>
      <clipPath id="os-tr-lo"><rect x="0" y="${Math.max(0, trigY)}" width="${W}" height="${H}"/></clipPath>
      <filter id="os-tr-bloom" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="4.5"/></filter>
    </defs>
    ${grat}
    <path d="${belowPath}" fill="${HU}" filter="url(#os-tr-bloom)" opacity="0.12"/>
    <path d="${belowPath}" fill="${HU}" shape-rendering="crispEdges" opacity="0.52"/>
    <path d="${abovePath}" fill="${ACC}" filter="url(#os-tr-bloom)" opacity="0.25"/>
    <path d="${abovePath}" fill="${ACC}" shape-rendering="crispEdges" opacity="0.96"/>
    <path d="${ridgeD}" fill="none" stroke="${HU}" stroke-width="1.15" stroke-linejoin="round" opacity="0.62" clip-path="url(#os-tr-lo)"/>
    <path d="${ridgeD}" fill="none" stroke="${ACC}" stroke-width="1.35" stroke-linejoin="round" clip-path="url(#os-tr-hi)"/>
    <line x1="0" x2="${W}" y1="${trigY}" y2="${trigY}" stroke="rgb(255 255 255 / 0.34)" stroke-dasharray="2 2"/>
    <text x="${W - 4}" y="${trigLblY}" text-anchor="end" style="font:500 8.5px var(--font-mono);fill:rgb(255 255 255 / 0.58)">${trigLbl}</text>
    <line class="os-cursor" x1="-10" x2="-10" y1="0" y2="${H}" stroke="#f0f0f4" stroke-opacity="0.55"/>
  </svg>`
}

function renderHist(entries, threshold) {
  const W = 316
  const H = 96
  const padL = 20
  const top = 18
  const base = 78
  const bins = 20
  const plotW = W - padL
  const step = plotW / bins
  const bw = 10
  const counts = new Array(bins).fill(0)
  for (const e of entries) {
    const b = Math.min(bins - 1, Math.max(0, Math.floor((e.score / 100) * bins)))
    counts[b]++
  }
  const max = Math.max(4, ...counts)
  const yMax = Math.ceil(max / 10) * 10
  const plotH = base - top
  const cut = threshold == null ? 70 : threshold
  const isCustom = threshold != null
  const R = rampLevels(
    Math.ceil(plotH / BAYER_CELL) + BAYER_ORDER,
    Math.max(2, Math.round((plotH * 0.78) / BAYER_CELL)),
    0.86,
    0.16,
  )

  const grid = [0, Math.round(yMax / 2), yMax]
    .map((val) => {
      const y = Math.round(base - (val / yMax) * plotH) + 0.5
      return `<g>
        <line x1="${padL}" x2="${W}" y1="${y}" y2="${y}" stroke="rgb(255 255 255 / ${val === 0 ? "0.1" : "0.045"})" ${val ? 'stroke-dasharray="2 3"' : ""}/>
        <text x="${padL - 4}" y="${y + 3}" text-anchor="end" style="font:500 8.5px var(--font-mono);fill:var(--d-dim)">${val}</text>
      </g>`
    })
    .join("")

  let defs = ""
  let glow = ""
  let bars = ""
  counts.forEach((n, b) => {
    const h = n ? Math.max(4, Math.round((plotH * n) / yMax)) : 2
    const x = Math.round(padL + b * step + (step - bw) / 2)
    const y = base - h
    const lit = ((b + 0.5) / bins) * 100 >= cut
    const color = lit ? ACC : GREY
    defs += makePattern(`os-hb-${b}`, color, R, x, y)
    if (lit && n) glow += `<rect x="${x}" y="${y}" width="${bw}" height="${h}"/>`
    bars += `<g opacity="${lit ? 0.98 : 0.34}">
      <rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="url(#os-hb-${b})" shape-rendering="crispEdges"/>
      ${n ? `<rect x="${x}" y="${y}" width="${bw}" height="1.5" fill="${color}" shape-rendering="crispEdges"/>` : ""}
    </g>`
  })

  const cx = Math.round(padL + (cut / 100) * plotW) + 0.5
  const tagW = isCustom ? 32 : 36
  const tagX = Math.min(W - tagW / 2, Math.max(padL + tagW / 2, cx))
  const caliper = `<g>
    <line x1="${cx}" x2="${cx}" y1="${top - 4}" y2="${base}" stroke="${isCustom ? "#f2f2ef" : "rgb(255 255 255 / 0.48)"}" stroke-width="${isCustom ? 1.25 : 1}" ${isCustom ? "" : 'stroke-dasharray="2 2"'}/>
    <path d="M${cx - 3} ${top - 5} L${cx + 3} ${top - 5} L${cx} ${top - 1} Z" fill="${isCustom ? "#f2f2ef" : "rgb(255 255 255 / 0.55)"}"/>
    <rect x="${tagX - tagW / 2}" y="1" width="${tagW}" height="14" rx="3" fill="${isCustom ? "#f2f2ef" : "var(--d-control)"}" stroke="${isCustom ? "none" : "rgb(255 255 255 / 0.16)"}" stroke-width="0.75"/>
    <text x="${tagX}" y="11" text-anchor="middle" style="font:600 9px var(--font-mono);fill:${isCustom ? "#09090b" : "#c8c8d2"}">${isCustom ? cut + "%" : "AUTO"}</text>
  </g>`

  const xTicks = [0, 25, 50, 75, 100]
    .map(
      (t) =>
        `<text x="${padL + (t / 100) * plotW}" y="${H - 2}" text-anchor="${t === 0 ? "start" : t === 100 ? "end" : "middle"}" style="font:500 9px var(--font-mono);fill:var(--d-dim)">${t}</text>`,
    )
    .join("")

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs>
      <filter id="os-hb-bloom" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4.5"/></filter>
      ${defs}
    </defs>
    ${grid}
    <g fill="${ACC}" filter="url(#os-hb-bloom)" opacity="0.25">${glow}</g>
    ${bars}
    ${caliper}
    ${xTicks}
  </svg>`
}

// --- Boot & State ---
let state = await feedLensApi.storage.local.get(feedLensDefaults)
state.badges = feedLensNormalizeBadges(state.badges)
let selectedBadge = "ai"

const viewMonitor = document.getElementById("view-monitor")
const viewSettings = document.getElementById("view-settings")
const brandMark = document.getElementById("brand-mark")
const enabledEl = document.getElementById("enabled")
const viewMain = document.getElementById("view-main")
const monitorActions = document.getElementById("monitor-actions")
const kpiFlagged = document.getElementById("kpi-flagged")
const kpiSub = document.getElementById("kpi-sub")
const traceTip = document.getElementById("trace-tip")
const traceWrap = document.getElementById("trace-wrap")
const histWrap = document.getElementById("hist-wrap")
const sitesFieldset = document.getElementById("sites-fieldset")
const selectionEl = document.getElementById("selection")
const slider = document.getElementById("threshold")
const mode = document.getElementById("mode")
const output = document.getElementById("threshold-out")
const hint = document.getElementById("hint")

const SITE_ICONS = {
  x: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M12.2 1.5h2.2l-4.8 5.5 5.6 7.5h-4.4l-3.5-4.5-4 4.5H1.1l5.1-5.9L.8 1.5h4.5l3.1 4.1 3.8-4.1Zm-.8 11.7h1.2L4.7 2.8H3.4l8 10.4Z"/></svg>',
  linkedin:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.2 1.5A1.2 1.2 0 1 0 2.2 3.9a1.2 1.2 0 0 0 0-2.4ZM1.2 5.4h2.1v8.8H1.2V5.4Zm3.8 0h2v1.2h.03c.28-.53 1-1.4 2.32-1.4 2.48 0 2.95 1.63 2.95 3.75v5.25h-2.1V9.6c0-1.1-.02-2.5-1.52-2.5-1.52 0-1.75 1.19-1.75 2.42v4.68H5V5.4Z"/></svg>',
  reddit:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.2" cy="8.5" r="1.25"/><circle cx="12.8" cy="8.5" r="1.25"/><ellipse cx="8" cy="9.6" rx="4.7" ry="3.4"/><path d="M8 6.4 L8.9 3.6 L11 4.1" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11.6" cy="4.2" r="1"/><circle cx="6.2" cy="9.2" r=".8" fill="oklch(0.165 0.006 265)"/><circle cx="9.8" cy="9.2" r=".8" fill="oklch(0.165 0.006 265)"/></svg>',
  bluesky:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.6 2.5C5.4 3.8 7.3 6.5 8 7.9c.7-1.4 2.6-4.1 4.4-5.4 1.3-1 3.3-1.7 3.3.6 0 .5-.3 3.9-.5 4.4-.6 2-2.7 2.5-4.6 2.2 3.3.6 4.1 2.4 2.3 4.2-3.4 3.4-4.9-.9-5.3-2-.1-.2-.1-.3-.2-.3 0 0-.1.1-.2.3-.4 1.1-1.9 5.4-5.3 2-1.8-1.8-1-3.6 2.3-4.2-1.9.3-4-.2-4.6-2.2-.2-.5-.5-3.9-.5-4.4 0-2.3 2-1.6 3.3-.6Z"/></svg>',
  threads:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><path d="M10.7 7.6c0 2-1.1 3.2-2.9 3.2-1.3 0-2.2-.7-2.2-1.8 0-1.2 1-1.9 2.5-1.9 1.1 0 2 .3 2.6.9.2-2.1-.7-3.4-2.6-3.4-1.3 0-2.3.5-2.9 1.4"/><path d="M13.5 8.2c0 3.4-2.2 5.8-5.5 5.8-3.4 0-5.8-2.5-5.8-6s2.4-6 5.8-6c3.1 0 5.3 1.9 5.5 5.1"/></svg>',
  hn:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="1.8"/><path d="M5 4.2h1.4L8 7.5l1.6-3.3H11L8.7 8.8v3H7.3v-3L5 4.2Z" fill="oklch(0.165 0.006 265)"/></svg>',
  substack:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.5 1.5h11v1.7h-11V1.5Zm0 3.2h11v1.7h-11V4.7Zm0 3.2v6.6L8 11.4l5.5 3.1V7.9h-11Z"/></svg>',
  github:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 .5a7.5 7.5 0 0 0-2.37 14.62c.38.07.52-.16.52-.36v-1.4c-2.1.46-2.54-.89-2.54-.89-.34-.87-.84-1.1-.84-1.1-.68-.47.05-.46.05-.46.76.05 1.16.78 1.16.78.67 1.15 1.76.82 2.19.63.07-.49.26-.82.48-1.01-1.68-.19-3.44-.84-3.44-3.73 0-.82.29-1.5.78-2.02-.08-.19-.34-.96.07-2 0 0 .64-.2 2.08.77a7.2 7.2 0 0 1 3.78 0c1.44-.97 2.08-.77 2.08-.77.41 1.04.15 1.81.07 2 .49.52.78 1.2.78 2.02 0 2.9-1.76 3.54-3.45 3.73.27.23.51.69.51 1.39v2.06c0 .2.14.43.52.36A7.5 7.5 0 0 0 8 .5Z"/></svg>',
  medium:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><ellipse cx="4.3" cy="8" rx="3.4" ry="3.4"/><ellipse cx="10.2" cy="8" rx="1.8" ry="3.2"/><ellipse cx="13.7" cy="8" rx=".75" ry="2.9"/></svg>',
  youtube:
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="3.2" width="14" height="9.6" rx="2.6"/><path d="M6.6 5.9v4.2L10.3 8 6.6 5.9Z" fill="oklch(0.165 0.006 265)"/></svg>',
  quora:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="7.6" cy="7.5" r="4.6"/><path d="M9.6 10.1 L13 13.6"/></svg>',
}

// Build site toggles inside <fieldset> so disabling mirrors #enabled cleanly
for (const { id, label } of feedLensSites) {
  const row = document.createElement("label")
  row.className = "os-site-tog"
  row.htmlFor = id
  const input = document.createElement("input")
  input.type = "checkbox"
  input.id = id
  input.className = "sr-only"
  input.checked = Boolean(state[id])
  input.onchange = () => {
    state[id] = input.checked
    feedLensApi.storage.local.set({ [id]: input.checked })
  }
  const span = document.createElement("span")
  span.textContent = label
  row.append(input)
  if (SITE_ICONS[id]) row.append(svgNode(SITE_ICONS[id]))
  row.append(span)
  sitesFieldset.append(row)
}

function renderThreshold(value) {
  const custom = value != null
  slider.hidden = !custom
  mode.textContent = custom ? "Reset" : "Customize"
  output.textContent = custom ? value + "%" : ""
  hint.hidden = !custom
  hint.textContent = custom ? "AI and Assisted scores count together." : ""
  if (custom) {
    slider.value = value
    slider.setAttribute("aria-valuetext", value + "%")
  }
}

function renderMonitor() {
  const entries = todayEntries(state.scanLog)
  const flagged = entries.filter((e) => isFlagged(e, state.threshold)).length
  const pct = entries.length ? Math.round((flagged * 100) / entries.length) : 0

  brandMark.replaceChildren(svgNode(brandMarkSVG(state.enabled)))
  enabledEl.checked = !enabledEl.disabled && state.enabled
  sitesFieldset.disabled = !state.enabled
  selectionEl.checked = !selectionEl.disabled && state.selection

  kpiFlagged.textContent = String(flagged)
  kpiSub.textContent = entries.length
    ? `${pct}% of ${entries.length} scanned`
    : "0 scanned"
  traceTip.textContent = state.enabled ? "24h peak" : ""
  traceWrap.replaceChildren(svgNode(renderTrace(entries, state.enabled, state.threshold)))
  histWrap.replaceChildren(svgNode(renderHist(entries, state.threshold)))
  renderThreshold(state.threshold)
}

// Trace hover probe
traceWrap.addEventListener("pointermove", (ev) => {
  const entries = todayEntries(state.scanLog)
  if (!state.enabled || !entries.length) return
  const rect = traceWrap.getBoundingClientRect()
  const u = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width))
  const idx = Math.min(23, Math.floor(u * 24))
  const now = Date.now()
  const hourMs = 60 * 60 * 1000
  const inHour = entries.filter(
    (e) => Math.max(0, Math.min(23, 23 - Math.floor((now - e.t) / hourMs))) === idx,
  )
  const peak = inHour.length ? Math.max(...inHour.map((e) => e.score)) : 0
  const fl = inHour.filter((e) => isFlagged(e, state.threshold)).length
  const hLabel = String(new Date(now - (23 - idx) * hourMs).getHours()).padStart(2, "0")
  traceTip.textContent = `${hLabel}:00 · peak ${peak}% · ${fl}/${inHour.length}`
  const cur = traceWrap.querySelector(".os-cursor")
  if (cur) {
    const cx = (u * 316).toFixed(1)
    cur.setAttribute("x1", cx)
    cur.setAttribute("x2", cx)
  }
})
traceWrap.addEventListener("pointerleave", () => {
  traceTip.textContent = state.enabled ? "24h peak" : ""
  const cur = traceWrap.querySelector(".os-cursor")
  if (cur) {
    cur.setAttribute("x1", "-10")
    cur.setAttribute("x2", "-10")
  }
})

enabledEl.onchange = () => {
  state.enabled = enabledEl.checked
  feedLensApi.storage.local.set({ enabled: state.enabled })
  renderMonitor()
}

selectionEl.onchange = () => {
  state.selection = selectionEl.checked
  feedLensApi.storage.local.set({ selection: state.selection })
}

function setThreshold(val) {
  state.threshold = val
  feedLensApi.storage.local.set({ threshold: val })
  renderMonitor()
}
mode.onclick = () => setThreshold(slider.hidden ? 70 : null)
slider.oninput = () => setThreshold(slider.valueAsNumber)

// --- Badge Settings View ---
const badgeTabsEl = document.getElementById("badge-tabs")
const bShow = document.getElementById("b-show")
const bLabel = document.getElementById("b-label")
const bClear = document.getElementById("b-clear")
const bScore = document.getElementById("b-score")
const bOpacity = document.getElementById("b-opacity")
const bOpacityOut = document.getElementById("b-opacity-out")
const bTint = document.getElementById("b-tint")
const bTintOut = document.getElementById("b-tint-out")
const resetBadgesBtn = document.getElementById("reset-badges")

function badgePreviewStyle(color, tintPct, opacityPct) {
  const bg = `color-mix(in srgb, ${color} ${tintPct}%, transparent)`
  return `color:${color};background-color:${bg};opacity:${opacityPct / 100};${feedLensBadgeOutline(state.badgeOutline)}`
}

function renderSettings() {
  document.querySelectorAll("[data-badge-outline]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.badgeOutline === state.badgeOutline))
  })
  document.querySelectorAll("[data-icon-style]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.iconStyle === state.iconStyle))
  })

  const iconSet = state.iconStyle === "classic" ? CLASSIC_SVG : CRT_SVG
  badgeTabsEl.replaceChildren()
  for (const { key, title, color, sample } of BADGE_META) {
    const cfg = state.badges[key]
    const lbl = cfg.label.trim()
    const score = key === "human" && state.threshold != null ? 100 - sample : sample
    const text = (cfg.showScore ? `${lbl} ${score}%` : lbl).trim()
    const iconOnly = !text
    const cap = !cfg.show ? "Hidden" : iconOnly ? title : ""
    const tab = document.createElement("button")
    tab.type = "button"
    tab.className = "os-badge-tab"
    tab.setAttribute("role", "tab")
    tab.dataset.selectBadge = key
    tab.setAttribute("aria-selected", String(key === selectedBadge))
    tab.onclick = () => {
      selectedBadge = key
      renderSettings()
    }

    const preview = document.createElement("span")
    preview.className = iconOnly ? "pv-badge icon-only" : "pv-badge"
    preview.style.cssText = badgePreviewStyle(color, cfg.tint, cfg.show ? cfg.opacity : 32)
    preview.append(svgNode(iconSet[key]))
    if (text) {
      const label = document.createElement("span")
      label.className = "lbl"
      label.textContent = text
      preview.append(label)
    }
    tab.append(preview)
    if (cap) {
      const caption = document.createElement("small")
      caption.textContent = cap
      tab.append(caption)
    }
    badgeTabsEl.append(tab)
  }

  const cur = state.badges[selectedBadge]
  bShow.checked = cur.show
  if (document.activeElement !== bLabel) bLabel.value = cur.label
  bScore.checked = cur.showScore
  bOpacity.value = cur.opacity
  bOpacityOut.textContent = cur.opacity + "%"
  bTint.value = cur.tint
  bTintOut.textContent = cur.tint + "%"
}

function saveBadges() {
  feedLensApi.storage.local.set({ badges: state.badges })
  renderSettings()
}

bShow.onchange = () => {
  state.badges[selectedBadge].show = bShow.checked
  saveBadges()
}
bLabel.oninput = () => {
  state.badges[selectedBadge].label = bLabel.value
  saveBadges()
}
bClear.onclick = () => {
  bLabel.value = ""
  state.badges[selectedBadge].label = ""
  saveBadges()
  bLabel.focus()
}
bScore.onchange = () => {
  state.badges[selectedBadge].showScore = bScore.checked
  saveBadges()
}
bOpacity.oninput = () => {
  state.badges[selectedBadge].opacity = bOpacity.valueAsNumber
  saveBadges()
}
bTint.oninput = () => {
  state.badges[selectedBadge].tint = bTint.valueAsNumber
  saveBadges()
}

document.querySelectorAll("[data-icon-style]").forEach((btn) => {
  btn.onclick = () => {
    state.iconStyle = btn.dataset.iconStyle
    feedLensApi.storage.local.set({ iconStyle: state.iconStyle })
    renderSettings()
  }
})

document.querySelectorAll("[data-badge-outline]").forEach((btn) => {
  btn.onclick = () => {
    state.badgeOutline = btn.dataset.badgeOutline
    feedLensApi.storage.local.set({ badgeOutline: state.badgeOutline })
    renderSettings()
  }
})

resetBadgesBtn.onclick = () => {
  state.iconStyle = feedLensDefaults.iconStyle
  state.badgeOutline = feedLensDefaults.badgeOutline
  state.badges = feedLensNormalizeBadges(null)
  feedLensApi.storage.local.set({
    iconStyle: state.iconStyle,
    badgeOutline: state.badgeOutline,
    badges: state.badges,
  })
  renderSettings()
}

document.getElementById("open-settings").onclick = () => {
  viewMain.hidden = true
  viewSettings.hidden = false
  renderSettings()
}
document.getElementById("close-settings").onclick = () => {
  viewSettings.hidden = true
  viewMain.hidden = false
  renderMonitor()
}

// Live-update monitor when scans arrive while popup is open
feedLensApi.storage.local.onChanged.addListener((changes) => {
  if (changes.scanLog) {
    state.scanLog = changes.scanLog.newValue || []
    if (!viewMain.hidden && !viewMonitor.hidden) renderMonitor()
  }
})

// --- First-run onboarding + HuggingFace INT4 weight download ---
const viewOnboard = document.getElementById("view-onboard")
const obHeroMark = document.getElementById("ob-hero-mark")
const obBadges = document.getElementById("ob-badges")
const obBtn = document.getElementById("ob-btn")
const obSkip = document.getElementById("ob-skip")
const modelDl = document.getElementById("model-dl")
const dlStatus = document.getElementById("dl-status")
const dlBar = document.getElementById("dl-bar")
const dlFill = document.getElementById("dl-fill")
const clearModelBtn = document.getElementById("clear-model")

function initOnboardingVisuals() {
  brandMark.replaceChildren(svgNode(brandMarkSVG(false)))
  obHeroMark.replaceChildren(svgNode(brandMarkSVG(true)))
  obBadges.replaceChildren()
  const iconSet = state.iconStyle === "classic" ? CLASSIC_SVG : CRT_SVG
  for (const { key, color } of BADGE_META) {
    const cfg = state.badges[key]
    const span = document.createElement("span")
    span.className = "pv-badge"
    span.style.cssText = badgePreviewStyle(color, cfg.tint, cfg.opacity)
    span.append(svgNode(iconSet[key]))
    const lbl = document.createElement("span")
    lbl.className = "lbl"
    lbl.textContent = cfg.label
    span.append(lbl)
    obBadges.append(span)
  }
}

const engineStatus = document.getElementById("engine-status")
const meter = document.getElementById("load-meter")
meter.append(svgNode(`<svg viewBox="0 0 316 16" aria-hidden="true">
  <defs>${makePattern("load", "#efab42", rampLevels(8, 7, .3, 1))}</defs>
  <rect width="316" height="16" fill="url(#load)" opacity=".15"/>
  <rect id="loaded" width="0" height="16" fill="url(#load)"/>
</svg>`))

function showEngineStatus({ phase, percent } = {}) {
  const loading = phase === "loading"
  engineStatus.hidden = !loading && phase !== "scanning" && phase !== "error"
  engineStatus.querySelector("span").textContent = loading ? "Loading model"
    : phase === "error" ? "Scan failed. Try reloading the tab." : "Scanning locally…"
  engineStatus.querySelector("output").textContent = loading ? percent + "%" : ""
  meter.hidden = !loading
  if (loading) meter.querySelector("#loaded").setAttribute("width", percent + "%")
}

feedLensApi.storage.session.onChanged.addListener(({ engineStatus }) => {
  if (engineStatus) showEngineStatus(engineStatus.newValue)
})
showEngineStatus((await feedLensApi.storage.session.get("engineStatus")).engineStatus)

function showMonitor(ready) {
  viewOnboard.hidden = true
  obSkip.hidden = true
  monitorActions.hidden = false
  modelDl.hidden = ready
  viewMonitor.disabled = enabledEl.disabled = selectionEl.disabled = !ready
  viewMonitor.hidden = false
  renderMonitor()
}

function showProgress({ cachedBytes, totalBytes }) {
  const pct = Math.floor(cachedBytes * 100 / totalBytes)
  dlBar.hidden = false
  dlFill.style.width = pct + "%"
  dlStatus.textContent = `${pct}% of ${(totalBytes / 1e9).toFixed(1)} GB`
}

async function refreshModelStatus() {
  viewSettings.hidden = true
  viewMain.hidden = false
  try {
    const status = await getModelStatus()
    clearModelBtn.hidden = status.source !== "cache" || !status.cachedBytes
    if (status.ready) {
      showMonitor(true)
      return
    }
    if (status.cachedBytes) {
      showProgress(status)
      obBtn.textContent = "Resume & start scanning"
    }
  } catch (err) {
    dlStatus.textContent = err.message
  }

  initOnboardingVisuals()
  monitorActions.hidden = true
  viewMonitor.hidden = true
  viewOnboard.hidden = false
  modelDl.hidden = false
  obSkip.hidden = false
}

obSkip.onclick = () => {
  showMonitor(false)
  obBtn.focus()
}

obBtn.onclick = async () => {
  obBtn.disabled = true
  obSkip.hidden = true
  clearModelBtn.disabled = true
  obBtn.textContent = "Downloading… Keep this popup open"
  try {
    await downloadAllWeights(showProgress)
    await feedLensApi.storage.local.set({ enabled: true })
    state.enabled = true
    clearModelBtn.hidden = false
    showMonitor(true)
  } catch (err) {
    dlStatus.textContent = err.message
    obBtn.textContent = "Retry download"
    obBtn.disabled = false
    obSkip.hidden = viewOnboard.hidden
  } finally {
    clearModelBtn.disabled = false
  }
}

clearModelBtn.onclick = async () => {
  await feedLensApi.storage.local.set({ enabled: false, selection: false })
  await clearModelCache()
  location.reload()
}

refreshModelStatus()
