import { describe, expect, it, vi } from 'vitest'
import { MAX_WALLPAPER_EDGE } from '@/features/appearance/upload'
import {
  BACKUP_ENCODE_STEPS,
  encodeWallpaperWithinBudget,
  type WallpaperDecoder,
  type WallpaperEncoder,
} from '@/features/backup/wallpaper-encode'

const BUDGET = 4000

function fakeBitmap(width: number, height: number): ImageBitmap {
  return { width, height, close: vi.fn() }
}

function decoderFor(bitmap: ImageBitmap | null): WallpaperDecoder {
  return vi.fn(async () => bitmap)
}

function sizedBlob(size: number): Blob {
  return new Blob([new Uint8Array(size)])
}

describe('encodeWallpaperWithinBudget', () => {
  it('keeps the original size when the first step already fits', async () => {
    const bitmap = fakeBitmap(2560, 1440)
    const encode: WallpaperEncoder = vi.fn(async (_b, _w, _h, _type, quality) =>
      sizedBlob(Math.round(4200 * quality)),
    )
    const result = await encodeWallpaperWithinBudget(
      sizedBlob(5000),
      BUDGET,
      decoderFor(bitmap),
      encode,
    )
    expect(result?.blob.size).toBe(Math.round(4200 * 0.82))
    expect(result?.width).toBe(2560)
    expect(result?.height).toBe(1440)
    expect(encode).toHaveBeenCalledTimes(1)
    expect(encode).toHaveBeenCalledWith(bitmap, 2560, 1440, 'image/webp', 0.82)
    expect(bitmap.close).toHaveBeenCalled()
  })

  it('drops quality before scaling and reports the scaled dimensions', async () => {
    const bitmap = fakeBitmap(2000, 1000)
    const encode: WallpaperEncoder = vi.fn(async (b, w, h, _type, quality) =>
      sizedBlob(Math.round((9000 * quality * w * h) / (b.width * b.height))),
    )
    const result = await encodeWallpaperWithinBudget(
      sizedBlob(9000),
      BUDGET,
      decoderFor(bitmap),
      encode,
    )
    const fitting = BACKUP_ENCODE_STEPS.find((step) => {
      const scale = Math.min(1, step.scale)
      const w = Math.round(2000 * scale)
      const h = Math.round(1000 * scale)
      return Math.round((9000 * step.quality * w * h) / (2000 * 1000)) <= BUDGET
    })
    expect(fitting).toBeDefined()
    if (!fitting) return
    expect(result?.width).toBe(Math.round(2000 * Math.min(1, fitting.scale)))
    expect(result?.height).toBe(Math.round(1000 * Math.min(1, fitting.scale)))
    expect(result?.blob.size).toBeLessThanOrEqual(BUDGET)
    expect(encode).toHaveBeenCalledTimes(BACKUP_ENCODE_STEPS.indexOf(fitting) + 1)
  })

  it('clamps the long edge to the wallpaper size limit', async () => {
    const bitmap = fakeBitmap(4000, 2000)
    const encode: WallpaperEncoder = vi.fn(async () => sizedBlob(10))
    await encodeWallpaperWithinBudget(sizedBlob(5000), BUDGET, decoderFor(bitmap), encode)
    const firstCall = vi.mocked(encode).mock.calls[0]
    expect(firstCall?.[1]).toBe(MAX_WALLPAPER_EDGE)
    expect(firstCall?.[2]).toBe(Math.round((2000 * MAX_WALLPAPER_EDGE) / 4000))
  })

  it('falls back to JPEG when WebP encoding fails', async () => {
    const bitmap = fakeBitmap(2560, 1440)
    const encode: WallpaperEncoder = vi.fn(async (_b, _w, _h, type) =>
      type === 'image/webp' ? null : new Blob([new Uint8Array(100)], { type }),
    )
    const result = await encodeWallpaperWithinBudget(
      sizedBlob(5000),
      BUDGET,
      decoderFor(bitmap),
      encode,
    )
    expect(result?.blob.type).toBe('image/jpeg')
    expect(encode).toHaveBeenNthCalledWith(2, bitmap, 2560, 1440, 'image/jpeg', 0.82)
  })

  it('returns null when no step fits or every blob is empty', async () => {
    const bitmap = fakeBitmap(2560, 1440)
    const tooBig: WallpaperEncoder = vi.fn(async () => sizedBlob(BUDGET + 1))
    expect(
      await encodeWallpaperWithinBudget(sizedBlob(9000), BUDGET, decoderFor(bitmap), tooBig),
    ).toBeNull()
    expect(tooBig).toHaveBeenCalledTimes(BACKUP_ENCODE_STEPS.length)

    const empty: WallpaperEncoder = vi.fn(async () => sizedBlob(0))
    expect(
      await encodeWallpaperWithinBudget(sizedBlob(9000), BUDGET, decoderFor(bitmap), empty),
    ).toBeNull()
  })

  it('returns null when the bitmap cannot be decoded or has no size', async () => {
    const encode: WallpaperEncoder = vi.fn(async () => sizedBlob(10))
    expect(
      await encodeWallpaperWithinBudget(sizedBlob(5000), BUDGET, decoderFor(null), encode),
    ).toBeNull()
    expect(encode).not.toHaveBeenCalled()

    const zeroWidth = fakeBitmap(0, 100)
    expect(
      await encodeWallpaperWithinBudget(sizedBlob(5000), BUDGET, decoderFor(zeroWidth), encode),
    ).toBeNull()
    expect(encode).not.toHaveBeenCalled()
    expect(zeroWidth.close).toHaveBeenCalled()
  })
})
