const DB_NAME = 'raha'
const DB_VERSION = 1
const STORE = 'wallpapers'
const CUSTOM_KEY = 'custom'

export interface StoredWallpaper {
  blob: Blob
  width: number
  height: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexedDB unavailable'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('indexedDB open failed'))
  })
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T> | null,
): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const store = tx.objectStore(STORE)
        const request = action(store)
        tx.oncomplete = () => {
          db.close()
          resolve(request ? request.result : undefined)
        }
        tx.onerror = () => {
          db.close()
          reject(tx.error ?? new Error('indexedDB transaction failed'))
        }
        tx.onabort = () => {
          db.close()
          reject(tx.error ?? new Error('indexedDB transaction aborted'))
        }
      }),
  )
}

export async function getStoredWallpaper(): Promise<StoredWallpaper | null> {
  try {
    const result = await runTransaction<StoredWallpaper>('readonly', (store) =>
      store.get(CUSTOM_KEY),
    )
    if (!result || !(result.blob instanceof Blob)) return null
    return {
      blob: result.blob,
      width: typeof result.width === 'number' ? result.width : 0,
      height: typeof result.height === 'number' ? result.height : 0,
    }
  } catch {
    return null
  }
}

export async function putStoredWallpaper(wallpaper: StoredWallpaper): Promise<void> {
  await runTransaction('readwrite', (store) => store.put(wallpaper, CUSTOM_KEY))
}

export async function deleteStoredWallpaper(): Promise<void> {
  try {
    await runTransaction('readwrite', (store) => store.delete(CUSTOM_KEY))
  } catch {
    // ignore: a missing database means there is nothing to delete
  }
}

export async function clearWallpaperDb(): Promise<void> {
  await deleteStoredWallpaper()
}
