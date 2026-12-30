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

// te-norm-v1: bit-identical to turing_eyes_train/normalize.py (case-preserving).
const IGNORE_RANGES = [
  [173, 173], [847, 847], [1564, 1564], [4447, 4448], [6068, 6069],
  [6155, 6159], [8203, 8207], [8234, 8238], [8288, 8303], [12644, 12644],
  [65024, 65039], [65279, 65279], [65440, 65440], [65520, 65528],
  [113824, 113827], [119155, 119162], [917504, 921599],
]
const CF_RE = /\p{Cf}/u
const SPACE_RE = /[\s\u001c-\u001f\u0085]/u
const ALPHA_RE = /\p{L}/u
const LATIN_RE = /\p{Script=Latin}/u
const ASCII_ALPHA_RE = /^[A-Za-z]$/
const WORD_RE = /[\p{L}\p{N}\p{Pc}]+/gu
const TYPO = new Map([
  ["\u2018", "'"], ["\u2019", "'"], ["\u201a", "'"], ["\u201b", "'"], ["\u2032", "'"],
  ["\u201c", '"'], ["\u201d", '"'], ["\u201e", '"'], ["\u201f", '"'], ["\u00ab", '"'], ["\u00bb", '"'], ["\u2033", '"'],
  ["\u2010", "-"], ["\u2011", "-"], ["\u2012", "-"], ["\u2013", "-"], ["\u2212", "-"],
  ["\u2014", " - "], ["\u2800", " "],
])
const FOLD = Object.fromEntries(
  [
    [305, "i"], [383, "f"], [388, "b"], [397, "g"], [406, "l"], [422, "R"], [445, "s"], [448, "l"],
    [593, "a"], [609, "g"], [611, "y"], [617, "i"], [618, "i"], [623, "w"], [651, "u"], [655, "y"],
    [890, "i"], [895, "J"], [913, "A"], [914, "B"], [917, "E"], [918, "Z"], [919, "H"], [921, "l"],
    [922, "K"], [924, "M"], [925, "N"], [927, "O"], [929, "P"], [932, "T"], [933, "Y"], [935, "X"],
    [945, "a"], [947, "y"], [953, "i"], [957, "v"], [959, "o"], [961, "p"], [963, "o"], [965, "u"],
    [978, "Y"], [988, "F"], [1009, "p"], [1010, "c"], [1011, "j"], [1017, "C"], [1018, "M"],
    [1029, "S"], [1030, "l"], [1032, "J"], [1040, "A"], [1042, "B"], [1045, "E"], [1050, "K"],
    [1052, "M"], [1053, "H"], [1054, "O"], [1056, "P"], [1057, "C"], [1058, "T"], [1059, "Y"],
    [1061, "X"], [1068, "b"], [1072, "a"], [1075, "r"], [1077, "e"], [1086, "o"], [1088, "p"],
    [1089, "c"], [1091, "y"], [1093, "x"], [1109, "s"], [1110, "i"], [1112, "j"], [1121, "w"],
    [1140, "V"], [1141, "v"], [1198, "Y"], [1199, "y"], [1211, "h"], [1213, "e"], [1216, "l"],
    [1231, "i"], [1281, "d"], [1292, "G"], [1307, "q"], [1308, "W"], [1309, "w"], [1357, "U"],
    [1359, "S"], [1365, "O"], [1377, "w"], [1379, "q"], [1382, "q"], [1392, "h"], [1400, "n"],
    [1404, "n"], [1405, "u"], [1409, "g"], [1412, "f"], [1413, "o"], [7428, "c"], [7439, "o"],
    [7441, "o"], [7452, "u"], [7456, "v"], [7457, "w"], [7458, "z"], [7462, "r"], [7555, "g"],
    [7564, "y"], [7837, "f"], [7935, "y"], [8126, "i"], [42567, "i"], [42801, "s"], [42904, "F"],
    [42905, "f"], [42911, "u"], [42930, "J"], [42931, "X"], [42932, "B"], [43826, "e"],
    [43829, "f"], [43837, "o"], [43847, "r"], [43848, "r"], [43854, "u"], [43858, "u"], [43866, "y"],
  ].map(([cp, ch]) => [String.fromCodePoint(cp), ch]),
)
const OPENER_RE =
  /^(?:(?:\W*(?:okay|ok|alright|sure|certainly|absolutely|of course)\b[,!.]?\s*)?(?:here(?:'s| is| are)|below is)\b.{0,180}|(?:sure|certainly|absolutely|of course)\b.{0,60})[:.!]$/i
const MARKDOWN_RULES = [
  [/^ *```[\s\S]*?^ *``` *$|^ *~~~[\s\S]*?^ *~~~ *$/gm, ""],
  [/\[([^\]\n]+)\]\([^()\n]*\)/g, "$1"],
  [/`([^`\n]+)`/g, "$1"],
  [/^[ \t]*(?:#{1,6}[ \t]+|>[ \t]?|[-*+•][ \t]+)/gm, ""],
  [/^[ :|\t-]*--[ :|\t-]*$/gm, ""],
  [/\*\*\*(?=\S)([^\n]+?)(?<=\S)\*\*\*/g, "$1"],
  [/\*\*(?=\S)([^\n]+?)(?<=\S)\*\*/g, "$1"],
  [/__(?=\S)([^\n]+?)(?<=\S)__/g, "$1"],
  [/\*(?=\S)([^\n]+?)(?<=\S)\*/g, "$1"],
]
const UNIT_RE = /\S.*?(?:[.!?…]["'”’)\]]*(?=\s|$)|(?=\n|$))/g

function isIgnored(cp) {
  for (const [lo, hi] of IGNORE_RANGES) {
    if (cp >= lo && cp <= hi) return true
    if (cp < lo) return false
  }
  return false
}

function canonicalChar(c) {
  const cp = c.codePointAt(0)
  if (isIgnored(cp) || CF_RE.test(c) || cp === 0) return ""
  if ((cp >= 0xff01 && cp <= 0xff5e) || (cp >= 0x1d400 && cp <= 0x1d7ff)) {
    const folded = c.normalize("NFKC")
    if (/^[\x00-\x7f]+$/.test(folded)) c = folded
  }
  if (c === "\n" || c === "\r" || c === "\u2028" || c === "\u2029") return "\n"
  if (SPACE_RE.test(c)) return " "
  return TYPO.get(c) ?? c
}

function foldWords(text) {
  let letters = 0
  let latinCount = 0
  for (const c of text) {
    if (ALPHA_RE.test(c)) {
      letters++
      if (LATIN_RE.test(c)) latinCount++
    }
  }
  const dominant = latinCount * 10 >= 9 * letters
  return text.replace(WORD_RE, (word) => {
    const chars = Array.from(word)
    for (const c of chars) {
      if (ALPHA_RE.test(c) && !LATIN_RE.test(c) && !(c in FOLD)) return word
    }
    if (
      (dominant && chars.length === 1) ||
      chars.some((c) => ASCII_ALPHA_RE.test(c))
    ) {
      return chars.map((c) => FOLD[c] ?? c).join("")
    }
    return word
  })
}

export function normalizeProse(raw) {
  let text = raw.replace(/\r\n/g, "\n").normalize("NFC")
  let mapped = ""
  for (const c of text) mapped += canonicalChar(c)
  text = mapped
  while (true) {
    const previous = text
    text = foldWords(text.normalize("NFC"))
    if (text.includes("</think>")) text = text.replace(/^[\s\S]*<\/think>/, "")
    const nl = text.indexOf("\n")
    if (nl !== -1 && text.slice(nl + 1).trim() && OPENER_RE.test(text.slice(0, nl).trim())) {
      text = text.slice(nl + 1)
    }
    for (const [re, rep] of MARKDOWN_RULES) text = text.replace(re, rep)
    text = text
      .replace(/^ +| +$/gm, "")
      .replace(/ {2,}/g, " ")
      .replace(/^\n+|\n+$/g, "")
      .replace(/\n{3,}/g, "\n\n")
    if (text === previous) return text
  }
}

export function splitUnits(text) {
  const units = []
  for (const m of text.matchAll(UNIT_RE)) units.push(m[0])
  return units
}

function threshold(policy, name, wordCount) {
  const anchors = policy.length_anchors
  const curve = policy[`length_t_${name}`]
  if (Array.isArray(anchors) && Array.isArray(curve) && anchors.length === curve.length && anchors.length > 0) {
    const x = Math.log(Math.max(1, wordCount))
    const xs = anchors.map((a) => Math.log(a))
    if (x <= xs[0]) return curve[0]
    if (x >= xs[xs.length - 1]) return curve[curve.length - 1]
    for (let i = 1; i < xs.length; i++) {
      if (x <= xs[i]) {
        const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1])
        return curve[i - 1] + t * (curve[i] - curve[i - 1])
      }
    }
  }
  return policy[`t_${name}`]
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
  // Copy the small document head so the worker can release the sentence weights.
  for (const [name, [start, length]] of Object.entries(index.heads)) {
    if (!name.startsWith("seg."))
      weights[name] = new Float32Array(bytes, start, length / 4).slice()
  }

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
  async function score(ids) {
    ids.push(248044)
    const doc = await run(ids)
    const scale = weights["norm.weight"]
    const rms = Math.sqrt(doc.reduce((s, v) => s + v * v, 0) / doc.length + 1e-6)
    for (let j = 0; j < doc.length; j++) doc[j] *= (1 + scale[j]) / rms
    const rawLogits = Array.from(linear(norm(doc, "head.norm"), "head.linear."))
    const temp = policy.temperature ?? 1.0
    const bias = policy.logit_bias ?? [0, 0, 0]
    const logits = rawLogits.map((z, i) => z / temp + (bias[i] ?? 0))
    const probs = softmax(logits)
    if (!probs.every(Number.isFinite)) throw Error("Invalid GPU output")
    return { probs, logits }
  }

  async function detect(text) {
    const normalized = normalizeProse(text)
    const wordCount = normalized ? normalized.split(/\s+/).length : 0
    const tAi = threshold(policy, "ai", wordCount)
    const tEdited = threshold(policy, "edited", wordCount)
    const logitSums = [0, 0, 0]
    let totalTokens = 0,
      count = 0
    for (const { ids, tokenCount } of sections(normalized, tok, true)) {
      const part = await score(ids)
      for (let i = 0; i < 3; i++) logitSums[i] += part.logits[i] * tokenCount
      totalTokens += tokenCount
      count++
    }
    const probs =
      totalTokens > 0
        ? softmax(logitSums.map((sum) => sum / totalTokens))
        : [1, 0, 0]
    const [human, ai, edited] = probs
    const aiScore = ai + 0.5 * edited
    const verdict =
      ai >= edited && aiScore > tAi
        ? "ai"
        : 1 - human > tEdited
          ? "ai_edited"
          : "human"

    return { verdict, probs, aiScore, aiCutoff: tAi, sections: count }
  }
  detect.ready = run.ready
  return detect
}

// Reserve one token for the document head. Preserves exact te-norm-v1 formatting across units.
export function* sections(text, tok, alreadyNormalized = false) {
  const normalized = alreadyNormalized ? text : normalizeProse(text)
  if (!normalized) return

  const matches = Array.from(normalized.matchAll(UNIT_RE))
  if (!matches.length) return

  const empty = () => ({ ids: [], tokenCount: 0, count: 0 })
  let section = empty()
  // Queue entries carry { text, sep } so intra-paragraph spaces and "\n\n" match Python.
  const pending = []
  for (let i = matches.length - 1; i >= 0; i--) {
    const cur = matches[i]
    const prev = i > 0 ? matches[i - 1] : null
    const sep = prev ? normalized.slice(prev.index + prev[0].length, cur.index) : ""
    pending.push({ text: cur[0], sep })
  }

  while (pending.length) {
    const item = pending.pop()
    const start = section.ids.length
    const prefix = start ? item.sep || " " : ""
    const { ids } = tok.encode(prefix + item.text, {
      add_special_tokens: false,
    })
    if (start + ids.length > 1023 || section.count === 512) {
      if (start) {
        yield section
        section = empty()
        pending.push(item)
      } else {
        // Even a single sentence can exceed the window (e.g. a transcript).
        const chars = Array.from(item.text)
        let cut = Math.floor(chars.length / 2)
        const space = chars.indexOf(" ", cut)
        if (space > 0 && space < chars.length * 0.75) cut = space
        pending.push(
          { text: chars.slice(cut).join("").trim(), sep: " " },
          { text: chars.slice(0, cut).join("").trim(), sep: item.sep },
        )
      }
      continue
    }
    section.ids.push(...ids)
    section.tokenCount = section.ids.length
    section.count++
  }
  if (section.ids.length) yield section
}
