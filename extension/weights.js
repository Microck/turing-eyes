export const MODEL_REPO = "Microck/turing-eyes-int4"
export const MODEL_BASE = `https://huggingface.co/${MODEL_REPO}/resolve/main/`
export const CACHE_NAME = "turing-eyes-int4-v1"

let localProbe
async function hasLocalBundle() {
  localProbe ??= fetch("int4/policy.json")
    .then((r) => r.ok)
    .catch(() => false)
  return localProbe
}

export async function fetchWeight(name, { signal } = {}) {
  if (await hasLocalBundle()) {
    const local = await fetch("int4/" + name, { signal })
    if (local.ok) return local
  }
  const url = MODEL_BASE + name
  const cache = await caches.open(CACHE_NAME)
  const hit = await cache.match(url)
  if (hit) return hit

  const res = await fetch(url, { signal, mode: "cors", credentials: "omit" })
  if (!res.ok) throw Error(`Failed to fetch model file ${name} (${res.status})`)
  await cache.put(url, res.clone())
  return res
}

export async function getManifest({ signal } = {}) {
  const res = await fetchWeight("files.json", { signal })
  return res.json()
}

export async function getModelStatus() {
  if (await hasLocalBundle()) {
    return { ready: true, source: "local", cachedFiles: 0, totalFiles: 0, cachedBytes: 0, totalBytes: 0 }
  }
  const cache = await caches.open(CACHE_NAME)
  const manifestUrl = MODEL_BASE + "files.json"
  const cachedManifest = await cache.match(manifestUrl)
  if (!cachedManifest) {
    return { ready: false, source: "remote", cachedFiles: 0, totalFiles: 0, cachedBytes: 0, totalBytes: 0 }
  }
  const manifest = await cachedManifest.json()
  const keys = new Set((await cache.keys()).map((r) => r.url))
  let cachedFiles = 0
  let cachedBytes = 0
  for (const f of manifest.files) {
    if (keys.has(MODEL_BASE + f.name)) {
      cachedFiles++
      cachedBytes += f.size
    }
  }
  return {
    ready: cachedFiles === manifest.files.length && manifest.files.length > 0,
    source: "cache",
    cachedFiles,
    totalFiles: manifest.files.length,
    cachedBytes,
    totalBytes: manifest.totalBytes,
  }
}

export async function downloadAllWeights(onProgress, { signal } = {}) {
  // The 2.9 GB cache is "best-effort" storage by default, so the browser evicts
  // it whole when disk space runs low. The unlimitedStorage permission exempts
  // it from quota eviction; persist() asks for durable storage as well.
  await navigator.storage.persist()
  const manifest = await getManifest({ signal })
  const cache = await caches.open(CACHE_NAME)
  const keys = new Set((await cache.keys()).map((r) => r.url))
  let cachedFiles = 0
  let cachedBytes = 0
  const missing = []
  for (const f of manifest.files) {
    if (keys.has(MODEL_BASE + f.name)) {
      cachedFiles++
      cachedBytes += f.size
    } else {
      missing.push(f)
    }
  }
  onProgress?.({
    cachedFiles,
    totalFiles: manifest.files.length,
    cachedBytes,
    totalBytes: manifest.totalBytes,
  })
  if (!missing.length) return

  let cursor = 0
  const concurrency = 4
  async function worker() {
    while (cursor < missing.length) {
      const f = missing[cursor++]
      const url = MODEL_BASE + f.name
      const res = await fetch(url, { signal, mode: "cors", credentials: "omit" })
      if (!res.ok) throw Error(`Download failed for ${f.name} (${res.status})`)
      await cache.put(url, res)
      cachedFiles++
      cachedBytes += f.size
      onProgress?.({
        cachedFiles,
        totalFiles: manifest.files.length,
        cachedBytes,
        totalBytes: manifest.totalBytes,
      })
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, missing.length) }, worker))
}

export async function clearModelCache() {
  await caches.delete(CACHE_NAME)
}
