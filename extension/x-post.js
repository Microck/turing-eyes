// X keeps long posts in the page's React tree, outside the content script's world.
document.addEventListener("turing-eyes:read", ({ target }) => {
  if (!(target instanceof HTMLElement)) return
  const article = target.closest("article")
  if (!article) return
  const path = target.closest('[data-href*="/status/"]')?.dataset.href ??
    article.querySelector('a[href*="/status/"]')?.pathname
  const id = path?.match(/\/status\/(\d+)/)?.[1]
  if (!id) return

  const key = Object.keys(target).find((name) => name.startsWith("__reactFiber$"))
  if (!key) return
  for (let fiber = target[key]; fiber && fiber.type !== "article"; fiber = fiber.return) {
    for (let hook = fiber.memoizedState; hook; hook = hook.next) {
      const post = hook.memoizedState?.snapshot?.data
      if (post?.rest_id !== id || !post.note_tweet) continue
      const text = post.note_tweet.note_tweet_results?.result?.text
      if (text) target.dispatchEvent(new CustomEvent("turing-eyes:post", { detail: text }))
      return
    }
  }
}, true)
