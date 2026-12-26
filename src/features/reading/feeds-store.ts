import { cleanText } from '@/lib/text'
import { normalizeHttpUrl, originOf, uid } from '@/lib/url'

export const FEEDS_KEY = 'raha.feeds'
export const FEEDS_CACHE_KEY = 'raha.cache.feeds'
export const MAX_FEEDS = 40
export const MAX_CACHE_ENTRIES = 60
export const MAX_ITEMS_PER_FEED = 30

export interface Feed {
  id: string
  url: string
  origin: string
  title?: string
  addedAt: string
}

export interface FeedsState {
  version: 1
  items: Feed[]
}

export interface FeedItem {
  id: string
  title: string
  link: string
  publishedAt: string | null
  summary?: string
}

export interface FeedCacheEntry {
  fetchedAt: number
  items: FeedItem[]
  error: boolean
}

export type FeedCache = {
  version: 1
  entries: Record<string, FeedCacheEntry>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function normalizeFeedUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!/^https:\/\//i.test(trimmed)) return null
  const normalized = normalizeHttpUrl(trimmed)
  if (!normalized) return null
  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'https:') return null
  } catch {
    return null
  }
  return normalized
}

export function normalizeFeeds(raw: unknown): FeedsState {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return { version: 1, items: [] }
  const items: Feed[] = []
  const seenUrls = new Set<string>()
  for (const entry of raw.items) {
    if (items.length >= MAX_FEEDS) break
    if (!isRecord(entry) || typeof entry.url !== 'string') continue
    const url = normalizeFeedUrl(entry.url)
    if (!url) continue
    const origin = originOf(url)
    if (!origin || seenUrls.has(url)) continue
    seenUrls.add(url)
    const id =
      typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 80) : uid('feed_')
    const addedAt =
      typeof entry.addedAt === 'string' && Number.isFinite(Date.parse(entry.addedAt))
        ? entry.addedAt
        : new Date().toISOString()
    const title = cleanText(entry.title, 120)
    const feed: Feed = { id, url, origin, addedAt }
    if (title) feed.title = title
    items.push(feed)
  }
  return { version: 1, items }
}

function normalizeFeedItem(raw: unknown): FeedItem | null {
  if (!isRecord(raw)) return null
  const title = cleanText(raw.title, 200)
  const link = typeof raw.link === 'string' ? normalizeHttpUrl(raw.link) : null
  if (!title || !link) return null
  let publishedAt: string | null = null
  if (typeof raw.publishedAt === 'string' && Number.isFinite(Date.parse(raw.publishedAt))) {
    publishedAt = new Date(raw.publishedAt).toISOString()
  }
  const summary =
    typeof raw.summary === 'string' ? raw.summary.replace(/\s+/g, ' ').trim().slice(0, 240) : ''
  const item: FeedItem = {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 200) : link,
    title,
    link,
    publishedAt,
  }
  if (summary) item.summary = summary
  return item
}

export function normalizeFeedCache(raw: unknown): FeedCache {
  const empty: FeedCache = { version: 1, entries: {} }
  if (!isRecord(raw) || !isRecord(raw.entries)) return empty
  const entries: Record<string, FeedCacheEntry> = {}
  let count = 0
  for (const [feedId, value] of Object.entries(raw.entries)) {
    if (count >= MAX_CACHE_ENTRIES) break
    if (!isRecord(value)) continue
    const fetchedAt =
      typeof value.fetchedAt === 'number' && Number.isFinite(value.fetchedAt) ? value.fetchedAt : 0
    const items: FeedItem[] = []
    if (Array.isArray(value.items)) {
      for (const rawItem of value.items) {
        if (items.length >= MAX_ITEMS_PER_FEED) break
        const item = normalizeFeedItem(rawItem)
        if (item) items.push(item)
      }
    }
    entries[feedId.slice(0, 80)] = {
      fetchedAt,
      items,
      error: value.error === true,
    }
    count += 1
  }
  return { version: 1, entries }
}
