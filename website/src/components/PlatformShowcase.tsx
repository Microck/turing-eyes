import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  EXTRA_PLATFORM_EXAMPLES,
  HERO_EXAMPLES,
  SUPPORTED_PLATFORMS,
  classifyScores,
  getPlatformScores,
  type BadgePreferences,
  type PlatformId,
  type ScoringMode,
} from "../data/content";
import { BreakdownPopover, TuringBadge } from "./BadgeAndBreakdown";
import { PlatformIcon } from "./Icons";

const TAB_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0.1 };
const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export function PlatformShowcase({
  prefs,
  mode,
  cutoff,
}: {
  prefs: BadgePreferences;
  mode: ScoringMode;
  cutoff: number;
}) {
  const reducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<PlatformId>("github");
  const [xTarget, setXTarget] = useState<"main" | "quote">("main");
  const [popoverOpen, setPopoverOpen] = useState(true);
  const breakdownId = useId();

  const activeScores =
    activeId === "x" && xTarget === "quote"
      ? HERO_EXAMPLES.xQuote.scores
      : getPlatformScores(activeId);

  const toggleBadge = (target?: "main" | "quote") => {
    if (activeId === "x" && target) {
      if (popoverOpen && xTarget === target) {
        setPopoverOpen(false);
      } else {
        setXTarget(target);
        setPopoverOpen(true);
      }
      return;
    }
    setPopoverOpen((prev) => !prev);
  };

  const renderBadge = (
    scores: typeof activeScores,
    surface: "dark" | "light",
    target?: "main" | "quote"
  ) => {
    const info = classifyScores(scores, mode, cutoff);
    const expanded =
      popoverOpen && (activeId !== "x" || !target || xTarget === target);
    return (
      <TuringBadge
        category={info.category}
        score={info.displayValue}
        prefs={prefs}
        surface={surface}
        expanded={expanded}
        controlsId={breakdownId}
        onClick={() => toggleBadge(target)}
      />
    );
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = SUPPORTED_PLATFORMS.findIndex((p) => p.id === activeId);
    if (idx < 0) return;
    let nextIdx = -1;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % SUPPORTED_PLATFORMS.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + SUPPORTED_PLATFORMS.length) % SUPPORTED_PLATFORMS.length;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = SUPPORTED_PLATFORMS[nextIdx];
      setActiveId(target.id);
      setXTarget("main");
      setPopoverOpen(true);
      const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      btns[nextIdx]?.focus();
    }
  };

  return (
    <div className="platform-explorer">
      <div className="platform-picker-bar">
        <div
          className="platform-picker"
          role="tablist"
          aria-label="Supported platform examples"
          onKeyDown={handleTabKeyDown}
        >
          {SUPPORTED_PLATFORMS.map((p) => {
            const active = activeId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`platform-tab${active ? " is-active" : ""}`}
                onClick={() => {
                  setActiveId(p.id);
                  setXTarget("main");
                  setPopoverOpen(true);
                }}
              >
              {active && (
                <motion.span
                  layoutId="platform-explorer-pill"
                  className="seg-indicator"
                  transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                />
              )}
                <span className="seg-content platform-tab-inner">
                  <PlatformIcon id={p.id} size={14} />
                  <span>{p.name}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="platform-kbd-hint" aria-hidden="true">
          <kbd className="te-kbd">←</kbd>
          <kbd className="te-kbd">→</kbd>
          <span>switch site</span>
        </div>
      </div>

      <div className="platform-stage">
        <div className="platform-card-slot">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeId}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(4px)" }
              }
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(-3px)" }
              }
              transition={{ duration: 0.17, ease: EASE_OUT_STRONG }}
            >
              {activeId === "x" && (
                <article className="native-card native-x">
                  <div className="x-post-row">
                    <img
                      src={HERO_EXAMPLES.xMain.avatar}
                      alt={`${HERO_EXAMPLES.xMain.author} portrait`}
                      width={40}
                      height={40}
                      className="x-avatar" loading="lazy" decoding="async"
                    />
                    <div className="x-main">
                      <div className="x-header">
                        <div className="x-author-line">
                          <span className="x-name">{HERO_EXAMPLES.xMain.author}</span>
                          <svg viewBox="0 0 22 22" width={16} height={16} className="x-verified" aria-hidden="true">
                            <path
                              fill="#1d9bf0"
                              d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
                            />
                          </svg>
                          <span className="x-meta">{HERO_EXAMPLES.xMain.handle}</span>
                          <span className="x-meta">·</span>
                          <span className="x-meta">{HERO_EXAMPLES.xMain.time}</span>
                        </div>
                        <div className="x-badge-slot">
                          {renderBadge(HERO_EXAMPLES.xMain.scores, "dark", "main")}
                        </div>
                      </div>
                      <p className="x-body">{HERO_EXAMPLES.xMain.text}</p>
                      <div className="x-quote-card">
                        <div className="x-header">
                          <div className="x-author-line">
                            <img
                              src={HERO_EXAMPLES.xQuote.avatar}
                              alt={`${HERO_EXAMPLES.xQuote.author} portrait`}
                              width={20}
                              height={20}
                              className="x-quote-avatar" loading="lazy" decoding="async"
                            />
                            <span className="x-name">{HERO_EXAMPLES.xQuote.author}</span>
                            <span className="x-meta">{HERO_EXAMPLES.xQuote.handle}</span>
                            <span className="x-meta">·</span>
                            <span className="x-meta">{HERO_EXAMPLES.xQuote.time}</span>
                          </div>
                          <div className="x-badge-slot">
                            {renderBadge(HERO_EXAMPLES.xQuote.scores, "dark", "quote")}
                          </div>
                        </div>
                        <p className="x-quote-body">{HERO_EXAMPLES.xQuote.text}</p>
                      </div>
                      <div className="x-actions" aria-hidden="true">
                        <span>{HERO_EXAMPLES.xMain.stats.replies} replies</span>
                        <span>{HERO_EXAMPLES.xMain.stats.reposts} reposts</span>
                        <span>{HERO_EXAMPLES.xMain.stats.likes} likes</span>
                        <span>{HERO_EXAMPLES.xMain.stats.views} views</span>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "linkedin" && (
                <article className="native-card native-linkedin">
                  <div className="li-header">
                    <div className="li-author-wrap">
                      <img
                        src={HERO_EXAMPLES.linkedin.avatar}
                        alt={`${HERO_EXAMPLES.linkedin.author} portrait`}
                        width={48}
                        height={48}
                        className="li-avatar" loading="lazy" decoding="async"
                      />
                      <div className="li-author-meta">
                        <div className="li-name-row">
                          <span className="li-name">{HERO_EXAMPLES.linkedin.author}</span>
                          <span className="li-degree">· 2nd</span>
                        </div>
                        <div className="li-role">{HERO_EXAMPLES.linkedin.role}</div>
                        <div className="li-time">
                          <span>{HERO_EXAMPLES.linkedin.time} · Edited ·</span>
                          <svg viewBox="0 0 16 16" width={12} height={12} fill="currentColor" aria-hidden="true">
                            <path d="M8 1a7 7 0 1 0 7 7 7 7 0 0 0-7-7zm5.16 6H11a12.3 12.3 0 0 0-.86-3.7A5.53 5.53 0 0 1 13.16 7zM8 13.4c-.69-.82-1.26-2.46-1.45-4.4h2.9c-.19 1.94-.76 3.58-1.45 4.4zM6.55 7c.19-1.94.76-3.58 1.45-4.4.69.82 1.26 2.46 1.45 4.4zm-.69-3.7A12.3 12.3 0 0 0 5 7H2.84A5.53 5.53 0 0 1 5.86 3.3zM2.84 9H5a12.3 12.3 0 0 0 .86 3.7A5.53 5.53 0 0 1 2.84 9zm7.3 3.7A12.3 12.3 0 0 0 11 9h2.16a5.53 5.53 0 0 1-3.02 3.7z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <div className="li-badge-slot">
                      {renderBadge(HERO_EXAMPLES.linkedin.scores, "light")}
                    </div>
                  </div>
                  <div className="li-body">
                    {HERO_EXAMPLES.linkedin.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="li-counts" aria-hidden="true">
                    <span className="li-reacts">
                      <span className="li-react-dot li-react-dot--like" />
                      <span className="li-react-dot li-react-dot--insight" />
                      {HERO_EXAMPLES.linkedin.reactions}
                    </span>
                    <span>
                      {HERO_EXAMPLES.linkedin.comments} · {HERO_EXAMPLES.linkedin.reposts}
                    </span>
                  </div>
                  <div className="li-action-bar" aria-hidden="true">
                    <span>Like</span>
                    <span>Comment</span>
                    <span>Repost</span>
                    <span>Send</span>
                  </div>
                </article>
              )}

              {activeId === "reddit" && (
                <article className="native-card native-reddit">
                  <div className="rd-header">
                    <div className="rd-sub-wrap">
                      <span className="rd-sub-badge" aria-hidden="true">
                        <PlatformIcon id="reddit" size={14} />
                      </span>
                      <span className="rd-sub">{HERO_EXAMPLES.reddit.subreddit}</span>
                      <span className="rd-dot">•</span>
                      <span className="rd-meta">{HERO_EXAMPLES.reddit.author}</span>
                      <span className="rd-dot">•</span>
                      <span className="rd-meta">{HERO_EXAMPLES.reddit.time}</span>
                    </div>
                    {renderBadge(HERO_EXAMPLES.reddit.scores, "dark")}
                  </div>
                  <h3 className="rd-title">{HERO_EXAMPLES.reddit.title}</h3>
                  <p className="rd-body">{HERO_EXAMPLES.reddit.body}</p>
                  <div className="rd-actions" aria-hidden="true">
                    <span className="rd-pill">
                      <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M8 2.5 13 8h-3v5.5H6V8H3l5-5.5Z" />
                      </svg>
                      {HERO_EXAMPLES.reddit.upvotes}
                      <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M8 13.5 3 8h3V2.5h4V8h3l-5 5.5Z" />
                      </svg>
                    </span>
                    <span className="rd-pill">{HERO_EXAMPLES.reddit.comments} comments</span>
                    <span className="rd-pill">Share</span>
                  </div>
                </article>
              )}

              {activeId === "bluesky" && (
                <article className="native-card native-bluesky">
                  <div className="bsky-row">
                    <img
                      src={EXTRA_PLATFORM_EXAMPLES.bluesky.avatar}
                      alt={`${EXTRA_PLATFORM_EXAMPLES.bluesky.author} portrait`}
                      width={42}
                      height={42}
                      className="bsky-avatar" loading="lazy" decoding="async"
                    />
                    <div className="bsky-main">
                      <div className="bsky-head">
                        <div className="bsky-author-line">
                          <span className="bsky-name">{EXTRA_PLATFORM_EXAMPLES.bluesky.author}</span>
                          <span className="bsky-handle">{EXTRA_PLATFORM_EXAMPLES.bluesky.handle}</span>
                          <span className="bsky-dot">·</span>
                          <span className="bsky-time">{EXTRA_PLATFORM_EXAMPLES.bluesky.time}</span>
                        </div>
                        {renderBadge(EXTRA_PLATFORM_EXAMPLES.bluesky.scores, "dark")}
                      </div>
                      <p className="bsky-body">{EXTRA_PLATFORM_EXAMPLES.bluesky.text}</p>
                      <div className="bsky-actions" aria-hidden="true">
                        <span className="bsky-act">
                          <svg viewBox="0 0 20 20" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M10 3.5c-4 0-7 2.5-7 5.8 0 1.8.9 3.4 2.3 4.4L4.2 17l3.7-1.4c.7.2 1.4.3 2.1.3 4 0 7-2.5 7-5.8s-3-6.6-7-6.6Z" />
                          </svg>
                          {EXTRA_PLATFORM_EXAMPLES.bluesky.replies}
                        </span>
                        <span className="bsky-act">
                          <svg viewBox="0 0 20 20" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M4 7.5h11l-2.5-2.5M16 12.5H5l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          {EXTRA_PLATFORM_EXAMPLES.bluesky.reposts}
                        </span>
                        <span className="bsky-act">
                          <svg viewBox="0 0 20 20" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M10 16.2s-5.8-3.6-5.8-7.7a3.4 3.4 0 0 1 5.8-2.3 3.4 3.4 0 0 1 5.8 2.3c0 4.1-5.8 7.7-5.8 7.7Z" />
                          </svg>
                          {EXTRA_PLATFORM_EXAMPLES.bluesky.likes}
                        </span>
                        <span className="bsky-act">
                          <svg viewBox="0 0 20 20" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M5.5 3.8h9v12.8L10 13.5l-4.5 3.1V3.8Z" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "threads" && (
                <article className="native-card native-threads">
                  <div className="th-row">
                    <div className="th-rail">
                      <img
                        src={EXTRA_PLATFORM_EXAMPLES.threads.avatar}
                        alt={`${EXTRA_PLATFORM_EXAMPLES.threads.author} portrait`}
                        width={36}
                        height={36}
                        className="th-avatar" loading="lazy" decoding="async"
                      />
                      <span className="th-line" aria-hidden="true" />
                    </div>
                    <div className="th-main">
                      <div className="th-head">
                        <div className="th-author-line">
                          <span className="th-name">{EXTRA_PLATFORM_EXAMPLES.threads.author}</span>
                          <span className="th-time">{EXTRA_PLATFORM_EXAMPLES.threads.time}</span>
                        </div>
                        {renderBadge(EXTRA_PLATFORM_EXAMPLES.threads.scores, "dark")}
                      </div>
                      <p className="th-body">{EXTRA_PLATFORM_EXAMPLES.threads.text}</p>
                      <div className="th-actions" aria-hidden="true">
                        <svg viewBox="0 0 20 20" width={17} height={17} fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M10 16.5s-6-3.7-6-8a3.5 3.5 0 0 1 6-2.4 3.5 3.5 0 0 1 6 2.4c0 4.3-6 8-6 8Z" />
                        </svg>
                        <svg viewBox="0 0 20 20" width={17} height={17} fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M10 3.2c-3.9 0-6.8 2.6-6.8 6 0 1.4.5 2.7 1.4 3.7L3.8 16.5l3.5-1c.8.3 1.7.5 2.7.5 3.9 0 6.8-2.6 6.8-6s-2.9-6.8-6.8-6.8Z" />
                        </svg>
                        <svg viewBox="0 0 20 20" width={17} height={17} fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M4.5 8.5V6a2 2 0 0 1 2-2h7m0 0-2-2m2 2-2 2M15.5 11.5V14a2 2 0 0 1-2 2h-7m0 0 2 2m-2-2 2-2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <svg viewBox="0 0 20 20" width={17} height={17} fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="m17 3.5-7.4 7.4M17 3.5l-4.5 13-2.9-5.6L4 8l13-4.5Z" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="th-stats" aria-hidden="true">
                        <span>{EXTRA_PLATFORM_EXAMPLES.threads.replies} replies</span>
                        <span>·</span>
                        <span>{EXTRA_PLATFORM_EXAMPLES.threads.likes} likes</span>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "hn" && (
                <article className="native-card native-hn">
                  <div className="hn-topbar" aria-hidden="true">
                    <span className="hn-y-box">Y</span>
                    <strong className="hn-brand">Hacker News</strong>
                    <span className="hn-nav">new | past | comments | ask | show</span>
                  </div>
                  <div className="hn-comment">
                    <span className="hn-vote" aria-hidden="true">▲</span>
                    <div className="hn-content">
                      <div className="hn-meta-row">
                        <span className="hn-user">{EXTRA_PLATFORM_EXAMPLES.hn.author}</span>
                        <span className="hn-meta">{EXTRA_PLATFORM_EXAMPLES.hn.time}</span>
                        <span className="hn-meta">| parent | next [-]</span>
                        <span className="hn-badge-wrap">
                          {renderBadge(EXTRA_PLATFORM_EXAMPLES.hn.scores, "light")}
                        </span>
                      </div>
                      <p className="hn-body">{EXTRA_PLATFORM_EXAMPLES.hn.text}</p>
                      <span className="hn-reply" aria-hidden="true">reply</span>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "substack" && (
                <article className="native-card native-substack">
                  <div className="sub-head">
                    <div className="sub-author-wrap">
                      <img
                        src={EXTRA_PLATFORM_EXAMPLES.substack.avatar}
                        alt={`${EXTRA_PLATFORM_EXAMPLES.substack.author} portrait`}
                        width={40}
                        height={40}
                        className="sub-avatar" loading="lazy" decoding="async"
                      />
                      <div>
                        <div className="sub-name-row">
                          <span className="sub-name">{EXTRA_PLATFORM_EXAMPLES.substack.author}</span>
                          <span className="sub-dot">·</span>
                          <span className="sub-subscribe">Subscribe</span>
                        </div>
                        <div className="sub-pub">
                          {EXTRA_PLATFORM_EXAMPLES.substack.publication} · {EXTRA_PLATFORM_EXAMPLES.substack.time}
                        </div>
                      </div>
                    </div>
                    {renderBadge(EXTRA_PLATFORM_EXAMPLES.substack.scores, "light")}
                  </div>
                  <h3 className="sub-title">{EXTRA_PLATFORM_EXAMPLES.substack.title}</h3>
                  <p className="sub-body">{EXTRA_PLATFORM_EXAMPLES.substack.body}</p>
                  <div className="sub-actions" aria-hidden="true">
                    <span>♡ {EXTRA_PLATFORM_EXAMPLES.substack.likes}</span>
                    <span>{EXTRA_PLATFORM_EXAMPLES.substack.comments} comments</span>
                    <span>↻ {EXTRA_PLATFORM_EXAMPLES.substack.restacks}</span>
                    <span>Share</span>
                  </div>
                </article>
              )}

              {activeId === "github" && (
                <article className="native-card native-github">
                  <div className="gh-context-bar" aria-hidden="true">
                    <PlatformIcon id="github" size={14} />
                    <span>{EXTRA_PLATFORM_EXAMPLES.github.repoOwner}</span>
                    <span className="gh-slash">/</span>
                    <strong>{EXTRA_PLATFORM_EXAMPLES.github.repoName}</strong>
                    <span className="gh-pr-num">
                      Pull request {EXTRA_PLATFORM_EXAMPLES.github.prNumber}
                    </span>
                  </div>
                  <div className="gh-thread-row">
                    <img
                      src={EXTRA_PLATFORM_EXAMPLES.github.avatar}
                      alt={`${EXTRA_PLATFORM_EXAMPLES.github.author} portrait`}
                      width={40}
                      height={40}
                      className="gh-avatar" loading="lazy" decoding="async"
                    />
                    <div className="gh-comment-box">
                      <div className="gh-comment-head">
                        <div className="gh-comment-meta">
                          <strong className="gh-user">{EXTRA_PLATFORM_EXAMPLES.github.author}</strong>
                          <span>commented {EXTRA_PLATFORM_EXAMPLES.github.time}</span>
                        </div>
                        <div className="gh-comment-right">
                          {renderBadge(EXTRA_PLATFORM_EXAMPLES.github.scores, "dark")}
                          <span className="gh-role-pill">{EXTRA_PLATFORM_EXAMPLES.github.role}</span>
                        </div>
                      </div>
                      <div className="gh-comment-body">
                        <p>
                          {EXTRA_PLATFORM_EXAMPLES.github.beforeCode}
                          <code>{EXTRA_PLATFORM_EXAMPLES.github.code1}</code>
                          {EXTRA_PLATFORM_EXAMPLES.github.midCode}
                          <code>{EXTRA_PLATFORM_EXAMPLES.github.code2}</code>
                          {EXTRA_PLATFORM_EXAMPLES.github.afterCode}
                        </p>
                        <div className="gh-reactions" aria-hidden="true">
                          <span className="gh-react-chip">👍 {EXTRA_PLATFORM_EXAMPLES.github.thumbsUp}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "medium" && (
                <article className="native-card native-medium">
                  <div className="med-head">
                    <div className="med-author-wrap">
                      <img
                        src={EXTRA_PLATFORM_EXAMPLES.medium.avatar}
                        alt={`${EXTRA_PLATFORM_EXAMPLES.medium.author} portrait`}
                        width={28}
                        height={28}
                        className="med-avatar" loading="lazy" decoding="async"
                      />
                      <div className="med-byline">
                        <span>In <strong>{EXTRA_PLATFORM_EXAMPLES.medium.publication}</strong> by {EXTRA_PLATFORM_EXAMPLES.medium.author}</span>
                        <span className="med-dot">·</span>
                        <span>{EXTRA_PLATFORM_EXAMPLES.medium.date}</span>
                      </div>
                    </div>
                    {renderBadge(EXTRA_PLATFORM_EXAMPLES.medium.scores, "light")}
                  </div>
                  <h3 className="med-title">{EXTRA_PLATFORM_EXAMPLES.medium.title}</h3>
                  <p className="med-body">{EXTRA_PLATFORM_EXAMPLES.medium.body}</p>
                  <div className="med-foot" aria-hidden="true">
                    <div className="med-foot-left">
                      <span>{EXTRA_PLATFORM_EXAMPLES.medium.readTime}</span>
                      <span>·</span>
                      <span>👏 {EXTRA_PLATFORM_EXAMPLES.medium.claps}</span>
                      <span>💬 {EXTRA_PLATFORM_EXAMPLES.medium.responses}</span>
                    </div>
                    <svg viewBox="0 0 20 20" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.4">
                      <path d="M5.5 3.5h9v13L10 13.4 5.5 16.5v-13Z" strokeLinejoin="round" />
                    </svg>
                  </div>
                </article>
              )}

              {activeId === "youtube" && (
                <article className="native-card native-youtube">
                  <div className="yt-video-context" aria-hidden="true">
                    <PlatformIcon id="youtube" size={14} />
                    <span>{EXTRA_PLATFORM_EXAMPLES.youtube.videoTitle}</span>
                  </div>
                  <div className="yt-row">
                    <img
                      src={EXTRA_PLATFORM_EXAMPLES.youtube.avatar}
                      alt={`${EXTRA_PLATFORM_EXAMPLES.youtube.handle} portrait`}
                      width={40}
                      height={40}
                      className="yt-avatar" loading="lazy" decoding="async"
                    />
                    <div className="yt-main">
                      <div className="yt-head">
                        <div className="yt-meta-line">
                          <span className="yt-handle">{EXTRA_PLATFORM_EXAMPLES.youtube.handle}</span>
                          <span className="yt-time">{EXTRA_PLATFORM_EXAMPLES.youtube.time}</span>
                        </div>
                        {renderBadge(EXTRA_PLATFORM_EXAMPLES.youtube.scores, "dark")}
                      </div>
                      <p className="yt-body">{EXTRA_PLATFORM_EXAMPLES.youtube.text}</p>
                      <div className="yt-actions" aria-hidden="true">
                        <span className="yt-act">
                          <svg viewBox="0 0 20 20" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.4">
                            <path d="M6.5 9.2V16h7.4c.8 0 1.4-.5 1.6-1.3l1-4.2c.2-.9-.5-1.8-1.5-1.8h-3.8l.6-3.1c.1-.7-.4-1.4-1.1-1.6l-.6-.1-3.6 5.3ZM3.5 9.2h3V16h-3V9.2Z" strokeLinejoin="round" />
                          </svg>
                          {EXTRA_PLATFORM_EXAMPLES.youtube.likes}
                        </span>
                        <span className="yt-act">
                          <svg viewBox="0 0 20 20" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.4">
                            <path d="M13.5 10.8V4H6.1c-.8 0-1.4.5-1.6 1.3l-1 4.2c-.2.9.5 1.8 1.5 1.8h3.8l-.6 3.1c-.1.7.4 1.4 1.1 1.6l.6.1 3.6-5.3ZM16.5 10.8h-3V4h3v6.8Z" strokeLinejoin="round" />
                          </svg>
                        </span>
                        <span className="yt-reply-btn">Reply</span>
                      </div>
                      <div className="yt-replies-link" aria-hidden="true">
                        ▾ {EXTRA_PLATFORM_EXAMPLES.youtube.repliesCount}
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeId === "quora" && (
                <article className="native-card native-quora">
                  <div className="qr-head">
                    <div className="qr-author-wrap">
                      <img
                        src={EXTRA_PLATFORM_EXAMPLES.quora.avatar}
                        alt={`${EXTRA_PLATFORM_EXAMPLES.quora.author} portrait`}
                        width={36}
                        height={36}
                        className="qr-avatar" loading="lazy" decoding="async"
                      />
                      <div>
                        <div className="qr-name-row">
                          <span className="qr-name">{EXTRA_PLATFORM_EXAMPLES.quora.author}</span>
                          <span className="qr-dot">·</span>
                          <span className="qr-follow">Follow</span>
                        </div>
                        <div className="qr-cred">
                          {EXTRA_PLATFORM_EXAMPLES.quora.credential} · {EXTRA_PLATFORM_EXAMPLES.quora.updated}
                        </div>
                      </div>
                    </div>
                    {renderBadge(EXTRA_PLATFORM_EXAMPLES.quora.scores, "light")}
                  </div>
                  <h3 className="qr-question">{EXTRA_PLATFORM_EXAMPLES.quora.question}</h3>
                  <p className="qr-body">{EXTRA_PLATFORM_EXAMPLES.quora.body}</p>
                  <div className="qr-actions" aria-hidden="true">
                    <span className="qr-vote-pill">
                      <span>⬆ Upvote · {EXTRA_PLATFORM_EXAMPLES.quora.upvotes}</span>
                      <span className="qr-vote-sep" />
                      <span>⬇</span>
                    </span>
                    <span className="qr-meta-act">💬 {EXTRA_PLATFORM_EXAMPLES.quora.comments}</span>
                    <span className="qr-meta-act">↻ {EXTRA_PLATFORM_EXAMPLES.quora.shares}</span>
                  </div>
                </article>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="platform-popover-slot">
          <AnimatePresence mode="wait" initial={false}>
            {popoverOpen ? (
              <BreakdownPopover
                key={`platform-${activeId}-${xTarget}`}
                id={breakdownId}
                scores={activeScores}
                mode={mode}
                cutoff={cutoff}
                onClose={() => setPopoverOpen(false)}
              />
            ) : (
              <motion.button
                key="reopen-platform-breakdown"
                type="button"
                className="reopen-breakdown-btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setPopoverOpen(true)}
              >
                Click any badge to inspect scores
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
