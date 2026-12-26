import { Lock, Pencil, Plus } from 'lucide-react'
import { type CSSProperties, useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { containsPermission } from '@/lib/permissions'
import { useStorageSlice } from '@/lib/storage'
import { useBookmarkLinks } from './bookmarks'
import { LinkIcon } from './LinkIcon'
import { LinksDialog } from './LinksDialog'
import { LINKS_KEY, linkGridColumns, normalizeLinks } from './links-store'

export function LinksCard() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const linksSlice = useStorageSlice(LINKS_KEY, normalizeLinks)
  const [dialogOpen, setDialogOpen] = useState(false)
  const showBookmarks = settings.links.showBookmarks
  const bookmarks = useBookmarkLinks(showBookmarks)

  useEffect(() => {
    if (!showBookmarks) return
    let alive = true
    void containsPermission('bookmarks').then((ok) => {
      if (!alive || ok) return
      update((previous) => ({
        ...previous,
        links: { ...previous.links, showBookmarks: false },
      }))
    })
    return () => {
      alive = false
    }
  }, [showBookmarks, update])

  const manual = linksSlice.value.items
  const total = manual.length + bookmarks.length
  const gridStyle = { '--link-cols': linkGridColumns(total) } as CSSProperties

  return (
    <section className="glass-card widget-card links-card">
      <div className="widget-head">
        <h2 className="widget-title">{t('widget.links.title')}</h2>
        <button
          type="button"
          className="chip"
          onClick={() => setDialogOpen(true)}
          aria-label={t('links.edit')}
        >
          <Pencil size={12} strokeWidth={2} aria-hidden="true" />
          <span>{t('links.edit')}</span>
        </button>
      </div>

      {total === 0 ? (
        <div className="widget-empty">
          <p className="widget-empty-title">{t('links.emptyTitle')}</p>
          <p className="widget-empty-body">{t('links.emptyBody')}</p>
          <Button variant="primary" size="sm" onClick={() => setDialogOpen(true)}>
            <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
            {t('links.addFirst')}
          </Button>
        </div>
      ) : (
        <div className="links-scroll scroll-thin">
          <div className="link-grid" style={gridStyle}>
            {manual.map((item) => (
              <a
                key={item.id}
                className="link-tile-link"
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.title}
              >
                <span className="link-tile">
                  <LinkIcon url={item.url} title={item.title} />
                </span>
                <span className="link-tile-label">{item.title}</span>
              </a>
            ))}
            {manual.length > 0 && bookmarks.length > 0 ? (
              <div className="link-grid-divider" aria-hidden="true" />
            ) : null}
            {bookmarks.map((item) => (
              <a
                key={item.id}
                className="link-tile-link"
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.title}
              >
                <span className="link-tile">
                  <LinkIcon url={item.url} title={item.title} />
                </span>
                <span className="link-tile-label">{item.title}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {!showBookmarks ? (
        <p className="links-note">
          <Lock size={12} strokeWidth={1.9} aria-hidden="true" />
          <span>{t('links.bookmarksLocked')}</span>
        </p>
      ) : null}

      <LinksDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
