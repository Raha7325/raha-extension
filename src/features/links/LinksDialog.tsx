import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SwitchRow } from '@/components/ui/Switch'
import { useSettings } from '@/features/settings/SettingsProvider'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { containsPermission, removePermission, requestOptionalPermission } from '@/lib/permissions'
import { useStorageSlice } from '@/lib/storage'
import { displayHost, normalizeHttpUrl, uid } from '@/lib/url'
import { LinkIcon } from './LinkIcon'
import { LINKS_KEY, MAX_MANUAL_LINKS, normalizeLinks, type Shortcut } from './links-store'

interface DraftRow {
  key: string
  id: string
  title: string
  url: string
}

interface RowErrors {
  title?: MessageKey
  url?: MessageKey
}

export function LinksDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const linksSlice = useStorageSlice(LINKS_KEY, normalizeLinks)
  const [draft, setDraft] = useState<DraftRow[]>([])
  const [errors, setErrors] = useState<Record<string, RowErrors>>({})
  const [bookmarkNotice, setBookmarkNotice] = useState<'denied' | 'revoked' | null>(null)
  const [formError, setFormError] = useState<MessageKey | null>(null)

  useEffect(() => {
    if (!open) return
    setDraft(
      linksSlice.value.items.map((item) => ({
        key: item.id,
        id: item.id,
        title: item.title,
        url: item.url,
      })),
    )
    setErrors({})
    setFormError(null)
    setBookmarkNotice(null)
    if (settings.links.showBookmarks) {
      let alive = true
      void containsPermission('bookmarks').then((ok) => {
        if (!alive || ok) return
        update((previous) => ({
          ...previous,
          links: { ...previous.links, showBookmarks: false },
        }))
        setBookmarkNotice('revoked')
      })
      return () => {
        alive = false
      }
    }
  }, [open])

  const updateRow = (key: string, field: 'title' | 'url', value: string) => {
    setDraft((rows) => rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)))
    setErrors((current) => {
      if (!current[key]) return current
      const nextRow = { ...current[key] }
      delete nextRow[field]
      return { ...current, [key]: nextRow }
    })
    setFormError(null)
  }

  const moveRow = (index: number, delta: number) => {
    setDraft((rows) => {
      const target = index + delta
      if (target < 0 || target >= rows.length) return rows
      const next = [...rows]
      const current = next[index]
      const swap = next[target]
      if (!current || !swap) return rows
      next[index] = swap
      next[target] = current
      return next
    })
  }

  const removeRow = (key: string) => {
    setDraft((rows) => rows.filter((row) => row.key !== key))
    setFormError(null)
  }

  const addRow = () => {
    if (draft.length >= MAX_MANUAL_LINKS) {
      setFormError('links.maxManual')
      return
    }
    setDraft((rows) => [...rows, { key: uid('row_'), id: '', title: '', url: '' }])
    setFormError(null)
  }

  const save = () => {
    const next: Shortcut[] = []
    const nextErrors: Record<string, RowErrors> = {}
    const seenUrls = new Set<string>()
    let firstError: MessageKey | null = null

    for (const row of draft) {
      const urlInput = row.url.trim()
      const titleInput = row.title.trim()
      if (!urlInput && !titleInput) continue
      const rowError: RowErrors = {}
      if (titleInput.length > 80) {
        rowError.title = 'links.titleTooLong'
        firstError ??= 'links.titleTooLong'
      }
      const normalized = normalizeHttpUrl(urlInput)
      if (!normalized) {
        rowError.url = 'links.invalidUrl'
        firstError ??= 'links.invalidUrl'
      } else if (seenUrls.has(normalized)) {
        rowError.url = 'links.duplicateUrl'
        firstError ??= 'links.duplicateUrl'
      }
      if (Object.keys(rowError).length > 0 || !normalized) {
        nextErrors[row.key] = rowError
        continue
      }
      seenUrls.add(normalized)
      next.push({
        id: row.id || uid('link_'),
        title: titleInput || displayHost(normalized),
        url: normalized,
      })
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormError(firstError)
      return
    }
    linksSlice.setValue({ version: 1, items: next.slice(0, MAX_MANUAL_LINKS) })
    onClose()
  }

  const handleBookmarksToggle = async (next: boolean) => {
    setFormError(null)
    if (!next) {
      update((previous) => ({
        ...previous,
        links: { ...previous.links, showBookmarks: false },
      }))
      setBookmarkNotice(null)
      await removePermission('bookmarks')
      return
    }
    setBookmarkNotice(null)
    const granted = await requestOptionalPermission('bookmarks')
    if (granted) {
      update((previous) => ({
        ...previous,
        links: { ...previous.links, showBookmarks: true },
      }))
    } else {
      setBookmarkNotice('denied')
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('links.dialogTitle')}
      size="lg"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={save}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="form-stack">
        <div className="edit-list">
          {draft.map((row, index) => {
            const previewUrl = normalizeHttpUrl(row.url)
            const rowError = errors[row.key]
            return (
              <div className="link-edit-row" key={row.key}>
                <span className="link-edit-preview" aria-hidden="true">
                  {previewUrl ? (
                    <LinkIcon url={previewUrl} title={row.title} />
                  ) : (
                    <span className="link-letter">+</span>
                  )}
                </span>
                <div className="field">
                  <input
                    className="input"
                    value={row.title}
                    onChange={(event) => updateRow(row.key, 'title', event.target.value)}
                    placeholder={t('links.titlePlaceholder')}
                    aria-label={`${t('links.titleLabel')} ${index + 1}`}
                    aria-invalid={rowError?.title ? true : undefined}
                    autoComplete="off"
                  />
                  {rowError?.title ? (
                    <span className="field-error">{t(rowError.title)}</span>
                  ) : null}
                </div>
                <div className="field">
                  <input
                    className="input ltr"
                    value={row.url}
                    onChange={(event) => updateRow(row.key, 'url', event.target.value)}
                    placeholder={t('links.urlPlaceholder')}
                    aria-label={`${t('links.urlLabel')} ${index + 1}`}
                    aria-invalid={rowError?.url ? true : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    dir="ltr"
                  />
                  {rowError?.url ? <span className="field-error">{t(rowError.url)}</span> : null}
                </div>
                <div className="row-actions">
                  <IconButton
                    label={t('links.moveUp')}
                    disabled={index === 0}
                    onClick={() => moveRow(index, -1)}
                  >
                    <ArrowUp size={15} strokeWidth={1.9} aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={t('links.moveDown')}
                    disabled={index === draft.length - 1}
                    onClick={() => moveRow(index, 1)}
                  >
                    <ArrowDown size={15} strokeWidth={1.9} aria-hidden="true" />
                  </IconButton>
                  <IconButton label={t('links.remove')} onClick={() => removeRow(row.key)}>
                    <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                  </IconButton>
                </div>
              </div>
            )
          })}
        </div>

        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={addRow}
            disabled={draft.length >= MAX_MANUAL_LINKS}
          >
            <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
            {t('links.add')}
          </Button>
          <p className="hint" style={{ marginTop: 6 }}>
            {t('links.maxManual')}
          </p>
          {formError ? (
            <p className="field-error" role="status" style={{ marginTop: 6 }}>
              {t(formError)}
            </p>
          ) : null}
        </div>

        <div className="dialog-section">
          <h3 className="dialog-section-title">{t('links.bookmarksSection')}</h3>
          <SwitchRow
            label={t('links.bookmarksToggle')}
            description={t('links.bookmarksNote')}
            checked={settings.links.showBookmarks}
            onChange={(next) => {
              void handleBookmarksToggle(next)
            }}
          />
          {bookmarkNotice ? (
            <p className="dialog-error" role="status">
              {t(bookmarkNotice === 'denied' ? 'links.bookmarksDenied' : 'links.bookmarksRevoked')}
            </p>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}
