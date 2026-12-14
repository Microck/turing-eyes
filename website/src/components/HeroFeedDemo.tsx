import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  HERO_EXAMPLES,
  classifyScores,
  type BadgePreferences,
  type PostScores,
  type ScoringMode,
} from "../data/content";
import { BreakdownPopover, TuringBadge } from "./BadgeAndBreakdown";
import { MoreDotsIcon, PlatformIcon, XVerifiedIcon } from "./Icons";

export type DemoPlatform = "x" | "linkedin" | "reddit";
type OpenTarget = "xMain" | "xQuote" | "linkedin" | "reddit" | null;

const TAB_SPRING = { type: "spring" as const, duration: 0.34, bounce: 0.1 };
const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export function HeroFeedDemo({
  prefs,
  mode,
  cutoff,
  onModeChange,
  activePlatform,
  onPlatformChange,
}: {
  prefs: BadgePreferences;
  mode: ScoringMode;
  cutoff: number;
  onModeChange: (mode: ScoringMode) => void;
  activePlatform: DemoPlatform;
  onPlatformChange: (p: DemoPlatform) => void;
}) {
  const [openTarget, setOpenTarget] = useState<OpenTarget>("xMain");
  const reducedMotion = useReducedMotion();

  const selectPlatform = (platform: DemoPlatform) => {
    onPlatformChange(platform);
    setOpenTarget(platform === "x" ? "xMain" : platform);
  };

  const toggleTarget = (target: Exclude<OpenTarget, null>) => {
    setOpenTarget((prev) => (prev === target ? null : target));
  };

  const xMainResult = classifyScores(HERO_EXAMPLES.xMain.scores, mode, cutoff);
  const xQuoteResult = classifyScores(HERO_EXAMPLES.xQuote.scores, mode, cutoff);
  const liResult = classifyScores(HERO_EXAMPLES.linkedin.scores, mode, cutoff);
  const redditResult = classifyScores(HERO_EXAMPLES.reddit.scores, mode, cutoff);

  const activeScores: PostScores | null =
    openTarget === "xMain"
      ? HERO_EXAMPLES.xMain.scores
      : openTarget === "xQuote"
        ? HERO_EXAMPLES.xQuote.scores
        : openTarget === "linkedin"
          ? HERO_EXAMPLES.linkedin.scores
          : openTarget === "reddit"
            ? HERO_EXAMPLES.reddit.scores
            : null;

  const breakdownId = openTarget ? `breakdown-${openTarget}` : undefined;
  const quoteOffset = openTarget === "xQuote" && !reducedMotion ? 74 : 0;

  return (
    <div className="hero-demo">
      <div className="hero-demo-controls">
        <div className="demo-platform-tabs" role="tablist" aria-label="Example feed posts">
          {(
            [
              { id: "x", label: "X" },
              { id: "linkedin", label: "LinkedIn" },
              { id: "reddit", label: "Reddit" },
            ] as const
          ).map((tab) => {
            const selected = activePlatform === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`demo-tab${selected ? " is-active" : ""}`}
                onClick={() => selectPlatform(tab.id)}
              >
                {selected && (
                  <motion.span
                    layoutId="hero-platform-pill"
                    className="seg-indicator"
                    transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                  />
                )}
                <span className="seg-content">
                  <PlatformIcon id={tab.id} size={13} />
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mode-toggle" role="group" aria-label="Scoring mode">
          {(
            [
              { id: "custom", label: `Custom ${cutoff}%` },
              { id: "automatic", label: "Automatic" },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`mode-btn${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => onModeChange(opt.id)}
              >
                {active && (
                  <motion.span
                    layoutId="hero-mode-pill"
                    className="seg-indicator"
                    transition={reducedMotion ? { duration: 0.1 } : TAB_SPRING}
                  />
                )}
                <span className="seg-content">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`hero-stage${activeScores ? " has-breakdown" : ""}`}>
        <div className="hero-post-col">
          <AnimatePresence mode="wait" initial={false}>
            {activePlatform === "x" && (
              <motion.article
                key="feed-x"
                className="feed-card feed-x"
                aria-label="Illustrative X post"
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(4px)" }
                }
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(-4px)" }
                }
                transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
              >
                <div className="x-post-row">
                  <img
                    src={HERO_EXAMPLES.xMain.avatar}
                    alt="Elena Vance portrait"
                    width={38}
                    height={38}
                    className="x-avatar"
                    fetchPriority="high"
                    decoding="async"
                  />
                  <div className="x-post-body">
                    <div className="x-header">
                      <div className="x-author-meta">
                        <span className="x-name">{HERO_EXAMPLES.xMain.author}</span>
                        <XVerifiedIcon size={14} />
                        <span className="x-handle">
                          {HERO_EXAMPLES.xMain.handle} · {HERO_EXAMPLES.xMain.time}
                        </span>
                      </div>

                      <div className="x-header-right">
                        <TuringBadge
                          category={xMainResult.category}
                          score={xMainResult.displayValue}
                          prefs={prefs}
                          surface="dark"
                          expanded={openTarget === "xMain"}
                          controlsId="breakdown-xMain"
                          onClick={() => toggleTarget("xMain")}
                        />
                        <span className="x-more" aria-hidden="true">
                          <MoreDotsIcon size={15} />
                        </span>
                      </div>
                    </div>

                    <p className="x-text">{HERO_EXAMPLES.xMain.text}</p>

                    <div
                      className={`x-quote-card${openTarget === "xQuote" ? " is-selected" : ""}`}
                    >
                      <div className="x-quote-header">
                        <div className="x-quote-author">
                          <img
                            src={HERO_EXAMPLES.xQuote.avatar}
                            alt="Priya Nair portrait"
                            width={18}
                            height={18}
                            className="x-quote-avatar"
                            fetchPriority="high"
                            decoding="async"
                          />
                          <span className="x-quote-name">{HERO_EXAMPLES.xQuote.author}</span>
                          <span className="x-quote-handle">
                            {HERO_EXAMPLES.xQuote.handle} · {HERO_EXAMPLES.xQuote.time}
                          </span>
                        </div>

                        <TuringBadge
                          category={xQuoteResult.category}
                          score={xQuoteResult.displayValue}
                          prefs={prefs}
                          surface="dark"
                          expanded={openTarget === "xQuote"}
                          controlsId="breakdown-xQuote"
                          onClick={() => toggleTarget("xQuote")}
                        />
                      </div>
                      <p className="x-quote-text">{HERO_EXAMPLES.xQuote.text}</p>
                    </div>

                    <div className="x-actions" aria-hidden="true">
                      <span className="x-action-item">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        </svg>
                        {HERO_EXAMPLES.xMain.stats.replies}
                      </span>
                      <span className="x-action-item">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M17 2l4 4-4 4" />
                          <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                          <path d="M7 22l-4-4 4-4" />
                          <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                        </svg>
                        {HERO_EXAMPLES.xMain.stats.reposts}
                      </span>
                      <span className="x-action-item">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        {HERO_EXAMPLES.xMain.stats.likes}
                      </span>
                      <span className="x-action-item">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M18 20V10M12 20V4M6 20v-6" />
                        </svg>
                        {HERO_EXAMPLES.xMain.stats.views}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.article>
            )}

            {activePlatform === "linkedin" && (
              <motion.article
                key="feed-linkedin"
                className="feed-card feed-li"
                aria-label="Illustrative LinkedIn post"
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(4px)" }
                }
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(-4px)" }
                }
                transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
              >
                <div className="li-header">
                  <div className="li-author-wrap">
                    <img
                      src={HERO_EXAMPLES.linkedin.avatar}
                      alt="David Okafor portrait"
                      width={44}
                      height={44}
                      className="li-avatar"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="li-meta">
                      <div className="li-name-row">
                        <span className="li-name">{HERO_EXAMPLES.linkedin.author}</span>
                        <span className="li-degree">· 2nd</span>
                      </div>
                      <div className="li-role">{HERO_EXAMPLES.linkedin.role}</div>
                      <div className="li-time">{HERO_EXAMPLES.linkedin.time} · Edited</div>
                    </div>
                  </div>

                  <div className="li-header-right">
                    <TuringBadge
                      category={liResult.category}
                      score={liResult.displayValue}
                      prefs={prefs}
                      surface="light"
                      expanded={openTarget === "linkedin"}
                      controlsId="breakdown-linkedin"
                      onClick={() => toggleTarget("linkedin")}
                    />
                    <span className="li-more" aria-hidden="true">
                      <MoreDotsIcon size={15} />
                    </span>
                  </div>
                </div>

                <div className="li-body">
                  {HERO_EXAMPLES.linkedin.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>

                <div className="li-stats" aria-hidden="true">
                  <span>{HERO_EXAMPLES.linkedin.reactions} reactions</span>
                  <span>
                    {HERO_EXAMPLES.linkedin.comments} · {HERO_EXAMPLES.linkedin.reposts}
                  </span>
                </div>

                <div className="li-actions" aria-hidden="true">
                  <span>Like</span>
                  <span>Comment</span>
                  <span>Repost</span>
                  <span>Send</span>
                </div>
              </motion.article>
            )}

            {activePlatform === "reddit" && (
              <motion.article
                key="feed-reddit"
                className="feed-card feed-reddit"
                aria-label="Illustrative Reddit post"
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(4px)" }
                }
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(-4px)" }
                }
                transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
              >
                <div className="rd-header">
                  <div className="rd-meta-left">
                    <span className="rd-sub-icon" aria-hidden="true">
                      <PlatformIcon id="reddit" size={14} />
                    </span>
                    <span className="rd-sub-name">{HERO_EXAMPLES.reddit.subreddit}</span>
                    <span className="rd-dot">·</span>
                    <span className="rd-author">{HERO_EXAMPLES.reddit.author}</span>
                    <span className="rd-dot">·</span>
                    <span className="rd-time">{HERO_EXAMPLES.reddit.time}</span>
                  </div>

                  <TuringBadge
                    category={redditResult.category}
                    score={redditResult.displayValue}
                    prefs={prefs}
                    surface="dark"
                    expanded={openTarget === "reddit"}
                    controlsId="breakdown-reddit"
                    onClick={() => toggleTarget("reddit")}
                  />
                </div>

                <h3 className="rd-title">{HERO_EXAMPLES.reddit.title}</h3>
                <p className="rd-body">{HERO_EXAMPLES.reddit.body}</p>

                <div className="rd-actions" aria-hidden="true">
                  <span className="rd-pill">
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 2.5L2.8 8.2h3.4V13.5h3.6V8.2h3.4L8 2.5z" />
                    </svg>
                    {HERO_EXAMPLES.reddit.upvotes}
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 13.5l5.2-5.7H9.8V2.5H6.2v5.3H2.8L8 13.5z" />
                    </svg>
                  </span>
                  <span className="rd-pill">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    {HERO_EXAMPLES.reddit.comments}
                  </span>
                  <span className="rd-pill">Share</span>
                </div>
              </motion.article>
            )}
          </AnimatePresence>
        </div>

        {/* GPU-only transform offset keeps breakdown aligned beside main post or quoted post */}
        <motion.div
          className="hero-breakdown-col"
          animate={{ transform: `translateY(${quoteOffset}px)` }}
          transition={
            reducedMotion
              ? { duration: 0.1 }
              : { type: "spring", duration: 0.36, bounce: 0.08 }
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            {activeScores && (
              <BreakdownPopover
                key="hero-breakdown"
                id={breakdownId}
                scores={activeScores}
                mode={mode}
                cutoff={cutoff}
                onClose={() => setOpenTarget(null)}
                className="te-breakdown--hero"
              />
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <p className="hero-demo-footnote">
        Fictional posts with illustrative scores. Select any badge to inspect or close its breakdown.
      </p>
    </div>
  );
}
