let worker
let idle
let loading = false
const pending = []
const offscreen = location.pathname === "/engine.html"

function publish(phase, percent, tabId) {
  const status = { phase, percent, tabId }
  if (offscreen) chrome.runtime.sendMessage({ target: "status", status })
  else updateStatus(status)
}

function closeWorker(error) {
  clearTimeout(idle)
  worker?.terminate()
  worker = undefined
  loading = false
  for (const { resolve } of pending)
    resolve({ error: error || "Scanning stopped." })
  pending.length = 0
  publish(error ? "error" : "idle")
}

function rest(error) {
  publish(error ? "error" : "idle")
  idle = setTimeout(closeWorker, 15 * 60 * 1000)
}

function scanNext() {
  const { text, tabId } = pending[0]
  publish(loading ? "waiting" : "scanning", undefined, tabId)
  worker.postMessage(text)
}

function runDetector(text, tabId) {
  if (!worker) {
    worker = new Worker("worker.js", { type: "module" })
    loading = true
    publish("loading", 0)
    worker.onmessage = ({ data: { phase, percent, error, report } }) => {
      if (phase === "error") return closeWorker(error)
      if (phase === "loading") return publish(phase, percent)
      if (phase === "ready") {
        loading = false
        if (pending.length) publish("scanning", undefined, pending[0].tabId)
        else rest()
        return
      }
      pending.shift().resolve(report)
      if (pending.length) scanNext()
      else if (!loading) rest(report.error)
    }
    worker.onerror = () => closeWorker("The detector could not start.")
  }
  if (!text) return Promise.resolve()
  clearTimeout(idle)
  return new Promise((resolve) => {
    pending.push({ resolve, tabId, text })
    if (pending.length === 1) scanNext()
  })
}

if (offscreen)
  chrome.runtime.onMessage.addListener(({ target, text, tabId, stop }, sender, reply) => {
    if (target !== "engine") return
    if (stop) {
      closeWorker()
      reply()
      return
    }
    runDetector(text, tabId).then(reply)
    return true
  })
