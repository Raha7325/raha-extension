import { useCallback, useEffect, useRef, useState } from 'react'
import { type ChromeLike, getChrome, isExtension } from './browser'

export const STORAGE_PREFIX = 'raha.'
const PREVIEW_PREFIX = 'raha.preview.'
const previewMemory = new Map<string, string>()

function previewGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(PREVIEW_PREFIX + key)
  } catch {
    return previewMemory.get(key) ?? null
  }
}

function previewSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(PREVIEW_PREFIX + key, value)
  } catch {
    previewMemory.set(key, value)
  }
}

function previewRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(PREVIEW_PREFIX + key)
  } catch {
    previewMemory.delete(key)
  }
}

function previewKeys(): string[] {
  const keys: string[] = []
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const storageKey = window.localStorage.key(i)
      if (storageKey?.startsWith(PREVIEW_PREFIX)) {
        keys.push(storageKey.slice(PREVIEW_PREFIX.length))
      }
    }
  } catch {
    for (const key of previewMemory.keys()) keys.push(key)
  }
  return keys
}

function previewEventName(key: string): string {
  return `raha-storage:${key}`
}

function previewNotify(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(previewEventName(key), { detail: value }))
  } catch {
    // ignore
  }
}

function chromeOrThrow(): ChromeLike {
  const chrome = getChrome()
  if (!chrome?.storage?.local) throw new Error('chrome.storage.local is unavailable')
  return chrome
}

export async function readRaw(key: string): Promise<unknown> {
  if (isExtension()) {
    try {
      const result = await chromeOrThrow().storage?.local?.get(key)
      return result?.[key]
    } catch {
      return undefined
    }
  }
  const raw = previewGetItem(key)
  if (raw === null) return undefined
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

export async function readStored<T>(key: string, normalize: (raw: unknown) => T): Promise<T> {
  return normalize(await readRaw(key))
}

export async function writeStored<T>(key: string, value: T): Promise<void> {
  if (isExtension()) {
    try {
      await chromeOrThrow().storage?.local?.set({ [key]: value })
    } catch {
      // Storage quota or transient failure; the in-memory state stays usable.
    }
    return
  }
  previewSetItem(key, JSON.stringify(value))
  previewNotify(key, value)
}

export async function removeStored(keys: string | string[]): Promise<void> {
  const list = Array.isArray(keys) ? keys : [keys]
  if (isExtension()) {
    try {
      await chromeOrThrow().storage?.local?.remove(list)
    } catch {
      // ignore
    }
  } else {
    for (const key of list) {
      previewRemoveItem(key)
      previewNotify(key, undefined)
    }
  }
}

export async function readAllRaha(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  if (isExtension()) {
    try {
      const chrome = chromeOrThrow()
      const everything = (await chrome.storage?.local?.get(null)) ?? {}
      for (const [key, value] of Object.entries(everything)) {
        if (key.startsWith(STORAGE_PREFIX)) out[key] = value
      }
    } catch {
      return out
    }
    return out
  }
  for (const key of previewKeys()) {
    if (!key.startsWith(STORAGE_PREFIX)) continue
    const raw = previewGetItem(key)
    if (raw === null) continue
    try {
      out[key] = JSON.parse(raw) as unknown
    } catch {
      // skip invalid preview entries
    }
  }
  return out
}

export async function clearAllRaha(): Promise<void> {
  await removeStored(Object.keys(await readAllRaha()))
}

export function subscribeStorage(key: string, listener: (raw: unknown) => void): () => void {
  if (isExtension()) {
    const onChanged = getChrome()?.storage?.onChanged
    if (!onChanged) return () => undefined
    const handler = (
      changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return
      const change = changes[key]
      if (change && 'newValue' in change) listener(change.newValue)
    }
    onChanged.addListener(handler)
    return () => onChanged.removeListener?.(handler)
  }

  const onCustom = (event: Event) => {
    listener((event as CustomEvent<unknown>).detail)
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREVIEW_PREFIX + key) return
    if (event.newValue === null) {
      listener(undefined)
      return
    }
    try {
      listener(JSON.parse(event.newValue) as unknown)
    } catch {
      listener(undefined)
    }
  }
  window.addEventListener(previewEventName(key), onCustom)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(previewEventName(key), onCustom)
    window.removeEventListener('storage', onStorage)
  }
}

export interface StorageSlice<T> {
  value: T
  setValue: (next: T | ((previous: T) => T)) => void
  ready: boolean
}

export function useStorageSlice<T>(
  key: string,
  normalize: (raw: unknown) => T,
  providedInitial?: T,
): StorageSlice<T> {
  const normalizeRef = useRef(normalize)
  normalizeRef.current = normalize
  const [value, setValueState] = useState<T>(() => providedInitial ?? normalize(undefined))
  const valueRef = useRef(value)
  valueRef.current = value
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    setReady(false)
    void readRaw(key).then((raw) => {
      if (!alive) return
      const next = normalizeRef.current(raw)
      valueRef.current = next
      setValueState(next)
      setReady(true)
    })
    const unsubscribe = subscribeStorage(key, (incoming) => {
      const next = normalizeRef.current(incoming)
      valueRef.current = next
      setValueState(next)
    })
    return () => {
      alive = false
      unsubscribe()
    }
  }, [key])

  const setValue = useCallback(
    (next: T | ((previous: T) => T)) => {
      const previous = valueRef.current
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(previous) : next
      if (Object.is(resolved, previous)) return
      valueRef.current = resolved
      setValueState(resolved)
      void writeStored(key, resolved)
    },
    [key],
  )

  return { value, setValue, ready }
}
