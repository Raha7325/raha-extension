export type NetworkErrorKind = 'network' | 'timeout' | 'http' | 'parse'

export class NetworkError extends Error {
  readonly kind: NetworkErrorKind
  readonly status?: number

  constructor(kind: NetworkErrorKind, status?: number, message?: string) {
    super(message ?? `${kind}${status ? ` (${status})` : ''}`)
    this.name = 'NetworkError'
    this.kind = kind
    if (status !== undefined) this.status = status
  }
}

export class RequestAbortedError extends Error {
  constructor() {
    super('aborted')
    this.name = 'RequestAbortedError'
  }
}

export interface FetchOptions {
  timeoutMs?: number
  signal?: AbortSignal
}

export async function fetchText(url: string, options: FetchOptions = {}): Promise<string> {
  if (!/^https:\/\//i.test(url)) throw new NetworkError('network', undefined, 'https required')
  if (options.signal?.aborted) throw new RequestAbortedError()
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, options.timeoutMs ?? 12_000)
  const onAbort = () => controller.abort()
  options.signal?.addEventListener('abort', onAbort, { once: true })

  try {
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'follow',
      signal: controller.signal,
    })
    if (!response.ok) throw new NetworkError('http', response.status)
    return await response.text()
  } catch (error) {
    if (error instanceof RequestAbortedError) throw error
    if (error instanceof NetworkError) throw error
    if (options.signal?.aborted) throw new RequestAbortedError()
    if (timedOut) throw new NetworkError('timeout')
    throw new NetworkError('network')
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', onAbort)
  }
}

export async function fetchJson<T = unknown>(url: string, options: FetchOptions = {}): Promise<T> {
  const text = await fetchText(url, options)
  try {
    return JSON.parse(text) as T
  } catch {
    throw new NetworkError('parse')
  }
}
