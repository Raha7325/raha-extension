import { fetchFeed } from './feeds-api'
import type { Feed, FeedCache, FeedCacheEntry } from './feeds-store'
import { MAX_ITEMS_PER_FEED } from './feeds-store'

export type RefreshFeedResult = { ok: true; entry: FeedCacheEntry } | { ok: false; error: unknown }

export async function refreshFeedEntry(feed: Pick<Feed, 'url'>): Promise<RefreshFeedResult> {
  try {
    const parsed = await fetchFeed(feed.url)
    return {
      ok: true,
      entry: {
        fetchedAt: Date.now(),
        items: parsed.items.slice(0, MAX_ITEMS_PER_FEED),
        error: false,
      },
    }
  } catch (error) {
    return { ok: false, error }
  }
}

export function mergeFeedCache(
  previous: FeedCache,
  feedId: string,
  result: RefreshFeedResult,
): FeedCache {
  const existing = previous.entries[feedId]
  const entry: FeedCacheEntry = result.ok
    ? result.entry
    : {
        fetchedAt: Date.now(),
        items: existing?.items ?? [],
        error: true,
      }
  return { version: 1, entries: { ...previous.entries, [feedId]: entry } }
}

export function removeFeedEntry(previous: FeedCache, feedId: string): FeedCache {
  const entries = { ...previous.entries }
  delete entries[feedId]
  return { version: 1, entries }
}
