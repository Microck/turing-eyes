import { useLayoutEffect, useRef } from "react";

// React replaces the selected button's indicator. Store its live painted bounds on the
// strip container so rapid clicks and wrapped rows glide smoothly from mid-flight.
const previous = new WeakMap<Element, DOMRect>();

export function SegmentIndicator({ small = false }: { small?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const node = ref.current!;
    const strip = node.parentElement!.parentElement!;
    const from = previous.get(strip);

    if (from && from.width > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const to = node.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (to.width > 0 && to.height > 0 && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)) {
        const sx = from.width / to.width;
        const sy = from.height / to.height;
        node.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
            { transform: "none" },
          ],
          { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
        );
      }
    }

    return () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0) previous.set(strip, rect);
    };
  }, []);

  return <span ref={ref} className={small ? "seg-indicator seg-indicator--sm" : "seg-indicator"} />;
}
