import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Skeleton, SkeletonBox } from "skullet/react";
import {
  AUTO_CUTOFF,
  CATEGORY_META,
  classifyScores,
  type BadgePreferences,
  type Category,
  type PostScores,
  type ScoringMode,
} from "../data/content";

/**
 * Tracks when `/demo/result.js` has populated `window.feedLens`. Starts false so SSR and
 * initial client hydration match without warnings, then flips synchronously before paint if loaded.
 */
function useFeedLensReady(): boolean {
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    if (window.feedLens) {
      setReady(true);
      return;
    }
    const markReady = () => {
      if (window.feedLens) setReady(true);
    };
    const script = document.querySelector<HTMLScriptElement>('script[src="/demo/result.js"]');
    script?.addEventListener("load", markReady, { once: true });
    window.addEventListener("DOMContentLoaded", markReady, { once: true });
    window.addEventListener("load", markReady, { once: true });
    return () => {
      script?.removeEventListener("load", markReady);
      window.removeEventListener("DOMContentLoaded", markReady);
      window.removeEventListener("load", markReady);
    };
  }, []);

  return ready;
}

function BreakdownSkeleton() {
  return (
    <div className="te-breakdown-skeleton" aria-hidden="true">
      <div className="te-skel-gauge">
        <div className="te-skel-arc">
          <SkeletonBox width={196} height={98} radius="98px 98px 0 0" />
          <div className="te-skel-arc-cut">
            <SkeletonBox width={66} height={28} radius={4} />
            <SkeletonBox width={52} height={10} radius={2} />
          </div>
        </div>
      </div>
      <div className="te-skel-rows">
        <div className="te-skel-row">
          <SkeletonBox width={36} height={11} radius={2} />
          <SkeletonBox width={122} height={10} radius={0} />
          <SkeletonBox width={28} height={11} radius={2} />
        </div>
        <div className="te-skel-row">
          <SkeletonBox width={54} height={11} radius={2} />
          <SkeletonBox width={122} height={10} radius={0} />
          <SkeletonBox width={28} height={11} radius={2} />
        </div>
        <div className="te-skel-row">
          <SkeletonBox width={46} height={11} radius={2} />
          <SkeletonBox width={122} height={10} radius={0} />
          <SkeletonBox width={28} height={11} radius={2} />
        </div>
      </div>
      <div className="te-skel-note">
        <SkeletonBox width="100%" height={10} radius={2} />
        <SkeletonBox width="78%" height={10} radius={2} />
      </div>
    </div>
  );
}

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

const SVG_NS = "http://www.w3.org/2000/svg";
const BAR_TRACK_WIDTH = 122;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function polarPoint(cx: number, cy: number, r: number, deg: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(cx + r * Math.sin(rad)).toFixed(2)} ${(cy - r * Math.cos(rad)).toFixed(2)}`;
}

/**
 * Pie wedge covering the semicircle gauge from -92 deg up to the current
 * sweep angle so the 30 Bayer segments reveal radially without resetting to blank.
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
  const feedLensReady = useFeedLensReady();
  const visible = prefs.categories[category].visible;

  useLayoutEffect(() => {
    const node = mount.current;
    if (!node || !feedLensReady || !window.feedLens) return;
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
    feedLensReady,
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
  if (!feedLensReady) {
    return (
      <span
        className="te-badge te-badge--loading"
        data-label={CATEGORY_META[category].name}
        aria-hidden="true"
      >
        <SkeletonBox width={category === "assisted" ? 72 : 52} height={18} radius={0} />
      </span>
    );
  }
  return (
    <span
      ref={mount}
      className="te-badge"
      data-label={CATEGORY_META[category].name}
      style={{
        color: surface === "dark" ? "#fff" : "#000",
        opacity: visible ? 1 : 0.4,
      }}
    />
  );
}

interface PrevBreakdown {
  category: Category;
  value: number;
  ai: number;
  assisted: number;
  human: number;
  replayKey: number;
}

export function BreakdownPopover({
  id,
  scores,
  mode,
  cutoff,
  onClose,
  className,
  replayKey = 0,
}: {
  id?: string;
  scores: PostScores;
  mode: ScoringMode;
  cutoff: number;
  onClose?: () => void;
  className?: string;
  /** Increment to replay the 0 -> target sweep on the same passage (e.g. clicking Check selection). */
  replayKey?: number;
}) {
  const autoId = useId();
  const clipUid = useId().replace(/:/g, "");
  const feedLensReady = useFeedLensReady();
  const { category, displayValue, gaugeLabel } = classifyScores(scores, mode, cutoff);
  const mount = useRef<HTMLDivElement>(null);
  const prevRef = useRef<PrevBreakdown | null>(null);

  useLayoutEffect(() => {
    const node = mount.current;
    if (!node || !feedLensReady || !window.feedLens) return;

    const { ai, assisted, human } = scores;
    const report = {
      probs: [human / 100, ai / 100, assisted / 100],
      verdict: kind(category),
      aiScore: (ai + assisted / 2) / 100,
      aiCutoff: AUTO_CUTOFF / 100,
    };

    const host = window.feedLens.display(
      node,
      report,
      mode === "automatic" ? null : cutoff,
      null
    );

    const panel = host.shadowRoot!.querySelector("aside")!;
    panel.removeAttribute("popover");
    panel.removeAttribute("role");
    panel.classList.add("te-result-aside");

    // Capture previous gauge lit segments before replacing DOM so downward sweeps
    // within the same verdict color retract smoothly instead of snapping.
    const prevSvg = node.querySelector<SVGSVGElement>(".g-svg");
    const prev = prevRef.current;
    const isFreshReplay = prev !== null && replayKey !== prev.replayKey;
    const isInitial = prev === null || isFreshReplay;
    const sameVerdict = !isInitial && prev.category === category;
    const isRetracting = sameVerdict && prev.value > displayValue + 0.25 && prevSvg !== null;

    let retractedPatterns: Node[] = [];
    let retractedNodes: Node[] = [];
    if (isRetracting && prevSvg) {
      retractedPatterns = Array.from(prevSvg.querySelectorAll("defs pattern")).map((n) => n.cloneNode(true));
      const prevGlow = Array.from(prevSvg.querySelectorAll("g")).find(
        (el) => el.getAttribute("opacity") === "0.25"
      );
      const prevLit = Array.from(prevSvg.querySelectorAll("path")).filter(
        (el) => el.getAttribute("shape-rendering") === "crispEdges"
      );
      if (prevGlow) retractedNodes.push(prevGlow.cloneNode(true));
      for (const p of prevLit) retractedNodes.push(p.cloneNode(true));
    }

    node.replaceChildren(panel);

    const nextSnapshot: PrevBreakdown = {
      category,
      value: displayValue,
      ai,
      assisted,
      human,
      replayKey,
    };
    prevRef.current = nextSnapshot;

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // On initial reveal or explicit re-scan, sweep cleanly from 0.
    // On tab/badge/cutoff switches, morph directly from the previous reading so numbers and bars never flash 0.
    const startNumber = isInitial ? 0 : prev.value;
    const targetPct = Math.round(displayValue);
    const gaugeStartVal = isRetracting
      ? prev.value
      : sameVerdict
        ? Math.min(prev.value, displayValue)
        : 0;
    const shouldSweepGauge =
      isInitial ||
      !sameVerdict ||
      Math.abs(displayValue - prev.value) > 0.25;

    const gaugeSvg = panel.querySelector<SVGSVGElement>(".g-svg");
    const strongEl = panel.querySelector<HTMLElement>(".g-read strong");
    const deltaEl = panel.querySelector<HTMLElement>(".g-read .delta");
    const isCustomDelta = mode === "custom" && deltaEl !== null;

    let clipPathEl: SVGPathElement | null = null;
    let swapTargetNodes: { group: SVGGElement; finalNodes: Element[]; tempPatterns: Node[] } | null = null;
    if (gaugeSvg && shouldSweepGauge && (displayValue > 0.25 || isRetracting)) {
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

      const children = Array.from(gaugeSvg.children);
      const glowGroup = children.find(
        (el) => el.tagName === "g" && el.getAttribute("opacity") === "0.25"
      );
      const litPaths = children.filter(
        (el) =>
          el.tagName === "path" &&
          el.getAttribute("shape-rendering") === "crispEdges"
      );
      if (glowGroup || litPaths.length > 0 || retractedNodes.length > 0) {
        const sweepGroup = document.createElementNS(SVG_NS, "g");
        sweepGroup.setAttribute("clip-path", `url(#${clipId})`);
        const insertBeforeNode = glowGroup ?? litPaths[0] ?? gaugeSvg.lastElementChild;
        gaugeSvg.insertBefore(sweepGroup, insertBeforeNode);
        if (isRetracting && retractedNodes.length > 0) {
          const finalNodes: Element[] = [];
          if (glowGroup) {
            glowGroup.remove();
            finalNodes.push(glowGroup);
          }
          for (const p of litPaths) {
            p.remove();
            finalNodes.push(p);
          }
          for (const pat of retractedPatterns) defs.appendChild(pat);
          for (const rn of retractedNodes) sweepGroup.appendChild(rn);
          swapTargetNodes = { group: sweepGroup, finalNodes, tempPatterns: retractedPatterns };
        } else {
          if (glowGroup) sweepGroup.appendChild(glowGroup);
          for (const p of litPaths) sweepGroup.appendChild(p);
        }
      }
    }

    // Morph the 3 horizontal Bayer score bars (plus their behind-layer bloom rects) directly between readings.
    type BarAnim = {
      row: HTMLElement;
      bloomRect: SVGRectElement | null;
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
    const barPrev = isInitial ? [0, 0, 0] : [prev.ai, prev.assisted, prev.human];
    const footers = Array.from(panel.querySelectorAll<HTMLElement>(".rows footer"));
    const barAnims: BarAnim[] = footers.map((row, idx) => {
      const svg = row.querySelector<SVGSVGElement>(".hb-svg");
      const bloomRect = svg?.querySelector<SVGRectElement>("rect.hb-bloom") ?? null;
      const rects = svg
        ? Array.from(svg.querySelectorAll<SVGRectElement>("rect:not(.hb-bloom)"))
        : [];
      const fillRect = rects[1] ?? null;
      const tipRect = rects[2] ?? null;
      const toW = fillRect ? Number(fillRect.getAttribute("width") || 0) : 0;
      const toPct = barTargets[idx] ?? 0;
      const fromPct = barPrev[idx] ?? 0;
      const fromW = Math.round((fromPct / 100) * BAR_TRACK_WIDTH);

      let textNode: Text | null = null;
      for (let i = row.childNodes.length - 1; i >= 0; i -= 1) {
        const child = row.childNodes[i];
        if (child.nodeType === Node.TEXT_NODE && child.textContent?.includes("%")) {
          textNode = child as Text;
          break;
        }
      }

      if (bloomRect && fromW !== toW) {
        bloomRect.setAttribute("width", String(fromW));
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
        bloomRect,
        fillRect,
        tipRect,
        textNode,
        fromW,
        toW,
        fromPct,
        toPct,
        delayMs: isInitial ? idx * 36 : 0,
      };
    });

    const needsNumberAnim = Math.abs(displayValue - startNumber) > 0.25;
    if (strongEl && needsNumberAnim) {
      const startInt = Math.round(startNumber);
      strongEl.textContent = `${startInt}%`;
      if (isCustomDelta && deltaEl) {
        const d = startInt - cutoff;
        deltaEl.textContent = `${d >= 0 ? "+" : ""}${d} vs cutoff`;
      }
    }

    const anyBarMoves = barAnims.some((b) => b.fromW !== b.toW || b.fromPct !== b.toPct);
    if (!clipPathEl && !needsNumberAnim && !anyBarMoves) return;

    const gaugeDuration = isInitial ? 460 : 340;
    const barDuration = isInitial ? 400 : 300;
    const totalDuration = Math.max(
      gaugeDuration,
      barDuration + (isInitial ? (barAnims.length - 1) * 36 : 0)
    );
    let startTime: number | undefined;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - (startTime ??= now);

      const gt = Math.min(1, elapsed / gaugeDuration);
      const ge = easeOutCubic(gt);
      if (clipPathEl) {
        const curArc = gaugeStartVal + (displayValue - gaugeStartVal) * ge;
        clipPathEl.setAttribute("d", gaugeWedgePath(128, 124, 124, curArc / 100));
      }
      if (strongEl && needsNumberAnim) {
        const curNum = gt >= 1 ? targetPct : Math.round(startNumber + (displayValue - startNumber) * ge);
        strongEl.textContent = `${curNum}%`;
        if (isCustomDelta && deltaEl) {
          const d = curNum - cutoff;
          deltaEl.textContent = `${d >= 0 ? "+" : ""}${d} vs cutoff`;
        }
      }

      for (const b of barAnims) {
        const localElapsed = Math.max(0, elapsed - b.delayMs);
        const bt = Math.min(1, localElapsed / barDuration);
        const be = easeOutCubic(bt);
        const curW = Math.round(b.fromW + (b.toW - b.fromW) * be);
        const curPct = Math.round(b.fromPct + (b.toPct - b.fromPct) * be);

        if (b.bloomRect) {
          b.bloomRect.setAttribute("width", String(curW));
        }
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
        if (swapTargetNodes) {
          swapTargetNodes.group.replaceChildren(...swapTargetNodes.finalNodes);
          for (const pat of swapTargetNodes.tempPatterns) pat.parentNode?.removeChild(pat);
        }
        if (clipPathEl) {
          clipPathEl.setAttribute("d", gaugeWedgePath(128, 124, 124, 1));
        }
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [feedLensReady, scores, mode, cutoff, category, displayValue, clipUid, replayKey]);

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
    <div
      id={id ?? autoId}
      role="region"
      aria-label="Score breakdown"
      className={`te-breakdown${className ? ` ${className}` : ""}`}
    >
      <Skeleton
        loading={!feedLensReady}
        label={`Loading score breakdown (${Math.round(displayValue)}% ${gaugeLabel})`}
        skeleton={<BreakdownSkeleton />}
      >
        <div ref={mount} className="te-panel-host">
          <span>{Math.round(displayValue)}% {gaugeLabel}</span>
        </div>
      </Skeleton>
    </div>
  );
}
