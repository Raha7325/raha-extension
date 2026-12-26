import { fetchText } from '@/lib/online'
import { type ParsedFeed, parseFeed } from './rss-parser'

export const FEEDS_TTL_MS = 15 * 60 * 1000

export async function fetchFeed(url: string, signal?: AbortSignal): Promise<ParsedFeed> {
  const xml = await fetchText(url, { timeoutMs: 12_000, signal })
  return parseFeed(xml)
}
