import { useEffect, useRef } from "react";
import type { Category, PlatformId } from "../data/content";
import { usePrefersReducedMotion } from "../utils/reducedMotion";

/**
 * Production eye mark from brand/app-mark.svg with cropped viewBox (0 6 32 20)
 * and coral pupil. Pointer tracking writes directly to the pupil ref with cached
 * coordinates and IntersectionObserver gating (zero React renders, zero layout reads per move).
 */
export function AppMark({
  width = 22,
  height = 14,
  className,
  trackPointer = false,
}: {
  width?: number;
  height?: number;
  className?: string;
  trackPointer?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pupilRef = useRef<SVGRectElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!trackPointer || reducedMotion || typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const svgEl = svgRef.current;
    const pupilEl = pupilRef.current;
    if (!svgEl || !pupilEl) return;

    let visible = true;
    let cx = 0;
    let cy = 0;
    let curX = 0;
    let curY = 0;
    let tgtX = 0;
    let tgtY = 0;
    let raf = 0;

    const refreshCenter = () => {
      const r = svgEl.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    };
    refreshCenter();

    const step = () => {
      raf = 0;
      curX += (tgtX - curX) * 0.22;
      curY += (tgtY - curY) * 0.22;
      if (Math.abs(tgtX - curX) < 0.01 && Math.abs(tgtY - curY) < 0.01) {
        curX = tgtX;
        curY = tgtY;
        pupilEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
        return;
      }
      pupilEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
      raf = requestAnimationFrame(step);
    };

    const kick = () => {
      if (!raf && visible && !document.hidden) {
        raf = requestAnimationFrame(step);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (!visible || e.pointerType !== "mouse") return;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const strength = Math.min(1, dist / 260);
      tgtX = (dx / dist) * 1.65 * strength;
      tgtY = (dy / dist) * 1.15 * strength;
      kick();
    };

    const handleLeave = () => {
      tgtX = 0;
      tgtY = 0;
      kick();
    };

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (visible) {
        refreshCenter();
      }
    });
    io.observe(svgEl);

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("resize", refreshCenter, { passive: true });
    document.addEventListener("pointerleave", handleLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("resize", refreshCenter);
      document.removeEventListener("pointerleave", handleLeave);
    };
  }, [trackPointer, reducedMotion]);

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 6 32 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g fill="#f4f4f6">
        <path d="M 1.5 15.5 L 1.5 14.55 C 5.2 10.75 9.8 7.1 16 7.1 C 22.2 7.1 26.8 10.75 30.5 14.55 L 30.5 15.5 L 28.45 15.5 C 25.0 12.1 21.1 9.15 16 9.15 C 10.9 9.15 7.0 12.1 3.55 15.5 Z" />
        <path d="M 1.5 16.5 L 3.55 16.5 C 7.0 19.9 10.9 22.85 16 22.85 C 21.1 22.85 25.0 19.9 28.45 16.5 L 30.5 16.5 L 30.5 17.45 C 26.8 21.25 22.2 24.9 16 24.9 C 9.8 24.9 5.2 21.25 1.5 17.45 Z" />
        <path d="M 10.1 15.1 L 10.1 13.35 A 2.85 2.85 0 0 1 12.95 10.5 L 15.1 10.5 L 15.1 11.95 L 12.95 11.95 A 1.4 1.4 0 0 0 11.55 13.35 L 11.55 15.1 Z M 16.9 10.5 L 19.05 10.5 A 2.85 2.85 0 0 1 21.9 13.35 L 21.9 15.1 L 20.45 15.1 L 20.45 13.35 A 1.4 1.4 0 0 0 19.05 11.95 L 16.9 11.95 Z M 21.9 16.9 L 21.9 18.65 A 2.85 2.85 0 0 1 19.05 21.5 L 16.9 21.5 L 16.9 20.05 L 19.05 20.05 A 1.4 1.4 0 0 0 20.45 18.65 L 20.45 16.9 Z M 15.1 21.5 L 12.95 21.5 A 2.85 2.85 0 0 1 10.1 18.65 L 10.1 16.9 L 11.55 16.9 L 11.55 18.65 A 1.4 1.4 0 0 0 12.95 20.05 L 15.1 20.05 Z" />
        <rect x="15.58" y="10.5" width="0.84" height="2.45" />
        <rect x="15.58" y="19.05" width="0.84" height="2.45" />
        <rect x="10.1" y="15.58" width="2.45" height="0.84" />
        <rect x="19.45" y="15.58" width="2.45" height="0.84" />
      </g>
      <rect
        ref={pupilRef}
        x="14.0"
        y="14.0"
        width="4.0"
        height="4.0"
        rx="0.82"
        fill="#f26d6b"
      />
    </svg>
  );
}

/**
 * Consistent Turing Eyes lockup across header, toolbar demo, and footer.
 * Uses the 22x14 app mark proportion and 6px starting gap with live Plus Jakarta Sans 600 text.
 */
export function BrandLockup({
  size = "header",
  trackPointer = false,
}: {
  size?: "toolbar" | "header" | "footer";
  trackPointer?: boolean;
}) {
  const specs = {
    toolbar: { w: 22, h: 14, gap: 6, fontSize: 13.5 },
    header: { w: 25, h: 16, gap: 7, fontSize: 15.5 },
    footer: { w: 22, h: 14, gap: 6, fontSize: 14 },
  }[size];

  return (
    <span
      className="brand-lockup"
      style={{ gap: `${specs.gap}px`, fontSize: `${specs.fontSize}px` }}
    >
      <AppMark
        width={specs.w}
        height={specs.h}
        className="brand-lockup-mark"
        trackPointer={trackPointer}
      />
      <span className="brand-lockup-wordmark">Turing Eyes</span>
    </span>
  );
}

/**
 * Distinct non-color glyphs for the three categories so they remain
 * distinguishable without color: 3 bars = AI, 2 asymmetric bars = Assisted, 1 bar = Human.
 */
export function BadgeGlyph({ category }: { category: Category }) {
  if (category === "ai") {
    return (
      <svg
        width="9"
        height="9"
        viewBox="0 0 9 9"
        fill="currentColor"
        aria-hidden="true"
        className="badge-glyph"
      >
        <rect x="0.5" y="1" width="8" height="1.5" rx="0.3" />
        <rect x="0.5" y="3.75" width="8" height="1.5" rx="0.3" />
        <rect x="0.5" y="6.5" width="8" height="1.5" rx="0.3" />
      </svg>
    );
  }
  if (category === "assisted") {
    return (
      <svg
        width="9"
        height="9"
        viewBox="0 0 9 9"
        fill="currentColor"
        aria-hidden="true"
        className="badge-glyph"
      >
        <rect x="2" y="2.25" width="5" height="1.5" rx="0.3" />
        <rect x="0.5" y="5.5" width="8" height="1.5" rx="0.3" />
      </svg>
    );
  }
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 9 9"
      fill="currentColor"
      aria-hidden="true"
      className="badge-glyph"
    >
      <rect x="0.5" y="3.75" width="8" height="1.5" rx="0.3" />
    </svg>
  );
}

export function PlatformIcon({
  id,
  size = 14,
  className,
}: {
  id: PlatformId;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "currentColor",
    "aria-hidden": true as const,
    className: className ? `platform-svg ${className}` : "platform-svg",
  };

  switch (id) {
    case "x":
      return (
        <svg {...common}>
          <path d="M12.35 1.8h2.15l-4.7 5.37 5.53 7.03h-4.33l-3.4-4.44-3.88 4.44H1.56l5.02-5.74L1.28 1.8h4.44l3.07 4.06L12.35 1.8zm-.76 11.14h1.19L5.08 2.99H3.8l7.79 9.95z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...common}>
          <path d="M3.15 4.95a1.28 1.28 0 1 0 0-2.56 1.28 1.28 0 0 0 0 2.56zM2.05 6.1h2.2v7.6h-2.2V6.1zm3.75 0h2.1v1.04h.03c.3-.56 1.02-1.15 2.1-1.15 2.25 0 2.67 1.48 2.67 3.4v4.31h-2.2V9.9c0-.91-.02-2.08-1.27-2.08-1.27 0-1.46.99-1.46 2.01v3.87H5.8V6.1z" />
        </svg>
      );
    case "reddit":
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12.2 1.9a1.2 1.2 0 1 1-1.14 1.59l-1.95-.44-.62 2.75c1.73.1 3.28.66 4.4 1.5a1.55 1.55 0 1 1 1.02 2.72c.04.22.06.45.06.68 0 2.48-2.66 4.5-5.97 4.5s-5.97-2.02-5.97-4.5c0-.23.02-.46.06-.68a1.55 1.55 0 1 1 1.02-2.72c1.12-.84 2.67-1.4 4.4-1.5l.74-3.3a.5.5 0 0 1 .6-.38l2.22.5a1.2 1.2 0 0 1 1.13-.72zm-6.25 7.65a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1zm4.1 0a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1zm-4.12 3.16c.56.56 1.38.84 2.07.84.69 0 1.51-.28 2.07-.84a.42.42 0 1 0-.6-.6c-.38.38-.98.6-1.47.6-.49 0-1.09-.22-1.47-.6a.42.42 0 1 0-.6.6z"
          />
        </svg>
      );
    case "bluesky":
      return (
        <svg {...common}>
          <path d="M3.9 2.65C5.64 3.96 7.5 6.62 8 7.66c.5-1.04 2.36-3.7 4.1-5.01 1.24-.93 3.24-1.65 3.24.64 0 .46-.26 3.83-.42 4.38-.54 1.9-2.5 2.39-4.25 2.09 3.05.52 3.83 2.24 2.15 3.96-3.18 3.26-4.57-.82-4.82-1.88-.08-.34-.1-.5-.1-.36 0-.14-.02.02-.1.36-.25 1.06-1.64 5.14-4.82 1.88-1.68-1.72-.9-3.44 2.15-3.96-1.75.3-3.71-.19-4.25-2.09-.16-.55-.42-3.92-.42-4.38 0-2.29 2-1.57 3.24-.64z" />
        </svg>
      );
    case "threads":
      return (
        <svg {...common}>
          <path d="M8.13 1.4C4.27 1.4 1.75 4.08 1.75 8s2.52 6.6 6.38 6.6c2.65 0 4.62-1.15 5.66-3.05l-1.15-.68c-.83 1.47-2.42 2.4-4.51 2.4-3.05 0-5.02-2.08-5.02-5.27s1.97-5.27 5.02-5.27c2.88 0 4.78 1.8 4.78 4.65 0 1.44-.62 2.42-1.56 2.42-.68 0-1.08-.46-1.08-1.26V6.05H8.98v.78c-.44-.56-1.12-.93-1.94-.93-1.54 0-2.67 1.18-2.67 2.86 0 1.66 1.13 2.82 2.67 2.82.9 0 1.66-.42 2.1-1.12.26.74.93 1.14 1.87 1.14 1.76 0 3.04-1.5 3.04-3.8 0-3.68-2.48-6.4-5.92-6.4zm-.77 8.9c-.9 0-1.56-.68-1.56-1.58 0-.92.66-1.6 1.56-1.6.91 0 1.57.68 1.57 1.6 0 .9-.66 1.58-1.57 1.58z" />
        </svg>
      );
    case "hn":
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2.6 1.8h10.8a.8.8 0 0 1 .8.8v10.8a.8.8 0 0 1-.8.8H2.6a.8.8 0 0 1-.8-.8V2.6a.8.8 0 0 1 .8-.8zm1.9 2.35L7.32 9.1v3.05h1.36V9.1l2.82-4.95h-1.5L8.02 7.82 6.02 4.15H4.5z"
          />
        </svg>
      );
    case "substack":
      return (
        <svg {...common}>
          <path d="M2.4 2h11.2v1.65H2.4V2zm0 2.95h11.2V6.6H2.4V4.95zm0 2.95h11.2V14l-5.6-3.15L2.4 14V7.9z" />
        </svg>
      );
    case "github":
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M8 1.4a6.6 6.6 0 0 0-2.09 12.86c.33.06.45-.14.45-.32v-1.24c-1.84.4-2.22-.78-2.22-.78-.3-.76-.73-.97-.73-.97-.6-.41.05-.4.05-.4.66.05 1.01.68 1.01.68.59 1 1.54.71 1.92.54.06-.42.23-.71.42-.87-1.47-.17-3.01-.73-3.01-3.27 0-.72.26-1.31.68-1.77-.07-.17-.3-.84.06-1.75 0 0 .56-.18 1.82.68a6.35 6.35 0 0 1 3.3 0c1.26-.86 1.82-.68 1.82-.68.36.91.13 1.58.06 1.75.42.46.68 1.05.68 1.77 0 2.55-1.55 3.1-3.02 3.26.24.2.45.6.45 1.22v1.8c0 .18.12.39.46.32A6.6 6.6 0 0 0 8 1.4z"
          />
        </svg>
      );
    case "medium":
      return (
        <svg {...common}>
          <ellipse cx="4.5" cy="8" rx="3.3" ry="3.3" />
          <ellipse cx="10.25" cy="8" rx="1.75" ry="3.1" />
          <ellipse cx="13.6" cy="8" rx="0.85" ry="2.7" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M14.3 4.82a1.78 1.78 0 0 0-1.25-1.26C11.95 3.25 8 3.25 8 3.25s-3.95 0-5.05.31A1.78 1.78 0 0 0 1.7 4.82C1.4 5.93 1.4 8.2 1.4 8.2s0 2.27.3 3.38a1.78 1.78 0 0 0 1.25 1.26c1.1.31 5.05.31 5.05.31s3.95 0 5.05-.31a1.78 1.78 0 0 0 1.25-1.26c.3-1.11.3-3.38.3-3.38s0-2.27-.3-3.38zM6.7 10.35V6.05l3.65 2.15-3.65 2.15z"
          />
        </svg>
      );
    case "quora":
      return (
        <svg {...common}>
          <path d="M11.6 12.1c.6.82 1.15 1.32 1.73 1.32.35 0 .64-.16.82-.48l.68.42c-.43.88-1.12 1.44-2.06 1.44-1.15 0-2.02-.68-2.76-1.88a6.26 6.26 0 0 1-2.16.38C4.42 13.3 2 10.95 2 7.55S4.42 1.8 7.85 1.8c3.42 0 5.85 2.35 5.85 5.75 0 1.9-.76 3.55-2.1 4.55zm-1.16-1.37c.64-.76.96-1.87.96-3.18 0-2.37-1.4-4.08-3.55-4.08S4.3 5.18 4.3 7.55c0 2.38 1.4 4.08 3.55 4.08.43 0 .84-.07 1.21-.2-.52-.62-1.1-1-1.8-1-.3 0-.55.07-.77.18l-.38-.82c.4-.28.94-.46 1.56-.46 1.07 0 1.96.48 2.77 1.4z" />
        </svg>
      );
  }
}

/**
 * Official Google Chrome logo cached from public/brand/chrome.svg.
 */
export function ChromeIcon({ size = 16 }: { size?: number }) {
  return (
    <img
      src="/brand/chrome.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="browser-logo"
      decoding="async"
    />
  );
}

/**
 * Official Mozilla Firefox logo cached from public/brand/firefox.svg.
 */
export function FirefoxIcon({ size = 16 }: { size?: number }) {
  return (
    <img
      src="/brand/firefox.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="browser-logo"
      decoding="async"
    />
  );
}

export function ExternalArrowIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ext-arrow-svg"
    >
      <path d="M4.25 9.75L9.75 4.25M5.25 4.25h4.5v4.5" />
    </svg>
  );
}

export function SlidersIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
      <circle cx="5.5" cy="4.5" r="1.4" fill="var(--d-control)" />
      <circle cx="10.5" cy="8" r="1.4" fill="var(--d-control)" />
      <circle cx="6.5" cy="11.5" r="1.4" fill="var(--d-control)" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.75 3.75L5.5 8l4.25 4.25" />
    </svg>
  );
}

export function MoreDotsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3.2" cy="8" r="1.25" />
      <circle cx="8" cy="8" r="1.25" />
      <circle cx="12.8" cy="8" r="1.25" />
    </svg>
  );
}

export function XVerifiedIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816z"
        fill="#1D9BF0"
      />
      <path
        d="M9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
        fill="#ffffff"
      />
    </svg>
  );
}
