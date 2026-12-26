export interface StorageAreaLike {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(keys: string[]): Promise<void>
}

export interface StorageChangeLike {
  oldValue?: unknown
  newValue?: unknown
}

export interface PermissionsLike {
  request(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>
  remove(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>
  contains(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>
}

export interface BookmarkNodeLike {
  id: string
  parentId?: string
  title?: string
  url?: string
  children?: BookmarkNodeLike[]
  folderType?: string
}

export interface BookmarkEventsLike {
  onCreated: { addListener(listener: (...args: unknown[]) => void): void }
  onRemoved: { addListener(listener: (...args: unknown[]) => void): void }
  onChanged: { addListener(listener: (...args: unknown[]) => void): void }
  onMoved: { addListener(listener: (...args: unknown[]) => void): void }
  onChildrenReordered?: { addListener(listener: (...args: unknown[]) => void): void }
  onImportEnded?: { addListener(listener: (...args: unknown[]) => void): void }
}

export interface ChromeLike {
  storage?: {
    local?: StorageAreaLike
    onChanged?: {
      addListener(
        listener: (changes: Record<string, StorageChangeLike>, areaName: string) => void,
      ): void
      removeListener?(
        listener: (changes: Record<string, StorageChangeLike>, areaName: string) => void,
      ): void
    }
  }
  runtime?: {
    id?: string
    getURL(path: string): string
  }
  permissions?: PermissionsLike
  bookmarks?: {
    getTree(): Promise<BookmarkNodeLike[]>
  } & Partial<BookmarkEventsLike>
}

export function getChrome(): ChromeLike | undefined {
  const candidate = (globalThis as { chrome?: ChromeLike }).chrome
  return candidate && typeof candidate === 'object' ? candidate : undefined
}

export function isExtension(): boolean {
  const chrome = getChrome()
  return Boolean(chrome?.storage?.local && chrome?.runtime?.id)
}
