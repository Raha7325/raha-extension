import { putStoredWallpaper } from '@/lib/idb'

export const MAX_WALLPAPER_UPLOAD_BYTES = 12 * 1024 * 1024
export const MAX_WALLPAPER_EDGE = 2560
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']

export type WallpaperUploadError = 'type' | 'size' | 'decode' | 'storage'

export type WallpaperUploadResult =
  { ok: true; width: number; height: number } | { ok: false; error: WallpaperUploadError }

export interface ProcessedImage {
  blob: Blob
  width: number
  height: number
}

export type ProcessImageResult =
  { ok: true; image: ProcessedImage } | { ok: false; error: 'type' | 'size' | 'decode' }

export function validateImageFileBasic(file: {
  type: string
  size: number
}): 'type' | 'size' | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'type'
  if (file.size > MAX_WALLPAPER_UPLOAD_BYTES) return 'size'
  return null
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality)
    } catch {
      resolve(null)
    }
  })
}

export async function processImageFile(file: Blob): Promise<ProcessImageResult> {
  const basic = validateImageFileBasic({ type: file.type, size: file.size })
  if (basic) return { ok: false, error: basic }
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    return { ok: false, error: 'decode' }
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return { ok: false, error: 'decode' }
  }
  try {
    if (bitmap.width < 1 || bitmap.height < 1) return { ok: false, error: 'decode' }
    const scale = Math.min(1, MAX_WALLPAPER_EDGE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return { ok: false, error: 'decode' }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)
    const webp = await canvasToBlob(canvas, 'image/webp', 0.86)
    const blob = webp ?? (await canvasToBlob(canvas, 'image/jpeg', 0.86))
    if (!blob) return { ok: false, error: 'decode' }
    return { ok: true, image: { blob, width, height } }
  } finally {
    bitmap.close?.()
  }
}

export function notifyWallpaperChanged(): void {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent('raha:wallpaper'))
  } catch {
    // ignore
  }
}

export async function saveCustomWallpaperFile(file: Blob): Promise<WallpaperUploadResult> {
  const processed = await processImageFile(file)
  if (!processed.ok) return { ok: false, error: processed.error }
  try {
    await putStoredWallpaper(processed.image)
  } catch {
    return { ok: false, error: 'storage' }
  }
  notifyWallpaperChanged()
  return { ok: true, width: processed.image.width, height: processed.image.height }
}
