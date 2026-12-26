import { useEffect, useState } from 'react'
import { getStoredWallpaper } from '@/lib/idb'

export function useCustomWallpaperUrl(enabled: boolean): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) {
      setUrl(null)
      return
    }
    let alive = true
    let currentUrl: string | null = null
    const load = async () => {
      const stored = await getStoredWallpaper()
      if (!alive) return
      if (!stored) {
        if (currentUrl) URL.revokeObjectURL(currentUrl)
        currentUrl = null
        setUrl(null)
        return
      }
      const next = URL.createObjectURL(stored.blob)
      if (currentUrl) URL.revokeObjectURL(currentUrl)
      currentUrl = next
      setUrl(next)
    }
    void load()
    const onChange = () => {
      void load()
    }
    window.addEventListener('raha:wallpaper', onChange)
    return () => {
      alive = false
      window.removeEventListener('raha:wallpaper', onChange)
      if (currentUrl) URL.revokeObjectURL(currentUrl)
    }
  }, [enabled])

  return url
}
