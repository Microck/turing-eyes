import { useEffect, useLayoutEffect, useRef } from "react";
import { AUTO_CUTOFF, classifyScores, type BadgePreferences, type Category, type PostScores, type ScoringMode } from "../data/content";

export const kind = (category: Category) => category === "assisted" ? "ai_edited" : category;

export function badgeSettings(prefs: BadgePreferences) {
  return Object.fromEntries(Object.entries(prefs.categories).map(([category, cfg]) => [
    kind(category as Category),
    { show: cfg.visible, label: cfg.label, showScore: cfg.showScore, opacity: cfg.opacity, tint: cfg.fillTint },
  ]));
}

declare global {
  interface Window {
    feedLens: { display(node: HTMLElement, report: object, threshold: number | null, range: null, prefs?: object): HTMLElement };
  }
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
    const host = window.feedLens.display(node, { verdict: kind(category), probs, aiScore: 0, aiCutoff: AUTO_CUTOFF / 100 }, null, null,
      { badges, iconStyle: prefs.style, badgeOutline: prefs.outline });
    host.style.position = "static";
    const button = host.shadowRoot!.querySelector("button")!;
    host.shadowRoot!.querySelector("aside")!.remove();
    button.popoverTargetElement = null;
    button.removeAttribute("aria-haspopup");
    host.inert = asDisplay;
    node.replaceChildren(host);
  }, [category, score, prefs.categories, prefs.style, prefs.outline, surface, asDisplay, visible]);
  useLayoutEffect(() => {
    const button = mount.current?.firstElementChild?.shadowRoot?.querySelector("button");
    if (!button || asDisplay) return;
    button.onclick = () => onClick?.();
    button.setAttribute("aria-expanded", String(expanded));
    if (controlsId) button.setAttribute("aria-controls", controlsId);
  });
  if (!visible && !asDisplay) return null;
  return <span ref={mount} className="te-badge" style={{ color: surface === "dark" ? "#fff" : "#000", opacity: visible ? 1 : .4 }} />;
}

export function BreakdownPopover({
  id,
  scores,
  mode,
  cutoff,
  onClose,
  className,
}: {
  id?: string;
  scores: PostScores;
  mode: ScoringMode;
  cutoff: number;
  onClose?: () => void;
  className?: string;
}) {
  const mount = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = mount.current!;
    const { ai, assisted, human } = scores;
    const report = {
      probs: [human / 100, ai / 100, assisted / 100],
      verdict: kind(classifyScores(scores, mode, cutoff).category),
      aiScore: (ai + assisted / 2) / 100,
      aiCutoff: AUTO_CUTOFF / 100,
    };
    const host = window.feedLens.display(node, report, mode === "automatic" ? null : cutoff, null);
    // Keep the real panel in the page layout instead of the browser top layer.
    Object.assign(host.style, { position: "static", width: "100%" });
    host.shadowRoot!.querySelector("button")!.remove();
    const panel = host.shadowRoot!.querySelector("aside")!;
    panel.removeAttribute("popover");
    panel.removeAttribute("role");
    Object.assign(panel.style, { display: "flex", position: "static", width: "100%", maxHeight: "none" });
    node.replaceChildren(host);
  }, [scores, mode, cutoff]);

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

  return <div ref={mount} id={id} role="region" aria-label="Score breakdown" className={`te-breakdown ${className ?? ""}`} />;
}
