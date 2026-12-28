import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyBackupImport,
  createBackup,
  importBackupText,
  resetAllData,
} from '@/features/backup/backup-io'
import {
  BACKUP_APP,
  BACKUP_SCHEMA,
  bytesToBase64,
  validateBackup,
  validateBackupText,
} from '@/features/backup/backup-schema'
import {
  COMPANION_KEY,
  defaultCompanion,
  normalizeCompanion,
} from '@/features/companion/companion-store'
import { defaultLayout } from '@/features/layout/grid-engine'
import { LAYOUT_KEY, normalizeLayout } from '@/features/layout/layout-store'
import { defaultLinks, LINKS_KEY, normalizeLinks } from '@/features/links/links-store'
import { NOTES_KEY, normalizeNotes } from '@/features/notes/notes-store'
import { FEEDS_KEY, normalizeFeeds } from '@/features/reading/feeds-store'
import { defaultSettings, normalizeSettings, SETTINGS_KEY } from '@/features/settings/settings'
import { readRaw, writeStored } from '@/lib/storage'

const TODAY = '2026-12-26'

function makeValidBackup(overrides: Record<string, unknown> = {}) {
  return {
    app: BACKUP_APP,
    schema: BACKUP_SCHEMA,
    exportedAt: '2026-12-26T12:00:00.000Z',
    data: {
      settings: {
        ...defaultSettings('en'),
        language: 'fa',
        userName: 'Sara',
        appearance: {
          theme: 'dark',
          palette: 'dusk',
          wallpaperId: 'custom',
          dim: 'deep',
          pattern: false,
        },
        companion: { name: 'Coco', kind: 'cockatiel' },
      },
      layout: defaultLayout(),
      links: {
        version: 1,
        items: [
          { id: 'a', title: 'Example', url: 'https://example.com/' },
          { id: 'b', title: 'Bad', url: 'javascript:alert(1)' },
        ],
      },
      feeds: {
        version: 1,
        items: [
          {
            id: 'f1',
            url: 'https://example.com/feed.xml',
            origin: 'https://example.com',
            title: 'Example feed',
            addedAt: '2026-12-20T00:00:00.000Z',
          },
        ],
      },
      companion: {
        version: 1,
        adoptedAt: '2026-12-20',
        moodHistory: { '2026-12-25': 4, '2026-12-26': 5, bad: 3 },
        pets: 9,
      },
      notes: {
        version: 1,
        activeTab: 'todos',
        note: 'Remember this',
        todos: [{ id: 't1', text: 'Buy milk', done: false }],
      },
      wallpaper: {
        mime: 'image/webp',
        dataBase64: bytesToBase64(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])),
        width: 2560,
        height: 1440,
      },
      ...overrides,
    },
  }
}

describe('backup validation', () => {
  it('accepts a valid backup and normalizes its contents', async () => {
    const result = validateBackup(makeValidBackup(), TODAY)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.summary).toEqual({
      shortcuts: 1,
      feeds: 1,
      moodDays: 2,
      todos: 1,
      hasNote: true,
      visibleWidgets: 9,
      hasWallpaper: true,
    })
    expect(result.data.settings.appearance.theme).toBe('dark')
    expect(result.data.settings.appearance.wallpaperId).toBe('custom')
    expect(result.data.settings.companion).toEqual({ name: 'Coco', kind: 'cockatiel' })
    expect(result.data.links.items).toHaveLength(1)
    expect(result.data.feeds.items[0]?.origin).toBe('https://example.com')
    expect(result.data.companion.moodHistory).toEqual({ '2026-12-25': 4, '2026-12-26': 5 })
    expect(result.data.notes).toEqual({
      version: 1,
      activeTab: 'todos',
      note: 'Remember this',
      todos: [{ id: 't1', text: 'Buy milk', done: false }],
    })
    expect(result.wallpaperBlob).not.toBeNull()
    expect(result.wallpaperBlob?.type).toBe('image/webp')
    expect(result.wallpaperBlob?.size).toBe(8)
  })

  it('accepts older backups without a notes slice and rejects malformed notes', () => {
    const oldBackup = makeValidBackup()
    delete (oldBackup.data as Record<string, unknown>).notes
    const result = validateBackup(oldBackup, TODAY)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.notes).toEqual({
      version: 1,
      activeTab: 'notes',
      note: '',
      todos: [],
    })
    expect(result.summary.todos).toBe(0)
    expect(result.summary.hasNote).toBe(false)

    const badNotes = makeValidBackup({ notes: 'not a notes object' })
    expect(validateBackup(badNotes, TODAY)).toEqual({ ok: false, errors: ['invalidData'] })
  })

  it('downgrades custom wallpaper when the backup has none', () => {
    const result = validateBackup(makeValidBackup({ wallpaper: null }), TODAY)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.settings.appearance.wallpaperId).toBe('ambient')
    expect(result.summary.hasWallpaper).toBe(false)
    expect(result.wallpaperBlob).toBeNull()
  })

  it('rejects wrong app, schema and malformed top-level data', () => {
    expect(validateBackup({ ...makeValidBackup(), app: 'other' }, TODAY)).toEqual({
      ok: false,
      errors: ['wrongApp'],
    })
    expect(validateBackup({ ...makeValidBackup(), schema: 2 }, TODAY)).toEqual({
      ok: false,
      errors: ['unsupportedSchema'],
    })
    expect(validateBackup(null, TODAY)).toEqual({ ok: false, errors: ['invalidData'] })
    expect(validateBackup({ app: BACKUP_APP, schema: 1, data: {} }, TODAY)).toEqual({
      ok: false,
      errors: ['invalidData'],
    })
    expect(validateBackupText('not json', TODAY)).toEqual({
      ok: false,
      errors: ['invalidJson'],
    })
  })

  it('rejects missing slices and malformed list fields', () => {
    const backup = makeValidBackup()
    const missing = { ...backup, data: { ...backup.data, links: undefined } }
    expect(validateBackup(missing, TODAY)).toEqual({ ok: false, errors: ['invalidData'] })
    const badItems = { ...backup, data: { ...backup.data, links: { items: 'nope' } } }
    expect(validateBackup(badItems, TODAY)).toEqual({ ok: false, errors: ['invalidData'] })
    const badLayout = { ...backup, data: { ...backup.data, layout: { widgets: 'nope' } } }
    expect(validateBackup(badLayout, TODAY)).toEqual({ ok: false, errors: ['invalidData'] })
  })

  it('validates wallpaper metadata, size and base64', () => {
    const gif = makeValidBackup({
      wallpaper: { mime: 'image/gif', dataBase64: 'AAAA', width: 10, height: 10 },
    })
    expect(validateBackup(gif, TODAY)).toEqual({ ok: false, errors: ['invalidWallpaper'] })
    const hugeDims = makeValidBackup({
      wallpaper: { mime: 'image/webp', dataBase64: 'AAAA', width: 99999, height: 10 },
    })
    expect(validateBackup(hugeDims, TODAY)).toEqual({ ok: false, errors: ['invalidWallpaper'] })
    const badBase64 = makeValidBackup({
      wallpaper: { mime: 'image/webp', dataBase64: '!!!!', width: 10, height: 10 },
    })
    expect(validateBackup(badBase64, TODAY)).toEqual({ ok: false, errors: ['badBase64'] })
    const big = 'A'.repeat(6 * 1024 * 1024)
    const tooBig = makeValidBackup({
      wallpaper: { mime: 'image/webp', dataBase64: big, width: 10, height: 10 },
    })
    expect(validateBackup(tooBig, TODAY)).toEqual({ ok: false, errors: ['wallpaperTooLarge'] })
  })
})

describe('backup IO in preview storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips settings, layout, links, feeds, companion and notes', async () => {
    const settings = {
      ...defaultSettings('fa'),
      userName: 'سارا',
      language: 'fa' as const,
      companion: { name: 'Coco', kind: 'cockatiel' as const },
    }
    const links = {
      version: 1 as const,
      items: [{ id: 'x', title: 'Example', url: 'https://example.com/' }],
    }
    await writeStored(SETTINGS_KEY, settings)
    await writeStored(LINKS_KEY, links)
    await writeStored(COMPANION_KEY, { ...defaultCompanion('2026-12-20'), pets: 4 })
    await writeStored(NOTES_KEY, {
      version: 1,
      activeTab: 'todos',
      note: 'Keep me',
      todos: [{ id: 't1', text: 'Buy milk', done: true }],
    })

    const backup = await createBackup(new Date('2026-12-26T10:00:00Z'))
    expect(backup.app).toBe('raha')
    expect(backup.data.settings.userName).toBe('سارا')
    expect(backup.data.links.items).toHaveLength(1)
    expect(backup.data.companion.pets).toBe(4)
    expect(backup.data.notes.note).toBe('Keep me')
    expect(backup.data.notes.todos).toHaveLength(1)
    expect(backup.data.wallpaper).toBeNull()

    await writeStored(SETTINGS_KEY, defaultSettings('en'))
    await writeStored(LINKS_KEY, defaultLinks())
    await writeStored(NOTES_KEY, { version: 1, activeTab: 'notes', note: '', todos: [] })
    const imported = importBackupText(JSON.stringify(backup), new Date('2026-12-26T10:00:00Z'))
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    await applyBackupImport(imported.data, imported.wallpaperBlob)

    const restoredSettings = normalizeSettings(await readRaw(SETTINGS_KEY))
    expect(restoredSettings.language).toBe('fa')
    expect(restoredSettings.companion.kind).toBe('cockatiel')
    expect(normalizeLinks(await readRaw(LINKS_KEY)).items).toHaveLength(1)
    expect(normalizeLayout(await readRaw(LAYOUT_KEY)).widgets.clock.visible).toBe(true)
    expect(normalizeFeeds(await readRaw(FEEDS_KEY)).items).toEqual([])
    expect(normalizeCompanion(await readRaw(COMPANION_KEY), TODAY).pets).toBe(4)
    expect(normalizeNotes(await readRaw(NOTES_KEY))).toEqual({
      version: 1,
      activeTab: 'todos',
      note: 'Keep me',
      todos: [{ id: 't1', text: 'Buy milk', done: true }],
    })
  })

  it('resetAllData removes every Raha storage key', async () => {
    await writeStored(SETTINGS_KEY, defaultSettings('en'))
    await writeStored('raha.cache.weather', { anything: true })
    expect(await readRaw(SETTINGS_KEY)).toBeTruthy()
    await resetAllData()
    expect(await readRaw(SETTINGS_KEY)).toBeUndefined()
    expect(await readRaw('raha.cache.weather')).toBeUndefined()
    expect(localStorage.length).toBe(0)
  })
})
