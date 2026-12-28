import { MAX_WALLPAPER_EDGE, type ProcessedImage } from '@/features/appearance/upload'

export interface WallpaperEncodeStep {
  quality: number
  scale: number
}

export const BACKUP_ENCODE_STEPS: readonly WallpaperEncodeStep[] = [
  { quality: 0.82, scale: 1 },
  { quality: 0.7, scale: 1 },
  { quality: 0.58, scale: 1 },
  { quality: 0.5, scale: 0.85 },
  { quality: 0.42, scale: 0.7 },
  { quality: 0.34, scale: 0.55 },
]

export type WallpaperDecoder = (source: Blob) => Promise<ImageBitmap | null>

export type WallpaperEncoder = (
  bitmap: ImageBitmap,
  width: number,
  height: number,
  type: string,
  quality: number,
) => Promise<Blob | null>

const decodeWithCreateImageBitmap: WallpaperDecoder = async (source) => {
  if (typeof createImageBitmap !== 'function') return null
  try {
    return await createImageBitmap(source)
  } catch {
    return null
  }
}

const encodeViaCanvas: WallpaperEncoder = async (bitmap, width, height, type, quality) => {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  return await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality)
    } catch {
      resolve(null)
    }
  })
}

export async function encodeWallpaperWithinBudget(
  source: Blob,
  maxBytes: number,
  decode: WallpaperDecoder = decodeWithCreateImageBitmap,
  encode: WallpaperEncoder = encodeViaCanvas,
): Promise<ProcessedImage | null> {
  const bitmap = await decode(source)
  if (!bitmap || bitmap.width < 1 || bitmap.height < 1) {
    bitmap?.close?.()
    return null
  }
  try {
    const edge = Math.max(bitmap.width, bitmap.height)
    for (const step of BACKUP_ENCODE_STEPS) {
      const scale = Math.min(1, step.scale, MAX_WALLPAPER_EDGE / edge)
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const blob =
        (await encode(bitmap, width, height, 'image/webp', step.quality)) ??
        (await encode(bitmap, width, height, 'image/jpeg', step.quality))
      if (blob && blob.size > 0 && blob.size <= maxBytes) {
        return { blob, width, height }
      }
    }
    return null
  } finally {
    bitmap.close?.()
  }
}
