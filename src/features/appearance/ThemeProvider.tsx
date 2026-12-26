import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { useSettings } from '@/features/settings/SettingsProvider'
import { applyThemeToDocument, type ResolvedTheme } from './theme'

const ThemeContext = createContext<ResolvedTheme>('dark')

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const appearance = settings.appearance
  const [resolved, setResolved] = useState<ResolvedTheme>(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
      ? 'light'
      : 'dark',
  )

  useEffect(() => {
    const apply = () => {
      setResolved(applyThemeToDocument(appearance))
    }
    apply()
    if (appearance.theme !== 'auto' || typeof window.matchMedia !== 'function') return
    let query: MediaQueryList
    try {
      query = window.matchMedia('(prefers-color-scheme: light)')
    } catch {
      return
    }
    const listener = () => apply()
    query.addEventListener?.('change', listener)
    return () => query.removeEventListener?.('change', listener)
  }, [appearance])

  return <ThemeContext.Provider value={resolved}>{children}</ThemeContext.Provider>
}

export function useResolvedTheme(): ResolvedTheme {
  return useContext(ThemeContext)
}
