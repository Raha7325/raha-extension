import { notifyWallpaperChanged } from '@/features/appearance/upload'
import { COMPANION_KEY, normalizeCompanion } from '@/features/companion/companion-store'
import { LAYOUT_KEY, normalizeLayout } from '@/features/layout/layout-store'
import { LINKS_KEY, normalizeLinks } from '@/features/links/links-store'
import { CURRENCIES_CACHE_KEY, MARKETS_CACHE_KEY } from '@/features/markets/frankfurter'
import { IRAN_MARKET_CACHE_KEY } from '@/features/markets/iran-market'
import { NETWORK_CACHE_KEY } from '@/features/network/network-api'
import { NOTES_KEY, normalizeNotes } from '@/features/notes/notes-store'
import { FEEDS_CACHE_KEY, FEEDS_KEY, normalizeFeeds } from '@/features/reading/feeds-store'
import { normalizeSettings, SETTINGS_KEY } from '@/features/settings/settings'
import { WEATHER_CACHE_KEY } from '@/features/weather/weather-api'
import {
  clearWallpaperDb,
  deleteStoredWallpaper,
  getStoredWallpaper,
  putStoredWallpaper,
} from '@/lib/idb'
import { clearAllRaha, readAllRaha, removeStored, writeStored } from '@/lib/storage'
import { systemTimeZone, todayKeyIn } from '@/lib/time'
import {
  ALLOWED_WALLPAPER_MIME,
  BACKUP_APP,
  BACKUP_SCHEMA,
  type BackupData,
  type BackupWallpaper,
  bytesToBase64,
  type ImportResult,
  MAX_BACKUP_WALLPAPER_BYTES,
  validateBackupText,
} from './backup-schema'
import { encodeWallpaperWithinBudget } from './wallpaper-encode'

export interface BackupFile {
  app: typeof BACKUP_APP
  schema: typeof BACKUP_SCHEMA
  exportedAt: string
  data: BackupData
}

export interface BackupOutcome {
  file: BackupFile
  wallpaperOmitted: boolean
}

export async function createBackup(now: Date = new Date()): Promise<BackupOutcome> {
  const all = await readAllRaha()
  const todayKey = todayKeyIn(systemTimeZone(), now)
  const settings = normalizeSettings(all[SETTINGS_KEY])
  const layout = normalizeLayout(all[LAYOUT_KEY])
  const links = normalizeLinks(all[LINKS_KEY])
  const feeds = normalizeFeeds(all[FEEDS_KEY])
  const companion = normalizeCompanion(all[COMPANION_KEY], todayKey)
  const notes = normalizeNotes(all[NOTES_KEY])

  let wallpaper: BackupWallpaper | null = null
  let wallpaperOmitted = false
  const stored = await getStoredWallpaper()
  if (stored) {
    let blob = stored.blob
    let width = stored.width
    let height = stored.height
    if (blob.size > MAX_BACKUP_WALLPAPER_BYTES) {
      const shrunk = await encodeWallpaperWithinBudget(blob, MAX_BACKUP_WALLPAPER_BYTES)
      if (shrunk) {
        blob = shrunk.blob
        width = shrunk.width
        height = shrunk.height
      }
    }
    const bytes = new Uint8Array(await blob.arrayBuffer())
    if (bytes.byteLength <= MAX_BACKUP_WALLPAPER_BYTES) {
      wallpaper = {
        mime: (ALLOWED_WALLPAPER_MIME as readonly string[]).includes(blob.type)
          ? blob.type
          : 'image/webp',
        dataBase64: bytesToBase64(bytes),
        width,
        height,
      }
    } else {
      wallpaperOmitted = true
    }
  }
  if (!wallpaper && settings.appearance.wallpaperId === 'custom') {
    settings.appearance.wallpaperId = 'ambient'
  }

  return {
    file: {
      app: BACKUP_APP,
      schema: BACKUP_SCHEMA,
      exportedAt: now.toISOString(),
      data: { settings, layout, links, feeds, companion, notes, wallpaper },
    },
    wallpaperOmitted,
  }
}

export async function downloadBackup(): Promise<BackupOutcome> {
  const outcome = await createBackup()
  const blob = new Blob([JSON.stringify(outcome.file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `raha-backup-${outcome.file.exportedAt.slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5_000)
  }
  return outcome
}

export function importBackupText(text: string, now: Date = new Date()): ImportResult {
  return validateBackupText(text, todayKeyIn(systemTimeZone(), now))
}

export async function clearOnlineCaches(): Promise<void> {
  await removeStored([
    WEATHER_CACHE_KEY,
    MARKETS_CACHE_KEY,
    IRAN_MARKET_CACHE_KEY,
    CURRENCIES_CACHE_KEY,
    FEEDS_CACHE_KEY,
    NETWORK_CACHE_KEY,
  ])
}

export async function applyBackupImport(
  data: BackupData,
  wallpaperBlob: Blob | null,
): Promise<void> {
  await writeStored(SETTINGS_KEY, data.settings)
  await writeStored(LAYOUT_KEY, data.layout)
  await writeStored(LINKS_KEY, data.links)
  await writeStored(FEEDS_KEY, data.feeds)
  await writeStored(COMPANION_KEY, data.companion)
  await writeStored(NOTES_KEY, data.notes)
  if (data.wallpaper && wallpaperBlob) {
    await putStoredWallpaper({
      blob: wallpaperBlob,
      width: data.wallpaper.width,
      height: data.wallpaper.height,
    })
  } else {
    await deleteStoredWallpaper()
  }
  notifyWallpaperChanged()
  await clearOnlineCaches()
}

export async function resetAllData(): Promise<void> {
  await clearAllRaha()
  await clearWallpaperDb()
  notifyWallpaperChanged()
}
