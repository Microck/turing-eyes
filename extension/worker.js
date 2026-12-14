import { createDetector } from "./detector.js"
import { getModelStatus } from "./weights.js"

const cache = new Map()
async function start() {
  if (!(await getModelStatus()).ready) throw Error("Download the model in Turing Eyes.")
  return createDetector((loaded, total) => {
    postMessage({ phase: "loading", percent: Math.floor(100 * loaded / total) })
  })
}

const detector = start()
detector.then((detect) => detect.ready).then(
  () => postMessage({ phase: "ready" }),
  (error) => postMessage({ phase: "error", error: error.message }),
)

async function classify(text) {
  if (cache.has(text)) return cache.get(text)
  try {
    const detect = await detector
    const { verdict, probs, aiScore, aiCutoff, sections } = await detect(text)
    const report = { verdict, probs, aiScore, aiCutoff, sections }
    if (cache.size >= 100) cache.delete(cache.keys().next().value)
    cache.set(text, report)
    return report
  } catch (error) {
    return { error: error.message }
  }
}

onmessage = async ({ data: text }) => {
  postMessage({ report: await classify(text) })
}
