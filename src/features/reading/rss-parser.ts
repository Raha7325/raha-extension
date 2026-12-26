import { cleanText } from '@/lib/text'
import { normalizeHttpUrl } from '@/lib/url'
import type { FeedItem } from './feeds-store'

export type FeedErrorCode = 'invalid-xml' | 'invalid-format'

export class FeedParseError extends Error {
  readonly code: FeedErrorCode

  constructor(code: FeedErrorCode) {
    super(code)
    this.name = 'FeedParseError'
    this.code = code
  }
}

export interface ParsedFeed {
  title?: string
  items: FeedItem[]
}

const MAX_ITEMS = 30

export function stripHtml(input: string): string {
  if (!input) return ''
  try {
    const doc = new DOMParser().parseFromString(input, 'text/html')
    for (const element of Array.from(doc.querySelectorAll('script, style, noscript, template'))) {
      element.remove()
    }
    return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim()
  } catch {
    return input
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
}

function localNameOf(node: Element): string {
  return (node.localName || node.nodeName || '').toLowerCase()
}

function allByLocalName(root: Document | Element, name: string): Element[] {
  const lower = name.toLowerCase()
  return Array.from(root.getElementsByTagName('*')).filter(
    (element) => localNameOf(element) === lower,
  )
}

function directChildren(element: Element, name: string): Element[] {
  const lower = name.toLowerCase()
  return Array.from(element.children).filter((child) => localNameOf(child) === lower)
}

function firstText(element: Element, names: string[]): string {
  for (const name of names) {
    for (const child of directChildren(element, name)) {
      const text = child.textContent?.trim()
      if (text) return text
    }
  }
  return ''
}

function parseDate(raw: string): string | null {
  if (!raw) return null
  const parsed = Date.parse(raw)
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null
}

function atomLink(entry: Element): string {
  let fallback = ''
  for (const link of directChildren(entry, 'link')) {
    const rel = (link.getAttribute('rel') ?? 'alternate').toLowerCase()
    if (rel !== 'alternate') continue
    const href = (link.getAttribute('href') ?? '').trim()
    if (!href) continue
    const type = (link.getAttribute('type') ?? '').toLowerCase()
    if (type.includes('html')) return href
    if (!fallback) fallback = href
  }
  return fallback
}

function feedTitleFrom(root: Element, itemRoot: Element | null): string | undefined {
  if (itemRoot) {
    for (const channel of allByLocalName(itemRoot, 'channel')) {
      const title = firstText(channel, ['title'])
      if (title) return cleanText(stripHtml(title), 120) || undefined
    }
  }
  const title = firstText(root, ['title'])
  return cleanText(stripHtml(title), 120) || undefined
}

function parseRssLike(root: Element): ParsedFeed {
  const title = feedTitleFrom(root, root)
  const items: FeedItem[] = []
  for (const entry of allByLocalName(root, 'item')) {
    if (items.length >= MAX_ITEMS) break
    const itemTitle = cleanText(stripHtml(firstText(entry, ['title'])), 200)
    let linkRaw = firstText(entry, ['link'])
    if (!linkRaw) {
      const guid = firstText(entry, ['guid'])
      if (/^https?:\/\//i.test(guid)) linkRaw = guid
    }
    const link = normalizeHttpUrl(linkRaw)
    if (!itemTitle || !link) continue
    const id = cleanText(firstText(entry, ['guid', 'id']), 200) || link
    const publishedAt = parseDate(
      firstText(entry, ['pubDate', 'published', 'updated', 'date', 'created']),
    )
    const summary = cleanText(
      stripHtml(firstText(entry, ['description', 'summary', 'encoded', 'content'])),
      240,
    )
    const item: FeedItem = { id, title: itemTitle, link, publishedAt }
    if (summary) item.summary = summary
    items.push(item)
  }
  const result: ParsedFeed = { items }
  if (title) result.title = title
  return result
}

function parseAtom(root: Element): ParsedFeed {
  const title = cleanText(stripHtml(firstText(root, ['title'])), 120)
  const items: FeedItem[] = []
  for (const entry of directChildren(root, 'entry')) {
    if (items.length >= MAX_ITEMS) break
    const itemTitle = cleanText(stripHtml(firstText(entry, ['title'])), 200)
    const link = normalizeHttpUrl(atomLink(entry))
    if (!itemTitle || !link) continue
    const id = cleanText(firstText(entry, ['id']), 200) || link
    const publishedAt = parseDate(firstText(entry, ['published', 'updated']))
    const summary = cleanText(stripHtml(firstText(entry, ['summary', 'content'])), 240)
    const item: FeedItem = { id, title: itemTitle, link, publishedAt }
    if (summary) item.summary = summary
    items.push(item)
  }
  const result: ParsedFeed = { items }
  if (title) result.title = title
  return result
}

export function parseFeed(xmlText: string): ParsedFeed {
  if (typeof xmlText !== 'string' || xmlText.trim().length === 0) {
    throw new FeedParseError('invalid-xml')
  }
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(xmlText, 'text/xml')
  } catch {
    throw new FeedParseError('invalid-xml')
  }
  const root = doc.documentElement
  if (!root) throw new FeedParseError('invalid-xml')
  if (allByLocalName(doc, 'parsererror').length > 0 || localNameOf(root) === 'parsererror') {
    throw new FeedParseError('invalid-xml')
  }
  const rootName = localNameOf(root)
  if (rootName === 'rss' || rootName === 'rdf') return parseRssLike(root)
  if (rootName === 'feed') return parseAtom(root)
  throw new FeedParseError('invalid-format')
}
