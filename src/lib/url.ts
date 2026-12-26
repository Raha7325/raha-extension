const HOST_LIKE = /^(localhost|\d{1,3}(\.\d{1,3}){3}|([a-z0-9-]+\.)+[a-z]{2,})(:\d+)?([/?#]|$)/i
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i
const HTTP_SCHEME = /^https?:\/\//i

export function looksLikeHost(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !HTTP_SCHEME.test(trimmed)) return false
  const withoutScheme = HTTP_SCHEME.test(trimmed)
    ? trimmed.slice(trimmed.indexOf('://') + 3)
    : trimmed
  return HOST_LIKE.test(withoutScheme)
}

export function normalizeHttpUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return null

  let candidate: string
  if (HTTP_SCHEME.test(trimmed)) {
    candidate = trimmed
  } else if (HAS_SCHEME.test(trimmed)) {
    if (!HOST_LIKE.test(trimmed)) return null
    candidate = `https://${trimmed}`
  } else {
    candidate = `https://${trimmed}`
  }

  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname) return null
    return url.href
  } catch {
    return null
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

export function displayHost(url: string): string {
  return hostOf(url).replace(/^www\./i, '')
}

export function originOf(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return null
    return parsed.origin
  } catch {
    return null
  }
}

export function uid(prefix = ''): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return `${prefix}${c.randomUUID()}`
  return `${prefix}${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
}
