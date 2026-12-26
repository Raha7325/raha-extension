import { createContext, type ReactNode, useCallback, useContext, useMemo } from 'react'
import { useStorageSlice } from '@/lib/storage'
import { normalizeSettings, SETTINGS_KEY, type Settings } from './settings'

export interface SettingsContextValue {
  settings: Settings
  update: (next: Settings | ((previous: Settings) => Settings)) => void
  ready: boolean
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({
  initial,
  children,
}: {
  initial?: Settings
  children: ReactNode
}) {
  const { value, setValue, ready } = useStorageSlice(SETTINGS_KEY, normalizeSettings, initial)
  const update = useCallback(
    (next: Settings | ((previous: Settings) => Settings)) => setValue(next),
    [setValue],
  )
  const contextValue = useMemo<SettingsContextValue>(
    () => ({ settings: value, update, ready }),
    [value, update, ready],
  )
  return <SettingsContext.Provider value={contextValue}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside SettingsProvider')
  return value
}
