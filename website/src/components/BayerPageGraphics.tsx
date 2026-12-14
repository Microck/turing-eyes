import { useEffect, useMemo, useRef } from "react";
import { usePrefersReducedMotion } from "../utils/reducedMotion";

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function bayerThreshold(col: number, row: number): number {
  return (BAYER_4X4[row & 3][col & 3] + 0.5) / 16;
}

/**
 * Full-width crisp 2px Bayer dither horizon band rendered behind the Hero top edge
 * and Closing panel. Uses a 1440px native coordinate grid with 2px squares (4px pitch)
 * so every dot matches Turing Eyes' micro-pixel Bayer precision on 1x and Retina screens.
 */
export function BayerHorizonBackdrop({
  variant = "hero",
}: {
  variant?: "hero" | "closing";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const width = 1440;
  const height = variant === "hero" ? 216 : 156;

  const { silverPath, coralPath } = useMemo(() => {
    const step = 4;
    const dot = 2;
    const cols = Math.floor(width / step);
    const rows = Math.floor(height / step);
    const silver: string[] = [];
    const coral: string[] = [];

    for (let r = 0; r < rows; r++) {
      const yNorm = r / (rows - 1);
      const verticalFalloff =
        variant === "hero"
          ? Math.pow(1 - yNorm, 2.05)
          : Math.pow(yNorm, 2.1);

      for (let c = 0; c < cols; c++) {
        const xNorm = c / (cols - 1);
        const wave =
          0.5 +
          0.26 * Math.sin(xNorm * Math.PI * 3.4 + (variant === "hero" ? 0.5 : 1.5)) +
          0.2 * Math.cos(xNorm * Math.PI * 7.0);
        const baseDensity = verticalFalloff * (0.28 + 0.44 * wave);
        const t = bayerThreshold(c, r);

        const distFocus = Math.hypot(
          (xNorm - (variant === "hero" ? 0.72 : 0.78)) * 2.1,
          (variant === "hero" ? yNorm : 1 - yNorm) * 1.7
        );
        const coralDensity = Math.max(0, 0.54 - distFocus * 0.72) * verticalFalloff;

        if (coralDensity > t) {
          coral.push(`M${c * step} ${r * step}h${dot}v${dot}h-${dot}z`);
        } else if (baseDensity > t) {
          silver.push(`M${c * step} ${r * step}h${dot}v${dot}h-${dot}z`);
        }
      }
    }

    return { silverPath: silver.join(""), coralPath: coral.join("") };
  }, [variant, width, height]);

  // On-demand pointer-reactive 2px coral Bayer lens on desktop fine pointers (zero idle GPU!)
  useEffect(() => {
    if (reducedMotion || variant !== "hero") return;
    if (typeof window === "undefined") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let visible = true;
    let rect = canvas.getBoundingClientRect();
    const step = 4;

    const refreshRect = () => {
      rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    refreshRect();

    const drawSpot = (clientX: number, clientY: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      if (mx < -120 || mx > w + 120 || my < -120 || my > h + 120) return;

      const radius = 128;
      const c0 = Math.max(0, Math.floor((mx - radius) / step));
      const c1 = Math.min(Math.ceil(w / step), Math.ceil((mx + radius) / step));
      const r0 = Math.max(0, Math.floor((my - radius) / step));
      const r1 = Math.min(Math.ceil(h / step), Math.ceil((my + radius) / step));

      ctx.fillStyle = "rgba(242, 109, 107, 0.28)";
      for (let r = r0; r < r1; r++) {
        for (let c = c0; c < c1; c++) {
          const px = c * step + 1;
          const py = r * step + 1;
          const d = Math.hypot(px - mx, py - my);
          if (d >= radius) continue;
          const strength = Math.pow(1 - d / radius, 1.9) * 0.62;
          if (strength > bayerThreshold(c, r)) {
            ctx.fillRect(c * step, r * step, 2, 2);
          }
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!visible || document.hidden || e.pointerType !== "mouse") return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => drawSpot(e.clientX, e.clientY));
    };

    const onLeave = () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (!visible) {
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        refreshRect();
      }
    });
    io.observe(parent);

    parent.addEventListener("pointermove", onMove, { passive: true });
    parent.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("resize", refreshRect, { passive: true });
    window.addEventListener("scroll", refreshRect, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", refreshRect);
      window.removeEventListener("scroll", refreshRect);
    };
  }, [reducedMotion, variant]);

  return (
    <div
      className={`bayer-horizon bayer-horizon--${variant}`}
      aria-hidden="true"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMin slice"
        className="bayer-horizon-svg"
      >
        <path d={silverPath} fill="oklch(1 0 0 / 0.085)" shapeRendering="crispEdges" />
        <path d={coralPath} fill="oklch(0.706 0.169 22.1 / 0.16)" shapeRendering="crispEdges" />
      </svg>
      {variant === "hero" && <canvas ref={canvasRef} className="bayer-horizon-canvas" />}
    </div>
  );
}

/**
 * Architectural 2px Bayer dither section seam with Nodus-style corner crosshair ticks.
 */
export function BayerDivider() {
  const path = useMemo(() => {
    const step = 4;
    const cols = 295;
    const rows = 4;
    const cmds: string[] = [];

    for (let r = 0; r < rows; r++) {
      const base = r === 0 ? 0.46 : r === 1 ? 0.25 : r === 2 ? 0.12 : 0.05;
      for (let c = 0; c < cols; c++) {
        const xNorm = c / (cols - 1);
        const edgeFade = Math.sin(xNorm * Math.PI);
        if (base * (0.2 + 0.8 * edgeFade) > bayerThreshold(c, r)) {
          cmds.push(`M${c * step} ${r * step}h2v2h-2z`);
        }
      }
    }
    return cmds.join("");
  }, []);

  return (
    <div className="bayer-divider" aria-hidden="true">
      <div className="bayer-divider-line" />
      <div className="container bayer-divider-inner">
        <span className="bayer-tick bayer-tick--left" />
        <svg
          viewBox="0 0 1180 16"
          preserveAspectRatio="xMidYMin slice"
          className="bayer-divider-svg"
        >
          <path d={path} fill="oklch(1 0 0 / 0.11)" shapeRendering="crispEdges" />
        </svg>
        <span className="bayer-tick bayer-tick--right" />
      </div>
    </div>
  );
}
