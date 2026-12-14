;(() => {
  if (globalThis.feedLens) return
  const api = globalThis.browser ?? chrome

  const BAYER_CELL = 2
  const BAYER_ORDER = 4
  const BAYER_4X4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ].map((v) => (v + 0.5) / 16)

  function ditherRows(rows) {
    let d = ""
    for (let y = 0; y < rows.length; y++) {
      const level = rows[y]
      const off = (y % BAYER_ORDER) * BAYER_ORDER
      for (let x = 0; x < BAYER_ORDER; x++) {
        if (level > BAYER_4X4[off + x]) d += `M${x} ${y}h1v1h-1z`
      }
    }
    return d
  }

  function flatLevels(level) {
    return Array(BAYER_ORDER).fill(level)
  }

  function makePattern(id, color, rows) {
    return `<pattern id="${id}" width="${BAYER_ORDER * BAYER_CELL}" height="${rows.length * BAYER_CELL}" patternUnits="userSpaceOnUse" shape-rendering="crispEdges"><path d="${ditherRows(rows)}" transform="scale(${BAYER_CELL})" fill="${color}"/></pattern>`
  }

  function polar(cx, cy, r, deg) {
    const a = (deg * Math.PI) / 180
    return `${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`
  }

  function sector(cx, cy, inner, outer, from, to) {
    const large = to - from > 180 ? 1 : 0
    return `M${polar(cx, cy, outer, from)}A${outer} ${outer} 0 ${large} 1 ${polar(cx, cy, outer, to)}L${polar(cx, cy, inner, to)}A${inner} ${inner} 0 ${large} 0 ${polar(cx, cy, inner, from)}Z`
  }

  function oscGaugeSVG(uid, value, color, thr) {
    const W = 256, H = 146, segs = 30, span = 180, start = -90, cx = W / 2, cy = 124
    const outer = 100, thick = 24, inner = outer - thick, mid = outer - thick / 2
    const step = span / segs, gap = ((2.2 / mid) * 180) / Math.PI
    const filled = Math.min(1, Math.max(0, value / 100)) * segs
    const active = Math.ceil(filled - 1e-6)
    const blocks = Array.from({ length: segs }, (_, i) => ({
      i,
      from: start + i * step + gap / 2,
      to: start + (i + 1) * step - gap / 2,
    }))
    const levelFor = (i) =>
      Math.max(0.28, 0.94 - ((active - 1 - i) / Math.max(10, segs * 0.72)) * 0.64)
    const lit = blocks.slice(0, active)
    const levels = [
      ...new Set(lit.slice(0, -1).map(({ i }) => Math.round(levelFor(i) * 16) / 16)),
    ]
    const litPath = ({ i, from, to }) =>
      i === active - 1
        ? sector(
            cx,
            cy,
            inner - 1,
            outer + 3,
            from,
            Math.max(from + 0.6, from + (to - from) * Math.min(1, filled - i)),
          )
        : sector(cx, cy, inner, outer, from, to)

    const a = start + (span * thr) / 100
    const rad = (a * Math.PI) / 180
    const lx = Math.max(14, Math.min(W - 14, cx + (outer + 16) * Math.sin(rad)))
    const ly = Math.min(cy - 6, cy - (outer + 16) * Math.cos(rad))
    const caliper = `<g>
      <path d="${sector(cx, cy, inner - 4, outer + 7, a - 0.55, a + 0.55)}" fill="#f2f2ef" stroke="#101014" stroke-width="1" stroke-linejoin="round"/>
      <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" style="font:600 9px 'Azeret Mono',ui-monospace,monospace;fill:#f2f2ef">${thr}%</text>
    </g>`
    const ends = [-1, 1]
      .map(
        (s, j) =>
          `<text x="${cx + s * mid}" y="${cy + 16}" text-anchor="middle" style="font:500 9px 'Azeret Mono',ui-monospace,monospace;fill:oklch(0.69 0.006 265)">${j ? 100 : 0}</text>`,
      )
      .join("")

    return `<svg class="g-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>${levels.map((l) => makePattern(`${uid}-${Math.round(l * 16)}`, color, flatLevels(l))).join("")}</defs>
      <g fill="rgb(255 255 255 / 0.045)">${blocks.map((b) => `<path d="${sector(cx, cy, inner, outer, b.from, b.to)}"/>`).join("")}</g>
      <g fill="${color}" style="filter:blur(5px)" opacity="0.25">${lit.map((b) => `<path d="${litPath(b)}"/>`).join("")}</g>
      ${lit.map((b) => `<path d="${litPath(b)}" shape-rendering="crispEdges" fill="${b.i === active - 1 ? color : `url(#${uid}-${Math.round(levelFor(b.i) * 16)})`}"/>`).join("")}
      ${caliper}
      ${ends}
    </svg>`
  }

  function hbarSVG(id, val, color, W = 122, H = 8) {
    const w = Math.max(0, Math.round((val / 100) * W))
    return `<svg class="hb-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>${makePattern(id, color, flatLevels(0.58))}</defs>
      <rect width="${W}" height="${H}" rx="1.5" fill="rgb(255 255 255 / 0.05)"/>
      ${w ? `<rect width="${w}" height="${H}" rx="1.5" fill="url(#${id})" shape-rendering="crispEdges"/><rect x="${Math.max(0, w - 2)}" width="2" height="${H}" rx="0.5" fill="${color}"/>` : ""}
    </svg>`
  }

  function svgNode(markup) {
    const svg = markup.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ')
    const parsed = new DOMParser().parseFromString(svg, "image/svg+xml")
    return document.importNode(parsed.documentElement, true)
  }

  function element(tag, className, ...children) {
    const node = document.createElement(tag)
    if (className) node.className = className
    node.append(...children)
    return node
  }

  let uidSeq = 0

  const verdicts = {
    human: {
      label: "Human",
      color: "#11765f",
      light: "#34d399",
      crt: '<rect x="0" y="4" width="10" height="2"/>',
      classic:
        "M3 9a7 7 0 0 1 14 0M6 17c1-2 1-5 1-8a3 3 0 0 1 6 0c0 3 0 6 1 8M3 14l.5-2M10 9c0 4 0 7-1 9M17 12l.5 2",
    },
    ai: {
      label: "AI",
      color: "#c62c36",
      light: "#f26d6b",
      crt: '<rect x="0" y="1" width="10" height="2"/><rect x="0" y="4" width="10" height="2"/><rect x="0" y="7" width="10" height="2"/>',
      classic:
        "M10 2v3M4 5h12a2 2 0 0 1 2 2v9H2V7a2 2 0 0 1 2-2ZM7 9v1m6-1v1m-6 3h6",
    },
    ai_edited: {
      label: "Assisted",
      color: "#9b5800",
      light: "#efab42",
      crt: '<rect x="2" y="2" width="6" height="2"/><rect x="0" y="6" width="10" height="2"/>',
      classic: "M8 3Q8 10 1 10Q8 10 8 18Q8 10 15 10Q8 10 8 3ZM16 1v6m-3-3h6",
    },
    pending: {
      label: "Checking selection…",
      color: "#505a69",
      light: "#ccd1db",
      crt: '<rect x="1" y="4" width="2" height="2"/><rect x="4" y="4" width="2" height="2"/><rect x="7" y="4" width="2" height="2"/>',
      classic: "M4 10h.01M10 10h.01M16 10h.01",
    },
    profile: {
      color: "#505a69",
      light: "#ccd1db",
      crt: '<rect x="0" y="2" width="10" height="2"/><rect x="0" y="6" width="10" height="2"/>',
      classic: "M3 7h14M3 13h14",
    },
    error: {
      label: "Unavailable",
      color: "#606672",
      light: "#bcc4cf",
      crt: '<rect x="0" y="1" width="4" height="2"/><rect x="4" y="4" width="2" height="2"/><rect x="6" y="7" width="4" height="2"/>',
      classic: "M10 5v6m0 3v1M10 2a8 8 0 1 0 .01 0",
    },
  }

  function hasEnoughWords(text) {
    return text.split(/\s+/, 50).length === 50
  }

  function verdict(report, threshold) {
    if (report.pending) return "pending"
    if (report.error) return "error"
    if (threshold == null) return report.verdict
    const [, ai, edited] = report.probs
    if (ai + edited < threshold / 100) return "human"
    return ai >= edited ? "ai" : "ai_edited"
  }

  function fontFaceCSS() {
    if (!api?.runtime?.getURL) return ""
    const uiUrl = api.runtime.getURL("fonts/plus-jakarta-sans-latin.woff2")
    const monoUrl = api.runtime.getURL("fonts/azeret-mono-latin.woff2")
    return `
      @font-face{font-family:"Plus Jakarta Sans";src:url("${uiUrl}") format("woff2");font-weight:400 600;font-style:normal;font-display:swap}
      @font-face{font-family:"Azeret Mono";src:url("${monoUrl}") format("woff2");font-weight:400 600;font-style:normal;font-display:swap}
    `
  }

  function badgeIconSVG(kind, iconStyle) {
    const v = verdicts[kind] || verdicts.error
    if (iconStyle === "classic") {
      return `<svg class="ico" width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${v.classic}"/></svg>`
    }
    return `<svg class="ico" width="10" height="10" viewBox="0 0 10 10" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${v.crt}</svg>`
  }

  function display(node, report, threshold, range, prefs) {
    const kind = report.profile ? "profile" : verdict(report, threshold)
    const v = verdicts[kind] || verdicts.error
    const customCfg =
      !report.profile && !range && prefs?.badges?.[kind]
        ? prefs.badges[kind]
        : null
    if (customCfg && customCfg.show === false) return null

    const iconStyle = prefs?.iconStyle === "classic" ? "classic" : "crt"
    const host = document.createElement("feed-lens-result")
    const shadow = host.attachShadow({ mode: "open" })
    const [r, g, b] = getComputedStyle(node)
      .color.match(/[\d.]+/g)
      .map(Number)
    const dark = 0.2126 * r + 0.7152 * g + 0.0722 * b > 145
    const tint = dark ? v.light : v.color

    const label = report.profile
      ? (report.profile === 1 ? "1 post scanned" : `${report.profile} posts scanned`)
      : v.label
    const customLabel =
      customCfg && typeof customCfg.label === "string"
        ? customCfg.label.trim()
        : label
    let scores, badgePercent
    if (report.probs) {
      const [human, ai, ai_edited] = report.probs
      scores = { ai, ai_edited, human }
      // Never round a combined score up across a custom cutoff.
      badgePercent = threshold == null
        ? Math.round(100 * scores[kind])
        : Math.floor(100 * (ai + ai_edited))
    }
    const scoreSuffix = customCfg?.showScore && scores ? ` ${badgePercent}%` : ""
    const pending = report.pending && !range
    const badgeText = pending ? report.pending : (customLabel + scoreSuffix).trim()
    const iconOnly = !badgeText
    const opacity = customCfg ? (customCfg.opacity ?? 100) / 100 : 1
    const fillTint = customCfg ? (customCfg.tint ?? 11) : 11

    const uid = `te${++uidSeq}`

    const style = document.createElement("style")
    style.textContent = `
      ${fontFaceCSS()}
      :host{position:absolute;inset:auto;z-index:2147483646;display:block;width:max-content;line-height:1;direction:ltr}
      button,aside{font-family:"Plus Jakarta Sans",system-ui,-apple-system,sans-serif;text-align:left;letter-spacing:normal;text-transform:none;box-sizing:border-box;-webkit-font-smoothing:antialiased}
      button{
        display:inline-flex;align-items:center;justify-content:center;gap:4px;
        height:18px;padding:${iconOnly ? "0" : "0 5px"};${iconOnly ? "width:18px;" : ""}
        border:0;cursor:pointer;white-space:nowrap;
        font:600 9px/1 "Azeret Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
        letter-spacing:.02em;text-transform:uppercase;
        text-box-trim:trim-both;text-box-edge:cap alphabetic;
        color:${tint};opacity:${opacity};
        background-color:color-mix(in srgb,currentColor ${fillTint}%,transparent);
        ${range ? "" : feedLensBadgeOutline(prefs?.badgeOutline, dark ? 68 : 62)}
        transition:background-color 140ms ease-out,opacity 140ms ease-out;
      }
      button .lbl{margin-inline-end:-0.02em}
      :host([data-compact]) button{width:18px;padding:0}
      :host([data-compact]) button .lbl{display:none}
      button:hover,button:focus-visible,button:has(+ :popover-open){
        opacity:1;
        background-color:color-mix(in srgb,currentColor ${Math.min(28, fillTint + 11)}%,transparent);
      }
      button:focus-visible{outline:2px solid currentColor;outline-offset:1px}
      .ico{display:block;flex:none}
      button:disabled{cursor:default}
      @media (prefers-reduced-motion:no-preference){
        button:disabled .ico{animation:scan-dots 900ms steps(3,end) 8}
        @keyframes scan-dots{from{clip-path:inset(0 70% 0 0)}to{clip-path:inset(0 -30% 0 0)}}
      }
      aside{
        position:fixed;inset:auto;margin:0;overflow:auto;
        max-height:calc(100vh - 20px);width:min(288px,calc(100vw - 20px));
        padding:6px;border-radius:12px;
        color:#f4f4f6;background:oklch(0.165 0.006 265);
        border:1px solid rgb(255 255 255 / 0.11);
        box-shadow:0 12px 36px rgb(0 0 0 / 0.55);
        white-space:normal;color-scheme:dark;
        display:flex;flex-direction:column;gap:6px;
      }
      aside:not(:popover-open){display:none}
      @media (prefers-reduced-motion:no-preference){
        aside:popover-open{animation:open-panel 190ms cubic-bezier(.23,1,.32,1);transform-origin:center var(--origin)}
        aside:popover-open footer{animation:show-row 180ms ease-out backwards}
        aside:popover-open footer:nth-child(2){animation-delay:35ms}
        aside:popover-open footer:nth-child(3){animation-delay:70ms}
        @keyframes open-panel{from{opacity:0;transform:scale(.96)}}
        @keyframes show-row{from{opacity:0;transform:translateY(5px)}}
      }
      .well{
        border-radius:6px;background:oklch(0.19 0.006 265);
        box-shadow:inset 0 0 0 1px rgb(255 255 255 / 0.08);
        padding:10px;
      }
      .gauge-well{position:relative;display:flex;flex-direction:column;align-items:center;padding:8px 6px 10px}
      .g-wrap{position:relative;width:256px;height:146px}
      .g-svg{display:block}
      .g-read{
        position:absolute;left:0;right:0;bottom:14px;
        display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;
      }
      strong{
        font:600 32px/1 "Plus Jakarta Sans",system-ui,sans-serif;
        letter-spacing:-0.04em;font-variant-numeric:tabular-nums;color:#f4f4f6;
      }
      .cap{font:500 9.5px/1.2 "Azeret Mono",ui-monospace,monospace;color:oklch(0.74 0.006 265);text-transform:uppercase;letter-spacing:.03em}
      .delta{font:500 9.5px/1.2 "Azeret Mono",ui-monospace,monospace;color:oklch(0.69 0.006 265)}
      .rows{display:flex;flex-direction:column;gap:7px}
      footer{
        display:grid;grid-template-columns:76px 1fr 32px;align-items:center;gap:8px;
        font:500 10.5px/1 "Azeret Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums;text-align:right;
      }
      footer span{text-align:left;color:var(--dot)}
      .hb-svg{display:block;width:100%;height:8px}
      .note{padding:2px 6px 4px;font:500 10px/1.35 "Azeret Mono",ui-monospace,monospace;color:oklch(0.69 0.006 265)}
      .err{padding:8px 10px;font-size:12px;line-height:1.4;color:#d0d0d8}
    `
    const button = document.createElement("button")
    button.type = "button"
    button.setAttribute("aria-label", `Turing Eyes · ${label}`)
    button.setAttribute("aria-haspopup", "dialog")
    button.append(svgNode(badgeIconSVG(kind, iconStyle)))
    if (badgeText) button.append(element("span", "lbl", badgeText))

    if (pending) {
      host.dataset.pending = ""
      button.disabled = true
      button.removeAttribute("aria-haspopup")
      button.setAttribute("aria-label", `Turing Eyes · ${report.pending}`)
      shadow.append(style, button)
      return host
    }

    const panel = document.createElement("aside")
    panel.setAttribute("popover", "auto")
    panel.setAttribute("role", "dialog")
    panel.setAttribute("aria-label", `Turing Eyes · ${label}`)
    shadow.append(style, button, panel)

    function position() {
      const rect = (range ?? button).getBoundingClientRect()
      const { offsetWidth: width, offsetHeight: height } = panel
      const below = rect.bottom + 6
      const top =
        below + height <= innerHeight - 10 ? below : rect.top - height - 6
      panel.style.setProperty("--origin", top === below ? "top" : "bottom")
      panel.style.top =
        Math.max(10, Math.min(top, innerHeight - height - 10)) + "px"
      panel.style.left =
        Math.max(
          10,
          Math.min(
            rect.left + (rect.width - width) / 2,
            innerWidth - width - 10,
          ),
        ) + "px"
    }

    function show() {
      panel.showPopover()
      position()
      const controller = new AbortController()
      const options = { capture: true, signal: controller.signal }
      if (range) {
        window.addEventListener("scroll", position, options)
        window.addEventListener("resize", position, options)
      } else host.positionPanel = position
      const removal = new MutationObserver(() => {
        if (!panel.matches(":popover-open")) close()
      })
      function close() {
        delete host.positionPanel
        removal.disconnect()
        controller.abort()
        if (range)
          queueMicrotask(() => {
            host.remove()
            if (selectionHost === host) selectionHost = undefined
          })
      }
      removal.observe(document, { childList: true, subtree: true })
      panel.addEventListener("beforetoggle", close, {
        signal: controller.signal,
      })
    }

    button.popoverTargetElement = panel
    button.onclick = (event) => {
      event.preventDefault()
      if (panel.matches(":popover-open")) panel.hidePopover()
      else show()
    }

    function appendBreakdown(totals, total) {
      const box = document.createElement("div")
      box.className = "well rows"
      let idx = 0
      for (const [key, count] of Object.entries(totals)) {
        const pct = total ? Math.round((count * 100) / total) : 0
        const row = document.createElement("footer")
        row.style.setProperty("--dot", verdicts[key].light)
        row.append(
          element("span", "", verdicts[key].label),
          svgNode(hbarSVG(`${uid}-hb-${idx++}`, pct, verdicts[key].light)),
          report.profile ? String(count) : pct + "%",
        )
        box.append(row)
      }
      panel.append(box)
    }

    if (report.pending) panel.append(element("div", "well", v.label))
    else if (report.profile) {
      panel.append(element("small", "note", label))
      appendBreakdown(report.totals, report.profile)
    } else if (report.error) {
      const err = document.createElement("div")
      err.className = "well err"
      err.textContent = report.error
      panel.append(err)
    } else {
      const auto = threshold == null
      const cutoff = auto ? Number((100 * report.aiCutoff).toFixed(2)) : threshold
      const value = auto ? 100 * report.aiScore : badgePercent
      const rounded = Math.round(value)
      const roundsAcrossCutoff = value < cutoff && rounded >= cutoff
      const percent = roundsAcrossCutoff ? Math.floor(value * 100) / 100 : rounded
      const caption = auto ? "AI score" : "Combined AI"
      const gauge = svgNode(oscGaugeSVG(`${uid}-g`, value, v.light, cutoff))
      const readout = element("div", "g-read",
        element("strong", "", `${percent}%`),
        element("span", "cap", caption),
      )
      if (auto && scores.ai_edited > scores.ai && value >= cutoff) {
        readout.append(element("span", "delta", "Assisted outweighs AI"))
      } else if (!auto) {
        const delta = percent - cutoff
        readout.append(element("span", "delta", `${delta >= 0 ? "+" : ""}${delta} vs cutoff`))
      }
      panel.setAttribute("aria-label", `Turing Eyes · ${label} · AI cutoff ${cutoff}%`)
      panel.append(element("div", "well gauge-well", element("div", "g-wrap", gauge, readout)))
      appendBreakdown(scores, 1)
      if (report.sections > 1) {
        const note = document.createElement("small")
        note.className = "note"
        note.textContent = `${report.sections} sections weighted by length`
        panel.append(note)
      }
    }

    if (scores || report.profile) {
      panel.append(element("small", "note", "No detector can prove who wrote a text. Never use a result as the only evidence against anyone."))
    }

    host.onclick = (event) => event.stopPropagation()
    host.onkeydown = (event) => event.stopPropagation()
    if (range) {
      button.remove()
      document.documentElement.append(host)
      show()
    }
    return host
  }

  async function detect(text) {
    try {
      return (
        (await api.runtime.sendMessage({ text })) ?? {
          error: "The detector did not respond.",
        }
      )
    } catch {
      return { error: "The detector disconnected. Reload this tab." }
    }
  }

  let selectionHost
  async function checkSelection(text) {
    const selection = getSelection()
    const range =
      selection?.rangeCount && !selection.isCollapsed
        ? selection.getRangeAt(0).cloneRange()
        : document.activeElement
    selectionHost?.remove()
    text = text.trim()
    if (!hasEnoughWords(text)) {
      selectionHost = display(
        document.body,
        { error: "Select at least 50 words." },
        null,
        range,
      )
      return
    }
    const pending = display(document.body, { pending: true }, null, range)
    selectionHost = pending
    const report = await detect(text)
    const { threshold, iconStyle, badges } = await api.storage.local.get({
      threshold: null,
      iconStyle: "crt",
      badges: null,
    })
    if (!pending.isConnected) return
    pending.remove()
    selectionHost = display(document.body, report, threshold, range, {
      iconStyle,
      badges,
    })
  }

  globalThis.feedLens = {
    verdict,
    display,
    detect,
    hasEnoughWords,
    checkSelection,
  }
})()
