import { getChrome, isExtension } from '@/lib/browser'
import { displayHost } from '@/lib/url'

export function faviconUrl(url: string): string | null {
  if (!isExtension()) return null
  const chrome = getChrome()
  try {
    const base = chrome?.runtime?.getURL?.('/_favicon/')
    if (!base) return null
    return `${base}?pageUrl=${encodeURIComponent(url)}&size=64`
  } catch {
    return null
  }
}

export function letterFor(title: string, url: string): string {
  const source = title.trim() || displayHost(url)
  const stripped = source.replace(/^[^\p{L}\p{N}]+/u, '')
  const first = Array.from(stripped)[0]
  return (first ?? '?').toLocaleUpperCase()
}
