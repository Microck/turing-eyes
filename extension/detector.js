import { Tokenizer } from "./tokenizers.mjs"
import { createEngine } from "./gpu.js"
import { fetchWeight } from "./weights.js"

const json = async (name) => (await fetchWeight(name + ".json")).json()
const softmax = (scores) => {
  const max = Math.max(...scores)
  const exp = scores.map((x) => Math.exp(x - max))
  const total = exp.reduce((a, b) => a + b)
  return exp.map((x) => x / total)
}
function plus(x, y) {
  return x.map((v, i) => v + y[i])
}

export async function createDetector(onProgress) {
  const index = await json("index")
  const [run, policy, tok, bytes] = await Promise.all([
    createEngine(index, onProgress),
    json("policy"),
    json("tokenizer").then((config) => new Tokenizer(config, {})),
    fetchWeight("headsbin").then((response) => response.arrayBuffer()),
  ])
  const weights = {}
  for (const [name, [start, length]] of Object.entries(index.heads))
    weights[name] = new Float32Array(bytes, start, length / 4)

  function norm(x, name) {
    const w = weights[name + ".weight"],
      b = weights[name + ".bias"]
    const mean = x.reduce((s, v) => s + v, 0) / x.length
    const sd = Math.sqrt(
      x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length + 1e-5,
    )
    return x.map((v, i) => ((v - mean) / sd) * w[i] + b[i])
  }
  function linear(x, name) {
    const w = weights[name + "weight"],
      b = weights[name + "bias"]
    const y = new Float32Array(w.length / x.length)
    for (let i = 0; i < y.length; i++) {
      let sum = b?.[i] ?? 0
      for (let j = 0; j < x.length; j++) sum += x[j] * w[i * x.length + j]
      y[i] = sum
    }
    return y
  }
  function project(x, name) {
    return linear(norm(x, name + ".0"), name + ".1.")
  }
  function encode(rows, p) {
    const qkv = rows.map((x) =>
      linear(norm(x, p + "norm1"), p + "self_attn.in_proj_"),
    )
    return rows.map((row, i) => {
      const mixed = new Float32Array(512)
      for (let h = 0; h < 512; h += 64) {
        const scores = qkv.map((k) => {
          let dot = 0
          for (let j = h; j < h + 64; j++) dot += qkv[i][j] * k[512 + j]
          return dot / 8
        })
        softmax(scores).forEach((a, r) => {
          for (let j = h; j < h + 64; j++) mixed[j] += a * qkv[r][1024 + j]
        })
      }
      const x = plus(row, linear(mixed, p + "self_attn.out_proj."))
      const hidden = linear(norm(x, p + "norm2"), p + "linear1.").map((v) =>
        Math.max(0, v),
      )
      return plus(x, linear(hidden, p + "linear2."))
    })
  }
  async function score({ ids, ranges, sentences }) {
    ids.push(248044)
    const states = await run(ids)
    const scale = weights["norm.weight"]
    for (let pos = 0; pos < states.length; pos += 2560) {
      const row = states.subarray(pos, pos + 2560)
      const rms = Math.sqrt(row.reduce((s, v) => s + v * v, 0) / 2560 + 1e-6)
      for (let j = 0; j < 2560; j++) row[j] *= (1 + scale[j]) / rms
    }
    const doc = states.subarray(-2560)
    const probs = softmax(linear(norm(doc, "head.norm"), "head.linear."))
    if (!probs.every(Number.isFinite)) throw Error("Invalid GPU output")
    const rows = [project(doc, "seg.glob")]
    for (const [start, end] of ranges) {
      const features = new Float32Array(5121)
      for (let t = start; t < end; t++)
        for (let j = 0; j < 2560; j++)
          features[j] += states[t * 2560 + j] / (end - start)
      features.set(states.subarray((end - 1) * 2560, end * 2560), 2560)
      features[5120] = Math.log1p(end - start)
      rows.push(project(features, "seg.proj"))
    }
    const positioned = rows.map((row, i) =>
      plus(row, weights["seg.pos.weight"].subarray(i * 512)),
    )
    const encoded = encode(
      encode(positioned, "seg.enc.layers.0."),
      "seg.enc.layers.1.",
    )
    return {
      probs: Array.from(probs),
      sentences: sentences.map((text, i) => {
        const [h, a, e] = softmax(project(encoded[i + 1], "seg.out"))
        const label =
          1 - h < policy.t_unit ? "human" : a >= e ? "ai" : "ai_edited"
        return { text, label, probs: [h, a, e] }
      }),
    }
  }

  async function detect(text) {
    const sentences = []
    const sums = [0, 0, 0]
    const totals = { ai: 0, ai_edited: 0, human: 0 }
    let length = 0,
      count = 0
    for (const section of sections(text, tok)) {
      const part = await score(section)
      let size = 0
      for (const { text, label } of part.sentences) {
        const chars = text.replace(/\s/g, "").length
        totals[label] += chars
        size += chars
      }
      for (let i = 0; i < 3; i++) sums[i] += part.probs[i] * size
      length += size
      sentences.push(...part.sentences)
      count++
    }
    const probs = sums.map((sum) => sum / length)
    const [human, ai, edited] = probs
    const aiScore = ai + 0.5 * edited
    const verdict =
      ai >= edited && aiScore >= policy.t_ai
        ? "ai"
        : 1 - human >= policy.t_edited
          ? "ai_edited"
          : "human"

    return { verdict, probs, aiScore, aiCutoff: policy.t_ai, sentences, sections: count, totals }
  }
  detect.ready = run.ready
  return detect
}

// Reserve one token for the document head. Each window starts without a space.
export function* sections(text, tok) {
  const sentences = []
  for (const part of text.trim().split(/(?<=[.!?…])\s+|\n+/)) {
    if (!part.trim()) continue
    if (sentences.length && part.split(/\s+/).length < 3)
      sentences[sentences.length - 1] += " " + part
    else sentences.push(part)
  }

  const empty = () => ({ ids: [], ranges: [], sentences: [] })
  let section = empty()
  const pending = sentences.reverse()
  while (pending.length) {
    const sentence = pending.pop()
    const clean = sentence
      .normalize("NFC")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
    const start = section.ids.length
    const { ids } = tok.encode((start ? " " : "") + clean, {
      add_special_tokens: false,
    })
    if (start + ids.length > 1023 || section.ranges.length === 512) {
      if (start) {
        yield section
        section = empty()
        pending.push(sentence)
      } else {
        // Even a single sentence can exceed the window (e.g. a transcript).
        const chars = Array.from(sentence)
        let cut = Math.floor(chars.length / 2)
        const space = chars.indexOf(" ", cut)
        if (space > 0 && space < chars.length * 0.75) cut = space
        pending.push(
          chars.slice(cut).join("").trim(),
          chars.slice(0, cut).join("").trim(),
        )
      }
      continue
    }
    section.ids.push(...ids)
    section.ranges.push([start, section.ids.length])
    section.sentences.push(sentence)
  }
  if (section.ids.length) yield section
}
