import { useCallback, useEffect, useState } from 'react'
import { type BookmarkNodeLike, getChrome, isExtension } from '@/lib/browser'
import { cleanText } from '@/lib/text'
import { displayHost, normalizeHttpUrl } from '@/lib/url'

export const MAX_BOOKMARKS = 24

export interface BookmarkLink {
  id: string
  title: string
  url: string
}

export function flattenBookmarks(nodes: BookmarkNodeLike[], limit = MAX_BOOKMARKS): BookmarkLink[] {
  const out: BookmarkLink[] = []
  const walk = (node: BookmarkNodeLike) => {
    if (out.length >= limit) return
    if (typeof node.url === 'string' && node.url) {
      const normalized = normalizeHttpUrl(node.url)
      if (normalized) {
        out.push({
          id: `bm:${node.id}`,
          title: cleanText(node.title, 80) || displayHost(normalized),
          url: normalized,
        })
      }
      return
    }
    for (const child of node.children ?? []) {
      if (out.length >= limit) break
      walk(child)
    }
  }
  for (const node of nodes) {
    if (out.length >= limit) break
    walk(node)
  }
  return out
}

export function readBookmarksFromTree(
  tree: BookmarkNodeLike[],
  limit = MAX_BOOKMARKS,
): BookmarkLink[] {
  const roots = tree.flatMap((node) => node.children ?? [])
  const bar =
    roots.find((node) => node.folderType === 'bookmarks-bar' || node.id === '1') ?? roots[0]
  if (!bar) return []
  return flattenBookmarks(bar.children ?? [], limit)
}

export function useBookmarkLinks(enabled: boolean): BookmarkLink[] {
  const [links, setLinks] = useState<BookmarkLink[]>([])

  const load = useCallback(async () => {
    if (!enabled) {
      setLinks([])
      return
    }
    const chrome = getChrome()
    if (!isExtension() || !chrome?.bookmarks?.getTree) return
    try {
      const tree = await chrome.bookmarks.getTree()
      setLinks(readBookmarksFromTree(tree))
    } catch {
      setLinks([])
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) {
      setLinks([])
      return
    }
    let alive = true
    const refresh = () => {
      if (alive) void load()
    }
    refresh()
    const bookmarks = getChrome()?.bookmarks
    const events = bookmarks
      ? [
          bookmarks.onCreated,
          bookmarks.onRemoved,
          bookmarks.onChanged,
          bookmarks.onMoved,
          bookmarks.onChildrenReordered,
          bookmarks.onImportEnded,
        ].filter((event): event is NonNullable<typeof event> => Boolean(event))
      : []
    for (const event of events) event.addListener(refresh)
    return () => {
      alive = false
      for (const event of events) event.removeListener?.(refresh)
    }
  }, [enabled, load])

  return links
}
