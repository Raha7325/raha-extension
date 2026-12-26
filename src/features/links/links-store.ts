import { cleanText, stripControlChars } from '@/lib/text'
import { displayHost, normalizeHttpUrl, uid } from '@/lib/url'

export const LINKS_KEY = 'raha.links'
export const MAX_MANUAL_LINKS = 16
export const MAX_LINK_COLUMNS = 6

export function linkGridColumns(total: number): number {
  const count = Math.max(0, Math.floor(total))
  if (count <= 1) return 1
  if (count === 2) return 2
  const rows = count <= 8 ? 2 : 3
  return Math.min(MAX_LINK_COLUMNS, Math.ceil(count / rows))
}

export interface Shortcut {
  id: string
  title: string
  url: string
}

export interface LinksState {
  version: 1
  items: Shortcut[]
}

export function defaultLinks(): LinksState {
  return {
    version: 1,
    items: [
      { id: 'default:gmail', title: 'Gmail', url: 'https://mail.google.com/' },
      { id: 'default:github', title: 'GitHub', url: 'https://github.com/' },
      { id: 'default:youtube', title: 'YouTube', url: 'https://www.youtube.com/' },
      { id: 'default:wikipedia', title: 'Wikipedia', url: 'https://www.wikipedia.org/' },
      { id: 'default:duckduckgo', title: 'DuckDuckGo', url: 'https://duckduckgo.com/' },
    ],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function makeShortcut(title: string, url: string): Shortcut | null {
  const normalizedUrl = normalizeHttpUrl(url)
  if (!normalizedUrl) return null
  const cleaned = stripControlChars(title).trim().slice(0, 80)
  return {
    id: uid('link_'),
    title: cleaned || displayHost(normalizedUrl),
    url: normalizedUrl,
  }
}

export function normalizeLinks(raw: unknown): LinksState {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return defaultLinks()
  const items: Shortcut[] = []
  const seenIds = new Set<string>()
  const seenUrls = new Set<string>()
  for (const entry of raw.items) {
    if (items.length >= MAX_MANUAL_LINKS) break
    if (!isRecord(entry)) continue
    const url = typeof entry.url === 'string' ? normalizeHttpUrl(entry.url) : null
    if (!url || seenUrls.has(url)) continue
    const titleRaw = cleanText(entry.title, 80)
    let id =
      typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 80) : uid('link_')
    if (seenIds.has(id)) id = uid('link_')
    seenIds.add(id)
    seenUrls.add(url)
    items.push({ id, title: titleRaw || displayHost(url), url })
  }
  return { version: 1, items }
}
