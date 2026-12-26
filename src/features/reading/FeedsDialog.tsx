import { LoaderCircle, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { formatRelativeTime } from '@/lib/i18n/format'
import { removeOriginAccess, requestOriginAccess } from '@/lib/permissions'
import { useStorageSlice } from '@/lib/storage'
import { cleanText } from '@/lib/text'
import { hostOf, originOf, uid } from '@/lib/url'
import { fetchFeed } from './feeds-api'
import { mergeFeedCache, refreshFeedEntry, removeFeedEntry } from './feeds-cache'
import {
  FEEDS_CACHE_KEY,
  FEEDS_KEY,
  type Feed,
  MAX_FEEDS,
  MAX_ITEMS_PER_FEED,
  normalizeFeedCache,
  normalizeFeeds,
  normalizeFeedUrl,
} from './feeds-store'
import { FeedParseError, type ParsedFeed } from './rss-parser'

const STARTERS: ReadonlyArray<{ labelKey: MessageKey; url: string }> = [
  { labelKey: 'reading.starter.hn', url: 'https://hnrss.org/frontpage' },
  { labelKey: 'reading.starter.bbcWorld', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { labelKey: 'reading.starter.verge', url: 'https://www.theverge.com/rss/index.xml' },
  { labelKey: 'reading.starter.bbcPersian', url: 'https://feeds.bbci.co.uk/persian/rss.xml' },
]

export function FeedsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useI18n()
  const feedsSlice = useStorageSlice(FEEDS_KEY, normalizeFeeds)
  const cacheSlice = useStorageSlice(FEEDS_CACHE_KEY, normalizeFeedCache)
  const [urlInput, setUrlInput] = useState('')
  const [titleInput, setTitleInput] = useState('')
  const [formError, setFormError] = useState<MessageKey | null>(null)
  const [permissionHost, setPermissionHost] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!open) return
    setUrlInput('')
    setTitleInput('')
    setFormError(null)
    setPermissionHost(null)
  }, [open])

  const feeds = feedsSlice.value.items
  const entries = cacheSlice.value.entries

  const addFeed = async (rawUrl: string, rawTitle: string) => {
    if (busy) return
    setFormError(null)
    setPermissionHost(null)
    const url = normalizeFeedUrl(rawUrl)
    if (!url) {
      setFormError('reading.invalidUrl')
      return
    }
    const origin = originOf(url)
    if (!origin) {
      setFormError('reading.invalidUrl')
      return
    }
    if (feedsSlice.value.items.some((feed) => feed.url === url)) {
      setFormError('reading.duplicateFeed')
      return
    }
    if (feedsSlice.value.items.length >= MAX_FEEDS) return
    setBusy(true)
    try {
      const granted = await requestOriginAccess(origin)
      if (!granted) {
        setPermissionHost(hostOf(origin))
        return
      }
      let parsed: ParsedFeed
      try {
        parsed = await fetchFeed(url)
      } catch (error) {
        const stillUsed = feedsSlice.value.items.some((feed) => feed.origin === origin)
        if (!stillUsed) await removeOriginAccess(origin)
        if (error instanceof FeedParseError) {
          setFormError('reading.parseError')
        } else {
          setFormError('reading.fetchError')
        }
        return
      }
      const feed: Feed = {
        id: uid('feed_'),
        url,
        origin,
        addedAt: new Date().toISOString(),
      }
      const title = cleanText(rawTitle, 120) || cleanText(parsed.title, 120)
      if (title) feed.title = title
      feedsSlice.setValue((previous) => ({
        version: 1,
        items: [...previous.items, feed].slice(0, MAX_FEEDS),
      }))
      cacheSlice.setValue((previous) => ({
        version: 1,
        entries: {
          ...previous.entries,
          [feed.id]: {
            fetchedAt: Date.now(),
            items: parsed.items.slice(0, MAX_ITEMS_PER_FEED),
            error: false,
          },
        },
      }))
      setUrlInput('')
      setTitleInput('')
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void addFeed(urlInput, titleInput)
  }

  const removeFeed = async (feed: Feed) => {
    const remaining = feedsSlice.value.items.filter((item) => item.id !== feed.id)
    feedsSlice.setValue({ version: 1, items: remaining })
    cacheSlice.setValue((previous) => removeFeedEntry(previous, feed.id))
    if (!remaining.some((item) => item.origin === feed.origin)) {
      await removeOriginAccess(feed.origin)
    }
  }

  const refreshOne = async (feed: Feed) => {
    if (busyIds.has(feed.id)) return
    setBusyIds((previous) => new Set(previous).add(feed.id))
    try {
      const result = await refreshFeedEntry(feed)
      cacheSlice.setValue((previous) => mergeFeedCache(previous, feed.id, result))
    } finally {
      setBusyIds((previous) => {
        const next = new Set(previous)
        next.delete(feed.id)
        return next
      })
    }
  }

  const nowMs = Date.now()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('reading.dialogTitle')}
      size="lg"
      footer={
        <Button variant="quiet" onClick={onClose}>
          {t('common.close')}
        </Button>
      }
    >
      <div className="form-stack">
        <form className="form-stack" onSubmit={onSubmit}>
          <div className="dialog-section-title">{t('reading.addFeed')}</div>
          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="feed-url">
                {t('reading.feedUrlLabel')}
              </label>
              <input
                id="feed-url"
                className="input ltr"
                dir="ltr"
                value={urlInput}
                onChange={(event) => {
                  setUrlInput(event.target.value)
                  setFormError(null)
                  setPermissionHost(null)
                }}
                placeholder={t('reading.feedUrlPlaceholder')}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="feed-title">
                {t('reading.feedTitleLabel')}
              </label>
              <input
                id="feed-title"
                className="input"
                value={titleInput}
                onChange={(event) => setTitleInput(event.target.value)}
                placeholder={t('reading.feedTitlePlaceholder')}
                autoComplete="off"
              />
            </div>
          </div>

          {formError ? (
            <p className="dialog-error" role="status">
              {t(formError)}
            </p>
          ) : null}
          {permissionHost ? (
            <p className="dialog-error" role="status">
              {t('reading.permissionDenied', { host: permissionHost })}
            </p>
          ) : null}

          <div className="feed-add-actions">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={busy || urlInput.trim().length === 0}
            >
              {busy ? (
                <LoaderCircle size={14} className="spin" aria-hidden="true" />
              ) : (
                <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              )}
              {t('reading.add')}
            </Button>
            <div className="starter-list">
              <span className="hint">{t('reading.starterTitle')}</span>
              {STARTERS.map((starter) => (
                <button
                  key={starter.labelKey}
                  type="button"
                  className="chip"
                  disabled={busy}
                  onClick={() => void addFeed(starter.url, '')}
                >
                  {t(starter.labelKey)}
                </button>
              ))}
            </div>
          </div>
        </form>

        <p className="hint">{t('reading.permissionNote')}</p>

        <div className="dialog-section">
          <h3 className="dialog-section-title">{t('reading.manage')}</h3>
          {feeds.length === 0 ? (
            <p className="hint">{t('reading.noFeedsYet')}</p>
          ) : (
            <div className="feed-list scroll-thin">
              {feeds.map((feed) => {
                const entry = entries[feed.id]
                const status = !entry ? 'never' : entry.error ? 'error' : 'ok'
                const statusText =
                  status === 'ok'
                    ? t('reading.statusOk')
                    : status === 'error'
                      ? t('reading.statusError')
                      : t('reading.statusNever')
                const isBusy = busyIds.has(feed.id)
                return (
                  <div className="feed-row" key={feed.id}>
                    <span className="status-dot" data-status={status} aria-hidden="true" />
                    <div className="feed-info">
                      <div className="feed-title">{feed.title || hostOf(feed.url)}</div>
                      <div className="feed-url ltr" title={feed.url}>
                        {feed.url}
                      </div>
                      <div className="feed-status">
                        <span>{statusText}</span>
                        {entry ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {t('reading.lastUpdated', {
                                time: formatRelativeTime(entry.fetchedAt, nowMs, lang),
                              })}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div className="row-actions">
                      <IconButton
                        label={t('reading.refreshFeed')}
                        disabled={isBusy}
                        onClick={() => void refreshOne(feed)}
                      >
                        <RefreshCw
                          size={15}
                          strokeWidth={1.9}
                          className={isBusy ? 'spin' : undefined}
                          aria-hidden="true"
                        />
                      </IconButton>
                      <IconButton label={t('reading.remove')} onClick={() => void removeFeed(feed)}>
                        <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
