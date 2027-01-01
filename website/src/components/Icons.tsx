import type { PlatformId } from "../data/content";

export function AppMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="currentColor"
      aria-hidden="true"
      className="brand-lockup-mark"
    >
      <path d="M4 4H60V16H4ZM4 48H60V60H4Z" />
      <path d="M4 28H16.508A16 16 0 0 0 16.508 36H4ZM60 28H47.492A16 16 0 0 1 47.492 36H60Z" />
      <path d="M16.508 28A16 16 0 0 1 47.492 28ZM47.492 36A16 16 0 0 1 16.508 36Z" />
    </svg>
  );
}

export function BrandLockup({ size = "header" }: { size?: "header" | "footer" }) {
  const header = size === "header";
  return (
    <span className="brand-lockup" style={{ gap: header ? 9 : 10, fontSize: header ? 15.5 : 22 }}>
      <AppMark size={header ? 20 : 28} />
      <span>Turing Eyes</span>
    </span>
  );
}

export type ComparedBrand = "turing" | "pangram" | "gptzero";

/** Bare, mathematically centered vector product marks with no background tiles. */
export function DetectorLogo({ id, size = 20 }: { id: ComparedBrand; size?: number }) {
  if (id === "turing") {
    return <AppMark size={size} />;
  }
  if (id === "pangram") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="138 138 444 444"
        fill="none"
        aria-hidden="true"
        className="detector-logo"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M359.983 575.114V575.131L165.343 385.77V144.852L359.983 575.114Z"
          fill="#FECAB9"
        />
        <path
          d="M554.623 144.852V385.77L360.034 575.098L360 575.114L359.983 575.131V575.114L360 575.081L554.623 144.852Z"
          fill="#FECAB9"
        />
        <path
          d="M554.657 144.852L360 575.081L359.983 575.114L165.343 144.852L360 256.258L554.657 144.852Z"
          fill="#FF6106"
        />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="-0.5 -0.5 15 15"
      fill="#5B9BFF"
      aria-hidden="true"
      className="detector-logo"
    >
      <g stroke="#5B9BFF" strokeWidth="0.34" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6.99413 2.96056C4.77163 2.96056 2.96056 4.77163 2.96056 6.99413C2.96056 9.21662 4.77163 11.0277 6.99413 11.0277C9.21662 11.0277 11.0277 9.21662 11.0277 6.99413C11.0277 4.77163 9.21662 2.96056 6.99413 2.96056ZM6.99413 10.221C5.21532 10.221 3.76727 8.77293 3.76727 6.99413C3.76727 5.21532 5.21532 3.76727 6.99413 3.76727C8.77293 3.76727 10.221 5.21532 10.221 6.99413C10.221 8.77293 8.77293 10.221 6.99413 10.221ZM8.2042 6.99413C8.2042 7.6637 7.6637 8.2042 6.99413 8.2042C6.32455 8.2042 5.78406 7.6637 5.78406 6.99413C5.78406 6.32456 6.32455 5.78406 6.99413 5.78406C7.6637 5.78406 8.2042 6.32456 8.2042 6.99413Z" />
        <path d="M12.7892 9.04615C11.9465 11.4303 9.67272 13.1385 7 13.1385C5.51846 13.1385 4.1595 12.6136 3.09893 11.7397C2.91783 11.5904 2.74544 11.431 2.58262 11.2623C1.78341 10.4342 1.21491 9.38203 0.980607 8.2092C0.978971 8.20101 0.97735 8.19282 0.975747 8.18462C0.900807 7.80131 0.861539 7.40524 0.861539 7C0.861539 3.60982 3.60982 0.861539 7 0.861539C8.34604 0.861539 9.5909 1.29479 10.6027 2.02944C10.7772 2.15613 11.0208 2.14831 11.1789 2.00172C11.3681 1.82637 11.3653 1.52147 11.1579 1.36809C9.99526 0.508335 8.55699 0 7 0C3.13401 0 0 3.13401 0 7C0 7.40377 0.034186 7.79955 0.0998207 8.18462C0.345504 9.62598 1.03183 10.9171 2.01529 11.9145C2.17986 12.0814 2.35276 12.2401 2.5333 12.3899C3.74535 13.3955 5.30208 14 7 14C9.92241 14 12.4266 12.2091 13.4748 9.665C13.6685 9.19506 13.8124 8.69942 13.9002 8.18462H10.1231V9.04615H12.7892Z" />
      </g>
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

const actionPaths = {
  like: "M7 10v11H3V10z M7 11l5-8q3 0 2 4l-1 3h6q3 0 2 3l-2 7q-.5 1-2 1H7",
  comment: "M21 11a9 8 0 0 1-9 8H9l-6 3 2-6a9 8 0 1 1 16-5Z",
  repost: "M2 9l4-4 4 4M6 5v11q0 2 2 2h5m9-3-4 4-4-4m4 4V8q0-2-2-2h-5",
  send: "M2 10 22 2l-8 20-3-9-9-3Zm9 3L22 2",
  share: "M13 4v5Q3 9 2 21q4-6 11-6v5l9-8Z",
  heart: "M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z",
  up: "M12 3 2 14h6v7h8v-7h6Z",
  down: "M12 21 2 10h6V3h8v7h6Z",
};

export function FeedAction({ icon }: { icon: keyof typeof actionPaths }) {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={actionPaths[icon]} />
    </svg>
  );
}

export function LinkedInActions() {
  return (
    <>
      <span><FeedAction icon="like" />Like</span>
      <span><FeedAction icon="comment" />Comment</span>
      <span><FeedAction icon="repost" />Repost</span>
      <span><FeedAction icon="send" />Send</span>
    </>
  );
}

export function FlowArrow() {
  return (
    <svg className="flow" viewBox="0 0 28 12" aria-hidden="true">
      <path d="M0 6H26M20 1L26 6L20 11" />
    </svg>
  );
}

/** Squares `from` to `to` of a grid that counts along its rows, as one path. Squares start every 12 units. */
export const gridPath = (from: number, to: number, columns: number, size: number) =>
  Array.from({ length: to - from }, (_, i) => {
    const cell = from + i;
    return `M${(cell % columns) * 12} ${Math.floor(cell / columns) * 12}h${size}v${size}h-${size}z`;
  }).join("");
