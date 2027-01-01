const api = globalThis.browser ?? chrome
let opening

async function scan(text, tabId) {
  // hasDocument() can turn true before the new page registers its listener.
  opening ??= (async () => {
    if (!(await api.offscreen.hasDocument()))
      await api.offscreen.createDocument({
        url: "engine.html",
        reasons: ["WORKERS"],
        justification: "Share one local WebGPU detector across feed tabs.",
      })
  })().finally(() => { opening = undefined })
  await opening
  return api.runtime.sendMessage({ target: "engine", text, tabId })
}

async function scanInBackground(text, tabId) {
  // Firefox suspends an idle event page even when its worker is computing.
  // Report slow scans in the toolbar until the shared queue drains.
  if (!text) return runDetector(text, tabId)
  if (!pending.length) {
    const start = Date.now()
    progress = setInterval(() => {
      const seconds = Math.floor((Date.now() - start) / 1000)
      api.action.setTitle({
        title: `Turing Eyes · Checking locally (${seconds}s)`,
      })
    }, 15000)
  }
  try {
    return await runDetector(text, tabId)
  } finally {
    if (!pending.length) clearInterval(progress)
  }
}

// Keep a rolling 24-hour local score log for the Oscilloscope popup readout.
const DAY_MS = 24 * 60 * 60 * 1000
const MAX_LOG = 480
let logQueue = Promise.resolve()
function logScan(report) {
  if (!report || report.error || !Array.isArray(report.probs)) return
  const [human, ai, edited] = report.probs
  const entry = {
    t: Date.now(),
    score: Math.floor(100 * (ai + edited)),
    ai: Math.round(100 * ai),
    ed: Math.round(100 * edited),
    hu: Math.round(100 * human),
    verdict: report.verdict,
  }
  logQueue = logQueue
    .then(async () => {
      const { scanLog = [] } = await api.storage.local.get({ scanLog: [] })
      const cutoff = Date.now() - DAY_MS
      const next = scanLog.filter((item) => item && item.t >= cutoff)
      next.push(entry)
      if (next.length > MAX_LOG) next.splice(0, next.length - MAX_LOG)
      await api.storage.local.set({ scanLog: next })
    })
    .catch(() => {})
}

// Toolbar logo switches dynamically: black when the local model is off, burgundy when loaded/working.
const ICON_ON = {
  16: "icons/icon-16.png",
  32: "icons/icon-32.png",
  48: "icons/icon-48.png",
  128: "icons/icon-128.png",
}
const ICON_OFF = {
  16: "icons/icon-off-16.png",
  32: "icons/icon-off-32.png",
  48: "icons/icon-off-48.png",
  128: "icons/icon-off-128.png",
}
let iconWorking
function setToolbarIcon(working) {
  if (iconWorking === working) return
  iconWorking = working
  Promise.resolve(api.action.setIcon({ path: working ? ICON_ON : ICON_OFF })).catch(() => {})
}

let scanTimer
function updateStatus({ phase, percent, tabId }) {
  if (tabId != null) {
    // The tab may have navigated while the detector was starting.
    api.tabs.sendMessage(tabId, { scanPhase: phase }).catch(() => {})
  }
  if (phase === "waiting") return
  setToolbarIcon(phase === "loading" || phase === "scanning" || phase === "ready")
  clearTimeout(scanTimer)
  const save = () => api.storage.session.set({ engineStatus: { phase, percent } })
  if (phase === "loading") {
    if (percent === 0) {
      api.action.setBadgeBackgroundColor({ color: "#efab42" })
      api.action.setBadgeText({ text: "…" })
    }
    api.action.setTitle({ title: `Turing Eyes · Loading model ${percent}%` })
  } else {
    api.action.setBadgeText({ text: phase === "error" ? "!" : "" })
    api.action.setTitle({ title: phase === "error" ? "Turing Eyes · Scan failed" : "Turing Eyes" })
  }
  if (phase === "scanning") scanTimer = setTimeout(save, 500)
  else save()
}

// Wrong-verdict reports. This is the only request that carries post text, and it runs only
// after the user presses Send report. The API allows any origin, so it needs no host permission.
const FEEDBACK_URL = "https://turing-eyes-api-prod.marcos-jaen-lego.workers.dev/v1/feedback"
async function sendFeedback(payload) {
  try {
    const { status, ok } = await fetch(FEEDBACK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        modelVersion: "turing-4b-int4",
        extensionVersion: api.runtime.getManifest?.().version ?? "0.3.2",
      }),
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    })
    if (ok) return { ok: true }
    if (status === 429) return { ok: false, error: "Too many reports. Try again in a minute." }
    if (status === 413) return { ok: false, error: "This text is too long. Shorten it and retry." }
    if (status < 500) return { ok: false, error: "The server didn't accept this report." }
    return { ok: false, error: "The server has a problem. Try again later." }
  } catch (error) {
    return {
      ok: false,
      error: error.name === "TimeoutError"
        ? "The server took too long to answer."
        : "Couldn't reach the server. Check your connection.",
    }
  }
}

let progress
api.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.target === "status") {
    updateStatus(message.status)
    reply()
    return
  }
  if (message.target === "feedback") {
    sendFeedback(message.payload).then(reply)
    return true
  }
  if (!sender.tab || message.target || (!message.text && !message.warm)) return
  const run = api.offscreen ? scan : scanInBackground
  run(message.text, sender.tab.id).then(
    (report) => {
      logScan(report)
      reply(report)
    },
    (error) => {
      updateStatus({ phase: "error" })
      reply({ error: error.message })
    },
  )
  return true
})

async function stopDetector() {
  if (!api.offscreen) return closeWorker()
  await opening
  if (await api.offscreen.hasDocument())
    await api.runtime.sendMessage({ target: "engine", stop: true })
  else updateStatus({ phase: "off" })
}

function resetToolbarState() {
  setToolbarIcon(false)
  api.storage.session.set({ engineStatus: { phase: "off" } }).catch(() => {})
}

const menuId = "check-selection"
async function syncMenu() {
  await api.contextMenus.removeAll()
  const { selection } = await api.storage.local.get({ selection: false })
  if (selection)
    api.contextMenus.create({
      id: menuId,
      title: "Check selection with Turing Eyes",
      contexts: ["selection"],
      documentUrlPatterns: ["http://*/*", "https://*/*"],
    })
}
api.runtime.onInstalled.addListener(() => {
  syncMenu()
  resetToolbarState()
})
api.runtime.onStartup.addListener(() => {
  syncMenu()
  resetToolbarState()
})
api.storage.local.onChanged.addListener((changes) => {
  if (changes.selection) syncMenu()
  if (changes.enabled?.newValue === false) stopDetector()
})

api.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== menuId) return
  const target = { tabId: tab.id, frameIds: [info.frameId ?? 0] }
  try {
    await api.scripting.executeScript({ target, files: ["result.js"] })
    await api.scripting.executeScript({
      target,
      func: (text) => globalThis.feedLens.checkSelection(text),
      args: [info.selectionText],
    })
  } catch {
    // Browsers prohibit injection on restricted pages and cross-origin frames.
    await api.action.openPopup()
  }
})
