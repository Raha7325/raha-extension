import { getChrome, isExtension } from './browser'

function permissionsApi() {
  if (!isExtension()) return null
  return getChrome()?.permissions ?? null
}

export function hasPermissionsApi(): boolean {
  return permissionsApi() !== null
}

export async function requestOptionalPermission(permission: string): Promise<boolean> {
  const api = permissionsApi()
  if (!api) return true
  try {
    return await api.request({ permissions: [permission] })
  } catch {
    return false
  }
}

export async function removePermission(permission: string): Promise<void> {
  const api = permissionsApi()
  if (!api) return
  try {
    await api.remove({ permissions: [permission] })
  } catch {
    // ignore
  }
}

export async function containsPermission(permission: string): Promise<boolean> {
  const api = permissionsApi()
  if (!api) return true
  try {
    return await api.contains({ permissions: [permission] })
  } catch {
    return false
  }
}

export async function requestOriginAccess(origin: string): Promise<boolean> {
  const api = permissionsApi()
  if (!api) return true
  try {
    return await api.request({ origins: [`${origin}/*`] })
  } catch {
    return false
  }
}

export async function removeOriginAccess(origin: string): Promise<void> {
  const api = permissionsApi()
  if (!api) return
  try {
    await api.remove({ origins: [`${origin}/*`] })
  } catch {
    // ignore
  }
}

export async function containsOriginAccess(origin: string): Promise<boolean> {
  const api = permissionsApi()
  if (!api) return true
  try {
    return await api.contains({ origins: [`${origin}/*`] })
  } catch {
    return false
  }
}
