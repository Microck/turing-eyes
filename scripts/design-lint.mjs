#!/usr/bin/env node
/**
 * Turing Eyes Design System Linter (Locked Spec: Rig for Red #75022c + Cool Hue-265 Slate + Zero-Serif Instrument)
 *
 * Enforces:
 * - Brand signature #75022c (oklch(0.360 0.142 10)) and cool hue-265 slate (C <= 0.008) or achromatic C = 0 neutrals (bans warm/brown and off-hue grays)
 * - Preserved utility verdict colors (#f26d6b / #efab42 / #34d399 dark; #c62c36 / #9b5800 / #11765f light) kept strictly for verdicts
 * - Instrument type rules for the extension and the published type stack for the website
 * - Full-stem OFL license verification, unitless line-heights, rem/px discipline, hover gating, forced-colors safety,
 *   overscroll-behavior, neutral focus rings, and blur-free 2px Bayer 4x4 dithering invariants.
 *
 * Usage:
 *   node scripts/design-lint.mjs           # Audit report
 *   node scripts/design-lint.mjs --strict  # Exit 1 on any error (CI gate)
 *   node scripts/design-lint.mjs --json    # Machine-readable JSON
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const STRICT = argv.includes("--strict");
const AS_JSON = argv.includes("--json");

// ---------- Color Math (OKLCH -> sRGB, WCAG 2, APCA W3 0.0.98G-4g) ----------

function srgbToLin(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linToSrgb(c) {
  const cl = Math.max(0, Math.min(1, c));
  return cl <= 0.0031308 ? 12.92 * cl : 1.055 * cl ** (1 / 2.4) - 0.055;
}

function oklchToLinRgb(L, C, H) {
  const rad = (H * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inSrgbGamut(L, C, H) {
  const [r, g, b] = oklchToLinRgb(L, C, H);
  const eps = 1e-3;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

function oklchToSrgb(L, C, H) {
  return oklchToLinRgb(L, C, H).map(linToSrgb);
}

function hexToSrgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function wcagRatio(rgb1, rgb2) {
  const lum = ([r, g, b]) =>
    0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
  const l1 = lum(rgb1);
  const l2 = lum(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function apcaLc(fg, bg) {
  const y = ([r, g, b]) =>
    0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  let yt = y(fg);
  let yb = y(bg);
  if (yt < 0.022) yt += (0.022 - yt) ** 1.414;
  if (yb < 0.022) yb += (0.022 - yb) ** 1.414;
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const sapc = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  const sapc = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
}

const findings = [];
function report({ rule, severity, file, line, message, fix }) {
  findings.push({ rule, severity, file, line: line ?? null, message, fix });
}

// ---------- Locked Palette Contrast Self-Check (Rig for Red #75022c + Cool Hue-265 Slate + Preserved Verdicts) ----------

function checkLockedPaletteMath() {
  const checks = [
    // Cool hue-265 slate neutral ramp (shared across website and extension)
    ["Primary ink (L=0.967 C=0.003 H=265) on canvas (L=0.165 C=0.006 H=265)", [0.967, 0.003, 265], [0.165, 0.006, 265], 14.0, 90],
    ["Primary ink (L=0.967 C=0.003 H=265) on control (L=0.235 C=0.006 H=265)", [0.967, 0.003, 265], [0.235, 0.006, 265], 12.0, 90],
    ["Secondary ink (L=0.74 C=0.006 H=265) on control (L=0.235 C=0.006 H=265)", [0.74, 0.006, 265], [0.235, 0.006, 265], 6.5, 50],
    ["Caption ink (L=0.69 C=0.006 H=265) on well (L=0.19 C=0.006 H=265)", [0.69, 0.006, 265], [0.19, 0.006, 265], 6.0, 45],
    // Rig for Red #75022c signature pairs
    ["Cool white ink on Rig for Red #75022c", [0.967, 0.003, 265], [0.360, 0.142, 10], 9.0, 80],
    ["Rig for Red #75022c on pure light paper (L=0.965 C=0)", [0.360, 0.142, 10], [0.965, 0, 0], 9.0, 85],
    ["Rig for Red #75022c on white #ffffff", [0.360, 0.142, 10], "#ffffff", 10.0, 90],
    // Preserved verdict colors on cool hue-265 dark well and light feeds
    ["Preserved AI dark #f26d6b on well (L=0.19 C=0.006 H=265)", "#f26d6b", [0.19, 0.006, 265], 6.0, 45],
    ["Preserved Assisted dark #efab42 on well (L=0.19 C=0.006 H=265)", "#efab42", [0.19, 0.006, 265], 9.0, 60],
    ["Preserved Human dark #34d399 on well (L=0.19 C=0.006 H=265)", "#34d399", [0.19, 0.006, 265], 9.0, 60],
    ["Preserved AI light #c62c36 on HN #f6f6ef", "#c62c36", "#f6f6ef", 4.5, 65],
    ["Preserved Assisted light #9b5800 on HN #f6f6ef", "#9b5800", "#f6f6ef", 4.5, 70],
    ["Preserved Human light #11765f on HN #f6f6ef", "#11765f", "#f6f6ef", 4.5, 70],
  ];

  for (const [label, fgSpec, bgSpec, minW, minA] of checks) {
    if (Array.isArray(fgSpec) && !inSrgbGamut(...fgSpec)) {
      report({
        rule: "TE-COLOR-003",
        severity: "error",
        file: "DESIGN.md",
        message: `${label} foreground oklch(${fgSpec.join(" ")}) exceeds sRGB gamut`,
        fix: "Clamp chroma inside sRGB gamut.",
      });
    }
    const fg = Array.isArray(fgSpec) ? oklchToSrgb(...fgSpec) : hexToSrgb(fgSpec);
    const bg = Array.isArray(bgSpec) ? oklchToSrgb(...bgSpec) : hexToSrgb(bgSpec);
    const w = wcagRatio(fg, bg);
    const a = Math.abs(apcaLc(fg, bg));
    if (w < minW || a < minA) {
      report({
        rule: "TE-CONTRAST-001",
        severity: "error",
        file: "DESIGN.md",
        message: `${label} failed contrast (WCAG ${w.toFixed(2)}:1 < ${minW}, APCA Lc ${a.toFixed(1)} < ${minA})`,
        fix: "Adjust OKLCH L while holding chroma/hue steady.",
      });
    }
  }
}

// ---------- Typography & Color Allowlists / Banlists ----------

// Locked Instrument type stack (Familjen Grotesk + Commit Mono) plus standard system fallbacks
const APPROVED_BRAND_FAMILIES = new Set([
  "familjen grotesk",
  "commit mono",
  "system-ui",
  "-apple-system",
  "blinkmacsystemfont",
  "segoe ui",
  "sans-serif",
  "ui-monospace",
  "sfmono-regular",
  "menlo",
  "consolas",
  "liberation mono",
  "monospace",
  "inherit",
]);

const WEBSITE_FONTS = new Set(["plus jakarta sans", "azeret mono", "inter", "roboto", "reddit sans", "source serif 4"]);

const BANNED_SERIF_OR_SLAB_RE =
  /\b(ui-serif|(?<!sans-)serif|georgia|times new roman|garamond|cormorant|instrument serif|source serif|playfair|newsreader|fraunces|cinzel|bodoni|palatino|baskerville|caslon|didot|cambria|merriweather|lora|pt serif|libre baskerville|ibm plex|azeret mono|martian mono|departure mono|geist mono|spline sans mono|chivo mono|red hat mono|kode mono|share tech mono|hubot sans|handjet|tektur|doto|pixelify)\b/i;

// #950702 is banned (Pi-hole collision); warm brown neutrals from early Rig for Red draft are also banned
const BANNED_LEGACY_HEX = new Map([
  ["#950702", "Too close to Pi-hole (#96060c); use locked Rig for Red signature #75022c."],
  ["#130709", "Warm brown/maroon-tinted neutral rejected by user; use cool slate oklch(0.165 0.006 265)."],
  ["#1b0f10", "Warm brown/maroon-tinted neutral rejected by user; use cool slate oklch(0.19 0.006 265)."],
  ["#271a1c", "Warm brown/maroon-tinted neutral rejected by user; use cool slate oklch(0.235 0.006 265)."],
  ["#342628", "Warm brown/maroon-tinted neutral rejected by user; use cool slate oklch(0.28 0.006 265)."],
]);

function isApprovedNeutralOklch(C, H) {
  return C === 0 || (Math.abs(H - 265) <= 1 && C <= 0.008);
}

const MOCK_SELECTOR_RE =
  /(?:^|[\s,>])(\.(?:mock|native|feed|platform|x|li|rd|bsky|th|hn|sub|gh|med|yt|quora|post|card|tweet|comment|thread|reddit|substack|medium|github|linkedin|youtube|bluesky)-)/i;

const TARGET_FILES = [
  "extension/popup.html",
  "extension/popup.js",
  "extension/result.js",
  "extension/settings.js",
  "extension/feed.js",
  "extension/x-post.js",
  "website/src/styles/tokens.css",
  "website/src/styles/app.css",
  "website/src/styles/pages.css",
  "website/src/components/SiteLayout.tsx",
  "website/src/styles/benchmarks.css",
  "website/src/mount.tsx",
  "website/src/App.tsx",
  "website/src/components/Icons.tsx",
  "website/src/components/BayerPageGraphics.tsx",
  "website/src/components/BadgeAndBreakdown.tsx",
  "website/src/components/PlatformShowcase.tsx",
  "website/src/components/Charts.tsx",
  "website/src/components/Benchmarks.tsx",
  "website/src/components/HeroFeedDemo.tsx",
  "website/src/components/ToolbarDemo.tsx",
  "website/src/components/CustomizeAndSelectionDemo.tsx",
  "website/src/components/WebGpuGuidePage.tsx",
  "website/src/components/PricingPage.tsx",
  "website/src/components/PrivacyPage.tsx",
  "website/src/components/VsPangramPage.tsx",
  "website/src/components/ManifestoPage.tsx",
];

function extractCssBlocks(relPath, text) {
  if (relPath.endsWith(".css")) {
    return [{ css: text, startLine: 1, isShadow: false }];
  }
  const blocks = [];
  if (relPath.endsWith(".html")) {
    const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
    let m;
    while ((m = re.exec(text)) !== null) {
      const startLine = text.slice(0, m.index).split(/\r?\n/).length;
      blocks.push({ css: m[1], startLine, isShadow: false });
    }
    return blocks;
  }
  if (relPath === "extension/result.js") {
    // Extract both `const sheetCSS = \`...\`` and `style.textContent = \`...\`` (walking nested ${...} safely)
    for (const marker of [/const\s+sheetCSS\s*=\s*`/g, /style\.textContent\s*=\s*`/g]) {
      let m;
      while ((m = marker.exec(text)) !== null) {
        const startIdx = m.index + m[0].length;
        let i = startIdx;
        let exprDepth = 0;
        let out = "";
        while (i < text.length) {
          const ch = text[i];
          if (exprDepth === 0 && ch === "`") break;
          if (ch === "$" && text[i + 1] === "{") {
            exprDepth++;
            out += "0";
            i += 2;
            continue;
          }
          if (exprDepth > 0) {
            if (ch === "{") exprDepth++;
            else if (ch === "}") exprDepth--;
            else if (ch === "\n") out += "\n";
            i++;
            continue;
          }
          out += ch;
          i++;
        }
        const startLine = text.slice(0, startIdx).split(/\r?\n/).length;
        blocks.push({ css: out, startLine, isShadow: true });
      }
    }
  }
  return blocks;
}

function parseFontFamilies(rawValue) {
  let val = rawValue.trim();
  const shortMatch = val.match(/(?:\d+(?:\.\d+)?(?:px|rem|em|%)\s*(?:\/\s*[\d.a-z%]+)?\s+)(.+)$/i);
  if (shortMatch) val = shortMatch[1];
  while (/var\([^()]*\)/i.test(val)) {
    val = val.replace(/var\([^()]*\)/gi, "");
  }
  return val
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter((s) => s && /[a-z]/i.test(s));
}

function lintCssRules(relPath, block) {
  const { css, startLine, isShadow } = block;
  const lines = css.split(/\r?\n/);

  let inHoverMedia = false;
  let hoverDepth = 0;
  let inP3Media = false;
  let p3Depth = 0;
  let inMockRule = false;
  let mockDepth = 0;
  let currentSelector = "";
  let selectorStartLine = startLine;
  let ruleBody = "";
  let depth = 0;

  const website = relPath.startsWith("website/");
  const isMockHostAllowed =
    relPath === "website/src/styles/app.css" || relPath === "website/src/styles/tokens.css";

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.replace(/\/\*[\s\S]*?\*\//g, "");
    const ln = startLine + i;

    if (/@media\s*\([^)]*hover\s*:\s*hover/i.test(line)) {
      inHoverMedia = true;
      hoverDepth = depth;
    }
    if (/@media\s*\([^)]*color-gamut\s*:\s*p3/i.test(line)) {
      inP3Media = true;
      p3Depth = depth;
    }

    if (line.includes("{")) {
      const selPart = line.split("{")[0].trim();
      if (selPart && (!selPart.startsWith("@") || (website && selPart === "@font-face"))) {
        currentSelector = selPart;
        selectorStartLine = ln;
        ruleBody = "";
        if (isMockHostAllowed && MOCK_SELECTOR_RE.test(selPart)) {
          inMockRule = true;
          mockDepth = depth;
        }
      }
    }

    ruleBody += " " + line;

    // TE-UI-001: :hover outside @media (hover: hover)
    if (/:hover\b/.test(line) && !inHoverMedia && !inMockRule) {
      report({
        rule: "TE-UI-001",
        severity: "error",
        file: relPath,
        line: ln,
        message: ":hover selector declared outside @media (hover: hover)",
        fix: "Wrap hover-only rules in @media (hover: hover) { ... }.",
      });
    }

    // The published website uses its own UI pair and reproduces the type of the example feeds.
    const fontDeclRe = website
      ? /(?:^|[;{\s])(?:font(?:-family)?|--font-(?:ui|mono))\s*:\s*([^;{}]+)/gi
      : /(?:^|[;{\s])font(?:-family)?\s*:\s*([^;{}]+)/gi;
    let fm;
    while ((fm = fontDeclRe.exec(line)) !== null) {
      const rawVal = fm[1].trim();
      if (/^inherit$/i.test(rawVal) || /font-variant|font-weight|font-size|font-style/i.test(fm[0])) continue;
      if (website) {
        const families = parseFontFamilies(rawVal).map((name) => name.toLowerCase());
        const face = currentSelector === "@font-face";
        for (const family of families) {
          const ui = family === "azeret mono" || family === "plus jakarta sans";
          const editorialMock =
            [".sub-title", ".sub-body", ".med-body"].includes(currentSelector) &&
            ["source serif 4", "charter", "georgia", "serif"].includes(family);
          if (face ? WEBSITE_FONTS.has(family) : ui || editorialMock || (inMockRule && !BANNED_SERIF_OR_SLAB_RE.test(family)) ||
            (APPROVED_BRAND_FAMILIES.has(family) && !["familjen grotesk", "commit mono"].includes(family))) continue;
          report({
            rule: BANNED_SERIF_OR_SLAB_RE.test(family) ? "TE-TYPE-000" : "TE-TYPE-001",
            severity: "error", file: relPath, line: ln,
            message: `Unapproved website font '${family}' in ${currentSelector}`,
            fix: "Use the published website UI or mono token.",
          });
        }
      } else if (BANNED_SERIF_OR_SLAB_RE.test(rawVal)) {
        report({
          rule: "TE-TYPE-000",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Banned serif, slab-foot, or barred-I typeface: ${rawVal.slice(0, 70)}`,
          fix: "Use locked zero-serif Instrument stack: Familjen Grotesk (display/UI) + Commit Mono (data).",
        });
      } else if (!inMockRule && !/@font-face/i.test(currentSelector)) {
        for (const fam of parseFontFamilies(rawVal)) {
          const low = fam.toLowerCase();
          if (/^plus jakarta sans$/i.test(low)) {
            report({
              rule: "TE-TYPE-001",
              severity: "error",
              file: relPath,
              line: ln,
              message: `Retired brand font '${fam}' outside locked Instrument stack`,
              fix: "Migrate to Familjen Grotesk.",
            });
          } else if (!APPROVED_BRAND_FAMILIES.has(low) && !isMockHostAllowed) {
            report({
              rule: "TE-TYPE-001",
              severity: "error",
              file: relPath,
              line: ln,
              message: `Unapproved font family '${fam}'`,
              fix: "Use only Familjen Grotesk, Commit Mono, or standard system fallbacks.",
            });
          }
        }
      }
    }

    // TE-TYPE-005: Unitless line-height
    const lhRe = /line-height\s*:\s*([0-9.]+)(px|rem|em)\b/gi;
    let m;
    while ((m = lhRe.exec(line)) !== null) {
      if (!inMockRule) {
        report({
          rule: "TE-TYPE-005",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Unit-based line-height (${m[1]}${m[2]})`,
          fix: "Use a unitless line-height.",
        });
      }
    }

    // TE-TYPE-006 & TE-TYPE-007: Units & size floor
    if (!inMockRule) {
      const fsRe = /font-size\s*:\s*([0-9.]+)(px|rem)\b/gi;
      while ((m = fsRe.exec(line)) !== null) {
        const val = parseFloat(m[1]);
        const unit = m[2].toLowerCase();
        if (!isShadow && unit === "px") {
          report({
            rule: "TE-TYPE-006",
            severity: "warn",
            file: relPath,
            line: ln,
            message: `px font-size (${val}px) in project-owned document`,
            fix: "Use rem in owned documents.",
          });
        }
        if (isShadow && unit === "rem") {
          report({
            rule: "TE-TYPE-006",
            severity: "warn",
            file: relPath,
            line: ln,
            message: `rem font-size (${val}rem) inside shadow DOM`,
            fix: "Use px inside shadow DOM.",
          });
        }
        const approxPx = unit === "rem" ? val * 16 : val;
        if (approxPx < 10 || (approxPx < 11 && !/badge|pv-badge/i.test(currentSelector))) {
          report({
            rule: "TE-TYPE-007",
            severity: "error",
            file: relPath,
            line: ln,
            message: `Font size ${val}${unit} is below the 11px floor (10px badge stamp only)`,
            fix: "Raise minimum text size to >= 11px.",
          });
        }
      }
    }

    // TE-TYPE-008: Root-only font smoothing
    if (/(?:-webkit-font-smoothing|-moz-osx-font-smoothing)\s*:/i.test(line)) {
      if (!/^(?:html|body|:root|:host|html\s*,\s*body)$/i.test(currentSelector)) {
        report({
          rule: "TE-TYPE-008",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Font smoothing set on '${currentSelector}' instead of root`,
          fix: "Set font smoothing once on html or :host.",
        });
      }
    }

    // TE-UI-004: Pressed scale 0.96
    if (/:active\b/.test(currentSelector + " " + line)) {
      const sc = line.match(/scale\(\s*([0-9.]+)\s*\)/);
      if (sc && Math.abs(parseFloat(sc[1]) - 0.96) > 0.005) {
        report({
          rule: "TE-UI-004",
          severity: "warn",
          file: relPath,
          line: ln,
          message: `Pressed scale(${sc[1]}) differs from canonical scale(0.96)`,
          fix: "Use transform: scale(0.96).",
        });
      }
    }

    // TE-UI-005: Neutral focus rings only
    if (/:focus(?:-visible)?\b/.test(currentSelector + " " + line)) {
      if (
        /outline[^;]*(?:var\(--(?:acc|ai|ai-light|ed|ed-light|hu|hu-light|signal-ai|signature|burgundy|oxblood|red)\)|\bcurrentColor\b)/i.test(
          line,
        )
      ) {
        report({
          rule: "TE-UI-005",
          severity: "error",
          file: relPath,
          line: ln,
          message: "Brand, verdict, or currentColor accent used on focus ring",
          fix: "Use neutral --ink or --paper-ink 2px solid focus rings only.",
        });
      }
    }

    // TE-LAYOUT-002: 100vw, 100vh, transition: all, px letter-spacing
    if (/\b100v[wh]\b/.test(line)) {
      report({
        rule: "TE-LAYOUT-002",
        severity: "error",
        file: relPath,
        line: ln,
        message: "Forbidden 100vw/100vh unit",
        fix: "Use 100% or 100dvh.",
      });
    }
    if (/transition\s*:\s*all\b/i.test(line)) {
      report({
        rule: "TE-LAYOUT-002",
        severity: "error",
        file: relPath,
        line: ln,
        message: "Forbidden 'transition: all'",
        fix: "List transitioned properties by name.",
      });
    }
    if (/letter-spacing\s*:\s*-?[0-9.]+px\b/i.test(line)) {
      report({
        rule: "TE-LAYOUT-002",
        severity: "error",
        file: relPath,
        line: ln,
        message: "letter-spacing declared in px",
        fix: "Use em.",
      });
    }

    // TE-MOTION-001: Infinite CSS animations
    if (/animation(?:-iteration-count)?\s*:[^;]*\binfinite\b/i.test(line)) {
      report({
        rule: "TE-MOTION-001",
        severity: "warn",
        file: relPath,
        line: ln,
        message: "Infinite CSS animation detected",
        fix: "Drop idle loops; animate discrete state transitions <= 200ms.",
      });
    }

    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    depth += opens - closes;

    if (closes > 0 && currentSelector && !inMockRule) {
      // TE-UI-002: Ring shadow without border fallback for forced-colors
      if (
        /box-shadow\s*:[^;]*inset\s+0\s+0\s+0\s+1px/i.test(ruleBody) &&
        !/\bborder(?:-color|-width|-style)?\s*:\s*(?!0\b|none\b)/i.test(ruleBody) &&
        !/\boutline\s*:/i.test(ruleBody)
      ) {
        report({
          rule: "TE-UI-002",
          severity: "error",
          file: relPath,
          line: selectorStartLine,
          message: `Inset ring box-shadow on '${currentSelector}' lacks border fallback for forced-colors`,
          fix: "Add 'border: 1px solid transparent'.",
        });
      }

      // TE-UI-003: Scrolling overlay without overscroll-behavior: contain
      if (
        /overflow(?:-[xy])?\s*:\s*(?:auto|scroll|hidden\s+auto)/i.test(ruleBody) &&
        /(?:aside|sheet|panel|popover|modal|dialog|drawer|menu)/i.test(currentSelector) &&
        !/overscroll-behavior\s*:\s*contain/i.test(ruleBody)
      ) {
        report({
          rule: "TE-UI-003",
          severity: "error",
          file: relPath,
          line: selectorStartLine,
          message: `Scrollable overlay '${currentSelector}' missing overscroll-behavior: contain`,
          fix: "Add 'overscroll-behavior: contain;'.",
        });
      }

      ruleBody = "";
      currentSelector = "";
    }

    if (inHoverMedia && depth <= hoverDepth) inHoverMedia = false;
    if (inP3Media && depth <= p3Depth) inP3Media = false;
    if (inMockRule && depth <= mockDepth) inMockRule = false;
  }

  // TE-COLOR-001 (0-sat neutral law) & TE-COLOR-003 (OKLCH syntax & sRGB gamut)
  for (let i = 0; i < lines.length; i++) {
    const ln = startLine + i;
    const line = lines[i];
    const oklchRe = /oklch\(\s*([0-9.]+%?)\s+([0-9.]+)\s+([0-9.]+)(?:\s*([,/])\s*([0-9.%]+))?\s*\)/gi;
    let m;
    while ((m = oklchRe.exec(line)) !== null) {
      const L = m[1].endsWith("%") ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
      const C = parseFloat(m[2]);
      const H = parseFloat(m[3]);
      if (m[4] === ",") {
        report({
          rule: "TE-COLOR-003",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Invalid comma alpha syntax in ${m[0]}`,
          fix: "Use slash syntax: oklch(L C H / alpha).",
        });
      }
      // TE-COLOR-001: Neutrals must be cool hue-265 slate (C <= 0.008) or achromatic (C = 0). Flag warm/brown and off-hue tinted neutrals.
      if (C > 0 && C <= 0.03 && !isApprovedNeutralOklch(C, H)) {
        report({
          rule: "TE-COLOR-001",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Off-hue neutral ${m[0]} (C=${C}, H=${H}°) breaks the cool hue-265 slate / achromatic neutral rule`,
          fix: `Use locked cool slate oklch(${L} 0.006 265) or achromatic oklch(${L} 0 0).`,
        });
      }
      if (!inSrgbGamut(L, C, H)) {
        report({
          rule: "TE-COLOR-003",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Out-of-sRGB-gamut value ${m[0]}`,
          fix: "Clamp to sRGB or wrap inside @media (color-gamut: p3) with an sRGB fallback first.",
        });
      }
    }
  }
}

function lintWholeFile(relPath) {
  const absPath = path.join(ROOT, relPath);
  if (!fs.existsSync(absPath)) return;
  const text = fs.readFileSync(absPath, "utf8");
  const lines = text.split(/\r?\n/);

  for (const block of extractCssBlocks(relPath, text)) {
    lintCssRules(relPath, block);
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ln = i + 1;

    const hexRe = /#[0-9a-fA-F]{6}\b/g;
    let m;
    while ((m = hexRe.exec(line)) !== null) {
      const low = m[0].toLowerCase();
      if (BANNED_LEGACY_HEX.has(low)) {
        report({
          rule: "TE-COLOR-002",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Banned color ${m[0]}`,
          fix: BANNED_LEGACY_HEX.get(low),
        });
      } else if (!relPath.endsWith("app.css")) {
        // Catch warm/brown or overly saturated near-grays written as hex (allow subtle cool slate where B >= G >= R and spread <= 6)
        const r = parseInt(low.slice(1, 3), 16);
        const g = parseInt(low.slice(3, 5), 16);
        const b = parseInt(low.slice(5, 7), 16);
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        const isCoolSlate = b >= g && g >= r && spread <= 6;
        if (spread >= 2 && spread <= 20 && !isCoolSlate) {
          report({
            rule: "TE-COLOR-001",
            severity: "error",
            file: relPath,
            line: ln,
            message: `Off-hue near-gray hex ${m[0]} (channel spread ${spread}) breaks the cool hue-265 slate / achromatic neutral rule`,
            fix: "Replace with a locked cool hue-265 slate token (oklch(L 0.006 265)) or achromatic gray.",
          });
        }
      }
    }

    if (relPath.endsWith(".js") || relPath.endsWith(".tsx")) {
      const inlineFont = line.match(/style="[^"]*font[^"]*"/i);
      if (inlineFont && BANNED_SERIF_OR_SLAB_RE.test(inlineFont[0])) {
        report({
          rule: "TE-TYPE-000",
          severity: "error",
          file: relPath,
          line: ln,
          message: `Banned serif/slab font in inline SVG style: ${inlineFont[0].slice(0, 80)}`,
          fix: "Use var(--font-mono) / 'Commit Mono' or var(--font-ui) / 'Familjen Grotesk'.",
        });
      }
      if (/plus[\s-]jakarta[\s-]sans/i.test(line)) {
        report({
          rule: "TE-TYPE-001",
          severity: "error",
          file: relPath,
          line: ln,
          message: "Retired brand font 'Plus Jakarta Sans' in JS/TS source",
          fix: "Migrate to Familjen Grotesk.",
        });
      }
      // Flag off-hue neutral oklch(...) literals inside JS/TS
      const jsOklch = /oklch\(\s*([0-9.]+%?)\s+([0-9.]+)\s+([0-9.]+)/gi;
      let om;
      while ((om = jsOklch.exec(line)) !== null) {
        const C = parseFloat(om[2]);
        const H = parseFloat(om[3]);
        if (C > 0 && C <= 0.03 && !isApprovedNeutralOklch(C, H)) {
          report({
            rule: "TE-COLOR-001",
            severity: "error",
            file: relPath,
            line: ln,
            message: `Off-hue neutral ${om[0]}) in JS/TS source breaks the cool hue-265 slate / achromatic neutral rule`,
            fix: `Use oklch(${om[1]} 0.006 265) or oklch(${om[1]} 0 0).`,
          });
        }
      }
    }
  }
}

function checkFontFilesAndLicenses() {
  const dirs = [
    { fonts: "extension/fonts", licenses: "extension/licenses" },
    { fonts: "website/public/fonts", licenses: "website/public/fonts" },
  ];
  for (const { fonts, licenses } of dirs) {
    const fDir = path.join(ROOT, fonts);
    const lDir = path.join(ROOT, licenses);
    if (!fs.existsSync(fDir)) continue;
    const licFiles = fs.existsSync(lDir) ? fs.readdirSync(lDir).filter((f) => f.endsWith(".txt")) : [];

    for (const file of fs.readdirSync(fDir).filter((f) => f.endsWith(".woff2"))) {
      const stem = file.replace(/(-latin|-vf)?\.woff2$/i, "").toLowerCase();
      const family = stem.replace(/-/g, " ");
      const website = fonts.startsWith("website/");
      if (website ? !WEBSITE_FONTS.has(family) : BANNED_SERIF_OR_SLAB_RE.test(family)) {
        report({
          rule: "TE-TYPE-000",
          severity: "error",
          file: `${fonts}/${file}`,
          message: `Unapproved font file '${file}'`,
          fix: website ? "Check the website type list in DESIGN.md." : "Replace with locked Familjen Grotesk / Commit Mono.",
        });
      }
      const matched = licFiles.find((l) => l.replace(/(-ofl|-license)?\.txt$/i, "").toLowerCase() === stem);
      if (!matched) {
        report({
          rule: "TE-TYPE-003",
          severity: "error",
          file: `${fonts}/${file}`,
          message: `Bundled font '${file}' lacks exact full-stem license file (${stem}.txt) in ${licenses}/`,
          fix: `Add ${licenses}/${stem}.txt with full SIL OFL 1.1 / Apache-2.0 text.`,
        });
      } else {
        const licText = fs.readFileSync(path.join(lDir, matched), "utf8");
        if (/ITF\s+Free\s+Font\s+License/i.test(licText)) {
          report({
            rule: "TE-TYPE-003",
            severity: "error",
            file: `${licenses}/${matched}`,
            message: "Fontshare ITF Free Font License forbids AGPL-3.0 redistribution",
            fix: "Ship SIL OFL 1.1, Apache-2.0, or MIT fonts only.",
          });
        }
      }
    }
  }
}

function decodePngPixels(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 33 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let palette = null;
  let trns = null;
  const idats = [];
  for (let off = 8; off + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "PLTE") {
      palette = data;
    } else if (type === "tRNS") {
      trns = data;
    } else if (type === "IDAT") {
      idats.push(data);
    } else if (type === "IEND") {
      break;
    }
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
  const bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
  const stride = Math.ceil((width * channels * bitDepth) / 8);
  const scan = new Uint8Array(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const byte = raw[srcOff + x];
      const a = x >= bpp ? scan[dstOff + x - bpp] : 0;
      const b = y > 0 ? scan[dstOff - stride + x] : 0;
      const c = x >= bpp && y > 0 ? scan[dstOff - stride + x - bpp] : 0;
      scan[dstOff + x] =
        (byte + (filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth(a, b, c) : 0)) &
        0xff;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4;
      if (colorType === 6 && bitDepth === 8) {
        const i = rowOff + x * 4;
        rgba[out] = scan[i];
        rgba[out + 1] = scan[i + 1];
        rgba[out + 2] = scan[i + 2];
        rgba[out + 3] = scan[i + 3];
      } else if (colorType === 3) {
        const perByte = 8 / bitDepth;
        const shift = 8 - bitDepth - (x % perByte) * bitDepth;
        const idx = (scan[rowOff + Math.floor(x / perByte)] >> shift) & ((1 << bitDepth) - 1);
        rgba[out] = palette ? palette[idx * 3] : 255;
        rgba[out + 1] = palette ? palette[idx * 3 + 1] : 255;
        rgba[out + 2] = palette ? palette[idx * 3 + 2] : 255;
        rgba[out + 3] = trns && idx < trns.length ? trns[idx] : 255;
      } else if (colorType === 4 && bitDepth === 8) {
        const i = rowOff + x * 2;
        rgba[out] = rgba[out + 1] = rgba[out + 2] = scan[i];
        rgba[out + 3] = scan[i + 1];
      } else if (colorType === 2 && bitDepth === 8) {
        const i = rowOff + x * 3;
        rgba[out] = scan[i];
        rgba[out + 1] = scan[i + 1];
        rgba[out + 2] = scan[i + 2];
        rgba[out + 3] = 255;
      }
    }
  }
  return { width, height, rgba };
}

function checkBayerInvariants() {
  const modules = [
    { file: "extension/popup.js", checkCellConst: true },
    { file: "extension/result.js", checkCellConst: true },
    { file: "website/src/components/BayerPageGraphics.tsx", checkCellConst: false },
  ];
  for (const { file, checkCellConst } of modules) {
    const abs = path.join(ROOT, file);
    if (!fs.existsSync(abs)) {
      report({
        rule: "TE-DITHER-001",
        severity: "error",
        file,
        message: `Expected Bayer dither module '${file}' is missing`,
        fix: "Preserve 2px Bayer 4x4 ordered dithering.",
      });
      continue;
    }
    const text = fs.readFileSync(abs, "utf8");
    const lines = text.split(/\r?\n/);
    if (!/BAYER_4X4/.test(text)) {
      report({
        rule: "TE-DITHER-001",
        severity: "error",
        file,
        message: "Missing BAYER_4X4 ordered dither matrix",
        fix: "Keep the canonical 4x4 Bayer matrix.",
      });
    }
    if (checkCellConst && !/BAYER_CELL\s*=\s*2\b/.test(text)) {
      report({
        rule: "TE-DITHER-001",
        severity: "error",
        file,
        message: "BAYER_CELL must equal 2",
        fix: "Set const BAYER_CELL = 2.",
      });
    }
    if (file === "website/src/components/BayerPageGraphics.tsx") {
      for (let i = 0; i < lines.length; i++) {
        const bm = lines[i].match(/\bbayerMask\(\s*(\d+)/);
        if (bm && Number(bm[1]) !== 2) {
          report({
            rule: "TE-DITHER-001",
            severity: "error",
            file,
            line: i + 1,
            message: `bayerMask step ${bm[1]}px breaks the contiguous 2px cell law`,
            fix: "Pass step 2 to bayerMask(2, density).",
          });
        }
      }
    }
    if (!/crispEdges/.test(text)) {
      report({
        rule: "TE-DITHER-001",
        severity: "error",
        file,
        message: "Missing crispEdges shape-rendering on Bayer SVG output",
        fix: "Add shape-rendering='crispEdges'.",
      });
    }
    for (let i = 0; i < lines.length; i++) {
      if (/filter\s*:\s*blur\(|<feGaussianBlur\b/i.test(lines[i])) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file,
          line: i + 1,
          message: "Blur/glow filter found inside a Bayer dither module",
          fix: "Remove blur and glow behind dithered cells.",
        });
      }
    }
  }

  // Enforce contiguous 2px Bayer tiles on inline SVG dither patterns in website CSS/TS
  for (const rel of TARGET_FILES.filter((f) => f.startsWith("website/"))) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const lines = fs.readFileSync(abs, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/url\(\s*(["'])data:image\/svg\+xml,([\s\S]*?)\1\s*\)/i);
      if (!m) continue;
      let svg;
      try {
        svg = decodeURIComponent(m[2]);
      } catch {
        continue;
      }
      if (!/M\d+\s+\d+h\d+v\d+/i.test(svg)) continue;
      const wMatch = svg.match(/\bwidth=['"](\d+)['"]/i);
      const cellMatch = svg.match(/h(\d+)v(\d+)/i);
      const tileW = wMatch ? Number(wMatch[1]) : 0;
      const cellW = cellMatch ? Number(cellMatch[1]) : 0;
      if (cellW > 2) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: rel,
          line: i + 1,
          message: `Inline dither SVG uses ${cellW}px cells instead of contiguous 2px cells`,
          fix: "Use 2px cells (h2v2) on an 8x8 Bayer 4x4 tile.",
        });
      }
      if (tileW > 8 && cellW <= 2) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: rel,
          line: i + 1,
          message: `Inline dither SVG tile is ${tileW}px wide with ${cellW}px dots (spaced polka-dot grid)`,
          fix: "Use an 8x8 contiguous 2px Bayer 4x4 tile with shape-rendering='crispEdges'.",
        });
      }
      if (!/shape-rendering=['"]crispEdges['"]/i.test(svg)) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: rel,
          line: i + 1,
          message: "Inline dither SVG missing shape-rendering='crispEdges'",
          fix: "Add shape-rendering='crispEdges' to the SVG root.",
        });
      }
    }
  }

  // Enforce contiguous 2px Bayer 8x8, achromatic white, and tapered outer alpha on website/src/assets/horizon.png
  const horizonRel = "website/src/assets/horizon.png";
  const horizonAbs = path.join(ROOT, horizonRel);
  if (!fs.existsSync(horizonAbs)) {
    report({
      rule: "TE-DITHER-001",
      severity: "error",
      file: horizonRel,
      message: "Missing website/src/assets/horizon.png Bayer horizon asset",
      fix: "Generate an 800x90 contiguous pure-white Bayer 8x8 PNG with tapered outer alpha.",
    });
  } else {
    const png = decodePngPixels(horizonAbs);
    if (!png || png.width !== 800 || png.height !== 90) {
      report({
        rule: "TE-DITHER-001",
        severity: "error",
        file: horizonRel,
        message: `horizon.png must be 800x90 for exact 2px cells at 1600x180 (got ${png ? `${png.width}x${png.height}` : "invalid PNG"})`,
        fix: "Regenerate horizon.png at 800x90.",
      });
    } else {
      let oddLit = 0;
      let nonWhite = 0;
      let topMaxAlpha = 0;
      let tailMaxAlpha = 0;
      for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
          const idx = (y * png.width + x) * 4;
          const a = png.rgba[idx + 3];
          if (a === 0) continue;
          if (y & 1) oddLit++;
          if (png.rgba[idx] !== 255 || png.rgba[idx + 1] !== 255 || png.rgba[idx + 2] !== 255) nonWhite++;
          if (y < 12 && a > topMaxAlpha) topMaxAlpha = a;
          if (y >= 55 && a > tailMaxAlpha) tailMaxAlpha = a;
        }
      }
      if (oddLit === 0) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: horizonRel,
          message: "horizon.png leaves every odd row empty (spaced polka-dot grid instead of contiguous 2px cells)",
          fix: "Bake horizon.png with contiguous 2px cells on an 8x8 Bayer matrix.",
        });
      }
      if (nonWhite > 0) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: horizonRel,
          message: `horizon.png has ${nonWhite} non-white pixel(s); BayerHorizon must stay achromatic white`,
          fix: "Keep RGB at (255, 255, 255) and vary density + alpha only.",
        });
      }
      if (topMaxAlpha === 0 || tailMaxAlpha >= topMaxAlpha) {
        report({
          rule: "TE-DITHER-001",
          severity: "error",
          file: horizonRel,
          message: `horizon.png lacks an outer alpha fade (top max alpha=${topMaxAlpha}, tail max alpha=${tailMaxAlpha})`,
          fix: "Taper alpha smoothly toward 0 as the horizon fades down so outer dots melt into --d-bg.",
        });
      }
    }
  }
}

// ---------- Execute All Rules ----------

checkLockedPaletteMath();
for (const rel of TARGET_FILES) lintWholeFile(rel);
checkFontFilesAndLicenses();
checkBayerInvariants();

const errors = findings.filter((f) => f.severity === "error");
const warns = findings.filter((f) => f.severity === "warn");

if (AS_JSON) {
  console.log(
    JSON.stringify(
      {
        spec: "Rig for Red (#75022c) + Cool Hue-265 Slate + Preserved Verdicts + Grain + Instrument",
        summary: { errors: errors.length, warnings: warns.length, total: findings.length },
        findings,
      },
      null,
      2,
    ),
  );
} else {
  const byRule = new Map();
  for (const f of findings) byRule.set(f.rule, (byRule.get(f.rule) || 0) + 1);

  console.log("Turing Eyes Design Lint (Locked: Rig for Red #75022c · Cool Hue-265 Slate · Instrument)");
  console.log("==============================================================================");
  if (!findings.length) {
    console.log("PASS: 0 errors, 0 warnings.");
  } else {
    console.log(`Found ${errors.length} error(s), ${warns.length} warning(s) across ${TARGET_FILES.length} source files + font bundles.\n`);
    console.log("Summary by rule:");
    for (const [rule, count] of [...byRule.entries()].sort()) {
      console.log(`  ${rule.padEnd(18)} ${count}`);
    }
    console.log("\nSample findings (first 20):");
    for (const f of findings.slice(0, 20)) {
      const loc = f.line ? `${f.file}:${f.line}` : f.file;
      console.log(`  [${f.severity.toUpperCase()}] ${f.rule} ${loc} - ${f.message}`);
    }
    if (findings.length > 20) {
      console.log(`  ... and ${findings.length - 20} more (pass --json for full list).`);
    }
  }
}

if (STRICT && errors.length > 0) process.exit(1);
