import { Plus, RefreshCw, Rss, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { formatRelativeTime } from '@/lib/i18n/format'
import { useStorageSlice } from '@/lib/storage'
import { hostOf } from '@/lib/url'
import { FeedsDialog } from './FeedsDialog'
import { FEEDS_TTL_MS } from './feeds-api'
import { mergeFeedCache, refreshFeedEntry } from './feeds-cache'
import {
  FEEDS_CACHE_KEY,
  FEEDS_KEY,
  type Feed,
  type FeedItem,
  normalizeFeedCache,
  normalizeFeeds,
} from './feeds-store'

interface StoryItem extends FeedItem {
  feedId: string
  feedTitle: string
}

function toneFor(feedId: string): number {
  let hash = 0
  for (let i = 0; i < feedId.length; i += 1) hash = (hash * 31 + feedId.charCodeAt(i)) >>> 0
  return hash % 4
}

export function ReadingCard() {
  const { settings } = useSettings()
  const { t, lang, n } = useI18n()
  const feedsSlice = useStorageSlice(FEEDS_KEY, normalizeFeeds)
  const cacheSlice = useStorageSlice(FEEDS_CACHE_KEY, normalizeFeedCache)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busyCount, setBusyCount] = useState(0)
  const inFlightRef = useRef<Set<string>>(new Set())

  const feeds = feedsSlice.value.items
  const feedsKey = feeds.map((feed) => `${feed.id}:${feed.url}`).join('|')

  const loadFeed = async (feed: Feed): Promise<boolean> => {
    if (inFlightRef.current.has(feed.id)) return false
    inFlightRef.current.add(feed.id)
    setBusyCount((count) => count + 1)
    try {
      const result = await refreshFeedEntry(feed)
      cacheSlice.setValue((previous) => mergeFeedCache(previous, feed.id, result))
      return result.ok
    } finally {
      inFlightRef.current.delete(feed.id)
      setBusyCount((count) => Math.max(0, count - 1))
    }
  }

  useEffect(() => {
    if (!feedsSlice.ready || !cacheSlice.ready) return
    const now = Date.now()
    for (const feed of feeds) {
      const entry = cacheSlice.value.entries[feed.id]
      const fresh = entry !== undefined && now - entry.fetchedAt < FEEDS_TTL_MS
      if (!fresh && !inFlightRef.current.has(feed.id)) void loadFeed(feed)
    }
  }, [feedsKey, feedsSlice.ready, cacheSlice.ready, cacheSlice.value])

  const refreshAll = () => {
    for (const feed of feeds) void loadFeed(feed)
  }

  const stories = useMemo<StoryItem[]>(() => {
    const all: StoryItem[] = []
    for (const feed of feeds) {
      const entry = cacheSlice.value.entries[feed.id]
      if (!entry) continue
      const feedTitle = feed.title || hostOf(feed.url)
      for (const item of entry.items) all.push({ ...item, feedId: feed.id, feedTitle })
    }
    all.sort((a, b) => {
      const ta = a.publishedAt ? Date.parse(a.publishedAt) : Number.NEGATIVE_INFINITY
      const tb = b.publishedAt ? Date.parse(b.publishedAt) : Number.NEGATIVE_INFINITY
      return tb - ta
    })
    const seen = new Set<string>()
    const unique = all.filter((item) => {
      if (seen.has(item.link)) return false
      seen.add(item.link)
      return true
    })
    return unique.slice(0, settings.reading.maxItems)
  }, [feeds, cacheSlice.value, settings.reading.maxItems])

  const statuses = feeds.map((feed) => cacheSlice.value.entries[feed.id])
  const errorCount = statuses.filter((entry) => entry?.error).length
  const allErrored = feeds.length > 0 && statuses.every((entry) => entry?.error)
  const anyError = errorCount > 0
  const anyMissing = feeds.some((feed) => !cacheSlice.value.entries[feed.id])
  const initialLoading = stories.length === 0 && (busyCount > 0 || anyMissing) && !allErrored
  const nowMs = Date.now()

  if (feeds.length === 0) {
    return (
      <section className="glass-card widget-card reading-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.reading.title')}</h2>
        </div>
        <div className="widget-empty">
          <span className="empty-icon">
            <Rss size={26} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="widget-empty-title">{t('reading.emptyTitle')}</p>
          <p className="widget-empty-body">{t('reading.emptyBody')}</p>
          <Button variant="primary" size="sm" onClick={() => setDialogOpen(true)}>
            <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
            {t('reading.addFeed')}
          </Button>
        </div>
        <FeedsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  return (
    <section className="glass-card widget-card reading-card">
      <div className="widget-head">
        <h2 className="widget-title">{t('widget.reading.title')}</h2>
        <div className="widget-actions">
          {anyError ? (
            <span
              className="data-flag"
              role="img"
              title={
                allErrored
                  ? t('reading.errorAll')
                  : t('reading.errorPartial', { count: n(errorCount) })
              }
              aria-label={
                allErrored
                  ? t('reading.errorAll')
                  : t('reading.errorPartial', { count: n(errorCount) })
              }
            >
              <TriangleAlert size={12} strokeWidth={2} aria-hidden="true" />
            </span>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            onClick={refreshAll}
            aria-label={t('reading.refreshAria')}
            title={t('reading.refreshAria')}
            disabled={busyCount > 0 && stories.length === 0}
          >
            <RefreshCw
              size={15}
              strokeWidth={1.9}
              className={busyCount > 0 ? 'spin' : undefined}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => setDialogOpen(true)}
            aria-label={t('reading.manageAria')}
          >
            {t('reading.feedsCount', { count: n(feeds.length) })}
          </button>
        </div>
      </div>

      {stories.length > 0 ? (
        <div className="reading-list scroll-thin">
          {stories.map((item) => (
            <article className="read-item" key={`${item.feedId}:${item.id}`}>
              <div className="read-meta">
                <span className="src-dot" data-tone={toneFor(item.feedId)} aria-hidden="true" />
                <span className="read-source">{item.feedTitle}</span>
                {item.publishedAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTime(item.publishedAt, nowMs, lang)}</span>
                  </>
                ) : null}
              </div>
              <a
                className="read-title"
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('reading.openArticle', { title: item.title })}
              >
                {item.title}
              </a>
              {item.summary ? <p className="read-snippet">{item.summary}</p> : null}
            </article>
          ))}
        </div>
      ) : initialLoading ? (
        <div className="widget-loading" role="status">
          <RefreshCw size={18} className="spin" aria-hidden="true" />
          <span>{t('reading.loading')}</span>
        </div>
      ) : allErrored ? (
        <div className="widget-empty">
          <p className="widget-empty-title">{t('reading.errorAll')}</p>
          <Button variant="primary" size="sm" onClick={refreshAll}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <div className="widget-empty">
          <p className="widget-empty-title">{t('reading.emptyFeed')}</p>
          <Button variant="ghost" size="sm" onClick={() => setDialogOpen(true)}>
            {t('reading.manage')}
          </Button>
        </div>
      )}

      <FeedsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
