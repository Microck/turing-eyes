import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AUTO_CUTOFF,
  classifyScores,
  type BadgePreferences,
  type Category,
  type PostScores,
  type ScoringMode,
} from "../data/content";

export const kind = (category: Category) =>
  category === "assisted" ? "ai_edited" : category;

export function badgeSettings(prefs: BadgePreferences) {
  return Object.fromEntries(
    Object.entries(prefs.categories).map(([category, cfg]) => [
      kind(category as Category),
      {
        show: cfg.visible,
        label: cfg.label,
        showScore: cfg.showScore,
        opacity: cfg.opacity,
        tint: cfg.fillTint,
      },
    ])
  );
}

declare global {
  interface Window {
    feedLens: {
      display(
        node: HTMLElement,
        report: object,
        threshold: number | null,
        range: null,
        prefs?: object
      ): HTMLElement;
    };
  }
}

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;
const SVG_NS = "http://www.w3.org/2000/svg";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function polarPoint(cx: number, cy: number, r: number, deg: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(cx + r * Math.sin(rad)).toFixed(2)} ${(cy - r * Math.cos(rad)).toFixed(2)}`;
}

/**
 * Pie wedge covering the semicircle gauge from -92 deg up to the current
 * sweep angle so all 30 Bayer segments and their glow reveal radially.
 */
function gaugeWedgePath(cx: number, cy: number, r: number, frac: number): string {
  const clamped = Math.max(0, Math.min(1, frac));
  if (clamped <= 0.001) return "";
  const startDeg = -92;
  const endDeg = -90 + clamped * 180 + (clamped >= 0.999 ? 2 : 0);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M${cx} ${cy}L${polarPoint(cx, cy, r, startDeg)}A${r} ${r} 0 ${large} 1 ${polarPoint(cx, cy, r, endDeg)}Z`;
}

export function TuringBadge({
  category,
  score,
  prefs,
  surface = "dark",
  expanded = false,
  controlsId,
  onClick,
  asDisplay = false,
}: {
  category: Category;
  score?: number;
  prefs: BadgePreferences;
  surface?: "dark" | "light";
  expanded?: boolean;
  controlsId?: string;
  onClick?: () => void;
  asDisplay?: boolean;
}) {
  const mount = useRef<HTMLSpanElement>(null);
  const visible = prefs.categories[category].visible;

  useLayoutEffect(() => {
    const node = mount.current;
    if (!node) return;
    const badges = badgeSettings(prefs);
    badges[kind(category)].show = true;
    const probs = [0, 0, 0];
    probs[{ human: 0, ai: 1, assisted: 2 }[category]] = (score ?? 0) / 100;
    const host = window.feedLens.display(
      node,
      {
        verdict: kind(category),
        probs,
        aiScore: 0,
        aiCutoff: AUTO_CUTOFF / 100,
      },
      null,
      null,
      { badges, iconStyle: prefs.style, badgeOutline: prefs.outline }
    );
    host.style.position = "static";
    const button = host.shadowRoot!.querySelector("button")!;
    host.shadowRoot!.querySelector("aside")!.remove();
    button.popoverTargetElement = null;
    button.removeAttribute("aria-haspopup");
    host.inert = asDisplay;
    node.replaceChildren(host);
  }, [
    category,
    score,
    prefs.categories,
    prefs.style,
    prefs.outline,
    surface,
    asDisplay,
    visible,
  ]);

  useLayoutEffect(() => {
    const button =
      mount.current?.firstElementChild?.shadowRoot?.querySelector("button");
    if (!button || asDisplay) return;
    button.onclick = () => onClick?.();
    button.setAttribute("aria-expanded", String(expanded));
    if (controlsId) button.setAttribute("aria-controls", controlsId);
  });

  if (!visible && !asDisplay) return null;
  return (
    <span
      ref={mount}
      className="te-badge"
      style={{
        color: surface === "dark" ? "#fff" : "#000",
        opacity: visible ? 1 : 0.4,
      }}
    />
  );
}

export function BreakdownPopover({
  id,
  scores,
  mode,
  cutoff,
  onClose,
  className,
  animateFromZero = true,
}: {
  id?: string;
  scores: PostScores;
  mode: ScoringMode;
  cutoff: number;
  onClose?: () => void;
  className?: string;
  animateFromZero?: boolean;
}) {
  const autoId = useId();
  const clipUid = useId().replace(/:/g, "");
  const reducedMotion = useReducedMotion();
  const mount = useRef<HTMLDivElement>(null);
  const prevStateRef = useRef<{
    postKey: string;
    value: number;
    ai: number;
    assisted: number;
    human: number;
  } | null>(null);

  useLayoutEffect(() => {
    const node = mount.current;
    if (!node) return;

    const { ai, assisted, human } = scores;
    const classified = classifyScores(scores, mode, cutoff);
    const report = {
      probs: [human / 100, ai / 100, assisted / 100],
      verdict: kind(classified.category),
      aiScore: (ai + assisted / 2) / 100,
      aiCutoff: AUTO_CUTOFF / 100,
    };

    const host = window.feedLens.display(
      node,
      report,
      mode === "automatic" ? null : cutoff,
      null
    );

    // Adopt the real 0.2.7 <aside> into scoped light DOM so Skullet measures every
    // real gauge well, readout, score bar, and note without Shadow DOM blindness.
    const panel = host.shadowRoot!.querySelector("aside")!;
    panel.removeAttribute("popover");
    panel.removeAttribute("role");
    panel.classList.add("te-result-aside");
    node.replaceChildren(panel);

    const postKey = `${ai}-${assisted}-${human}-${mode}`;
    const targetValue = classified.displayValue;
    const targetPct = Math.round(targetValue);
    const prev = prevStateRef.current;
    const isSamePost = prev?.postKey === postKey;
    prevStateRef.current = { postKey, value: targetValue, ai, assisted, human };

    // Inside Skullet's off-screen measurement ghost, or with reduced motion, keep
    // final dimensions immediately so skeleton bones match exact resting geometry.
    const inSkulletGhost = Boolean(
      node.closest("[skullet-ghost], [skullet-loading]")
    );
    if (reducedMotion || inSkulletGhost) {
      return;
    }

    // Only skip the 0->target entrance sweep when dragging the cutoff slider on the same post.
    const fromZero = !isSamePost && (animateFromZero || prev !== null);
    const gaugeStartVal = isSamePost
      ? prev!.value
      : fromZero
        ? 0
        : targetValue;

    // 1. Prepare radial SVG <clipPath> over the real 30-segment Bayer gauge + glow
    const gaugeSvg = panel.querySelector<SVGSVGElement>(".g-svg");
    const strongEl = panel.querySelector<HTMLElement>(".g-read strong");
    const deltaEl = panel.querySelector<HTMLElement>(".g-read .delta");
    const isCustomDelta = mode === "custom" && deltaEl !== null;

    let clipPathEl: SVGPathElement | null = null;
    if (gaugeSvg && Math.abs(targetValue - gaugeStartVal) > 0.25) {
      const defs =
        gaugeSvg.querySelector("defs") ??
        gaugeSvg.insertBefore(
          document.createElementNS(SVG_NS, "defs"),
          gaugeSvg.firstChild
        );
      const clipId = `te-gclip-${clipUid}`;
      const clip = document.createElementNS(SVG_NS, "clipPath");
      clip.setAttribute("id", clipId);
      clipPathEl = document.createElementNS(SVG_NS, "path");
      clipPathEl.setAttribute("d", gaugeWedgePath(128, 124, 124, gaugeStartVal / 100));
      clip.appendChild(clipPathEl);
      defs.appendChild(clip);

      // Wrap the glow group and lit Bayer segment paths (everything after the dim track <g>
      // and before the caliper <g> + endpoint <text> labels) so only lit segments sweep.
      const children = Array.from(gaugeSvg.children);
      const glowGroup = children.find(
        (el) => el.tagName === "g" && el.getAttribute("opacity") === "0.25"
      );
      const litPaths = children.filter(
        (el) =>
          el.tagName === "path" &&
          el.getAttribute("shape-rendering") === "crispEdges"
      );
      if (glowGroup || litPaths.length > 0) {
        const sweepGroup = document.createElementNS(SVG_NS, "g");
        sweepGroup.setAttribute("clip-path", `url(#${clipId})`);
        const insertBeforeNode = glowGroup ?? litPaths[0];
        gaugeSvg.insertBefore(sweepGroup, insertBeforeNode);
        if (glowGroup) sweepGroup.appendChild(glowGroup);
        for (const p of litPaths) sweepGroup.appendChild(p);
      }
    }

    // 2. Prepare the 3 real Bayer score bars (AI, Assisted, Human) for ref-driven sweep
    type BarAnim = {
      row: HTMLElement;
      fillRect: SVGRectElement | null;
      tipRect: SVGRectElement | null;
      textNode: Text | null;
      fromW: number;
      toW: number;
      fromPct: number;
      toPct: number;
      delayMs: number;
    };

    const barTargets = [ai, assisted, human];
    const barPrev = prev ? [prev.ai, prev.assisted, prev.human] : [0, 0, 0];
    const footers = Array.from(panel.querySelectorAll<HTMLElement>(".rows footer"));
    const barAnims: BarAnim[] = footers.map((row, idx) => {
      const svg = row.querySelector<SVGSVGElement>(".hb-svg");
      const rects = svg ? Array.from(svg.querySelectorAll<SVGRectElement>("rect")) : [];
      // rects[0] = track background, rects[1] = Bayer fill, rects[2] = 2px solid tip
      const fillRect = rects[1] ?? null;
      const tipRect = rects[2] ?? null;
      const toW = fillRect ? Number(fillRect.getAttribute("width") || 0) : 0;
      const toPct = barTargets[idx] ?? 0;
      const fromPct = isSamePost ? barPrev[idx] : fromZero ? 0 : toPct;
      const fromW =
        toPct > 0 ? Math.round((fromPct / toPct) * toW) : 0;

      // Trailing percentage is the last Text child of <footer>
      let textNode: Text | null = null;
      for (let i = row.childNodes.length - 1; i >= 0; i -= 1) {
        const child = row.childNodes[i];
        if (child.nodeType === Node.TEXT_NODE && child.textContent?.includes("%")) {
          textNode = child as Text;
          break;
        }
      }

      if (fromZero) {
        row.style.opacity = "0";
        row.style.transform = "translateY(5px)";
      }
      if (fillRect && fromW !== toW) {
        fillRect.setAttribute("width", String(fromW));
      }
      if (tipRect && fromW !== toW) {
        tipRect.setAttribute("x", String(Math.max(0, fromW - 2)));
        tipRect.setAttribute("opacity", fromW > 0 ? "1" : "0");
      }
      if (textNode && fromPct !== toPct) {
        textNode.textContent = `${Math.round(fromPct)}%`;
      }

      return {
        row,
        fillRect,
        tipRect,
        textNode,
        fromW,
        toW,
        fromPct,
        toPct,
        delayMs: idx * 45,
      };
    });

    if (strongEl && Math.abs(targetValue - gaugeStartVal) > 0.25) {
      strongEl.textContent = `${Math.round(gaugeStartVal)}%`;
    }

    const gaugeDuration = 540;
    const barDuration = 460;
    const rowFadeDuration = 200;
    const totalDuration = Math.max(
      gaugeDuration,
      barDuration + (barAnims.length - 1) * 45
    );
    let startTime: number | undefined;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - (startTime ??= now);

      // Gauge radial clip + center readout
      const gt = Math.min(1, elapsed / gaugeDuration);
      const ge = easeOutCubic(gt);
      const currentVal = gaugeStartVal + (targetValue - gaugeStartVal) * ge;
      if (clipPathEl) {
        clipPathEl.setAttribute("d", gaugeWedgePath(128, 124, 124, currentVal / 100));
      }
      if (strongEl) {
        const displayNum = gt >= 1 ? targetPct : Math.round(currentVal);
        strongEl.textContent = `${displayNum}%`;
        if (isCustomDelta && deltaEl) {
          const d = displayNum - cutoff;
          deltaEl.textContent = `${d >= 0 ? "+" : ""}${d} vs cutoff`;
        }
      }

      // Score rows entrance + Bayer bar horizontal sweeps
      for (const b of barAnims) {
        const localElapsed = Math.max(0, elapsed - b.delayMs);
        if (fromZero) {
          const rt = Math.min(1, localElapsed / rowFadeDuration);
          const re = easeOutCubic(rt);
          b.row.style.opacity = String(re);
          b.row.style.transform =
            rt >= 1 ? "" : `translateY(${((1 - re) * 5).toFixed(2)}px)`;
        }

        const bt = Math.min(1, localElapsed / barDuration);
        const be = easeOutCubic(bt);
        const curW = Math.round(b.fromW + (b.toW - b.fromW) * be);
        const curPct = Math.round(b.fromPct + (b.toPct - b.fromPct) * be);

        if (b.fillRect) {
          b.fillRect.setAttribute("width", String(curW));
        }
        if (b.tipRect) {
          b.tipRect.setAttribute("x", String(Math.max(0, curW - 2)));
          b.tipRect.setAttribute("opacity", curW > 0 ? "1" : "0");
        }
        if (b.textNode) {
          b.textNode.textContent = `${bt >= 1 ? b.toPct : curPct}%`;
        }
      }

      if (elapsed < totalDuration) {
        raf = requestAnimationFrame(tick);
      } else {
        // Snap exact final DOM values cleanly
        if (clipPathEl) {
          clipPathEl.setAttribute("d", gaugeWedgePath(128, 124, 124, 1));
        }
        for (const b of barAnims) {
          b.row.style.opacity = "";
          b.row.style.transform = "";
        }
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scores, mode, cutoff, reducedMotion, animateFromZero, clipUid]);

  useEffect(() => {
    if (!onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <motion.div
      id={id ?? autoId}
      role="region"
      aria-label="Score breakdown"
      className={`te-breakdown${className ? ` ${className}` : ""}`}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, transform: "scale(0.95) translateY(-4px)" }
      }
      animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0.12 } }
          : {
              opacity: 0,
              transform: "scale(0.96) translateY(-4px)",
              transition: { duration: 0.14, ease: EASE_OUT_STRONG },
            }
      }
      transition={{ duration: 0.2, ease: EASE_OUT_STRONG }}
    >
      <div ref={mount} className="te-panel-host" />
    </motion.div>
  );
}
