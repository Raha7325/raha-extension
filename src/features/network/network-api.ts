import { isFresh } from '@/lib/cache'
import { fetchText, NetworkError } from '@/lib/online'

export const NETWORK_ORIGIN = 'https://api.ipmyp.ir'
export const NETWORK_URL = `${NETWORK_ORIGIN}/`
export const NETWORK_CACHE_KEY = 'raha.cache.network'
export const NETWORK_CACHE_ID = 'ip'
export const NETWORK_TTL_MS = 5 * 60 * 1000

export interface NetworkData {
  ip: string
  latencyMs: number
}

export interface NetworkCache {
  version: 1
  key: typeof NETWORK_CACHE_ID
  fetchedAt: number
  data: NetworkData
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidIpv4(input: string): boolean {
  const parts = input.split('.')
  if (parts.length !== 4) return false
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false
    if (part.length > 1 && part.startsWith('0')) return false
    return Number(part) <= 255
  })
}

function isValidIpv6(input: string): boolean {
  if (!input.includes(':') || input.length > 45) return false
  let address = input
  if (address.includes('.')) {
    const lastColon = address.lastIndexOf(':')
    if (lastColon < 0) return false
    const tail = address.slice(lastColon + 1)
    if (!isValidIpv4(tail)) return false
    address = `${address.slice(0, lastColon + 1)}0:0`
  }
  const halves = address.split('::')
  if (halves.length > 2) return false
  const groupsOf = (part: string) => (part === '' ? [] : part.split(':'))
  const groups = [
    ...groupsOf(halves[0] ?? ''),
    ...(halves.length === 2 ? groupsOf(halves[1] ?? '') : []),
  ]
  if (groups.some((group) => !/^[0-9a-fA-F]{1,4}$/.test(group))) return false
  if (halves.length === 2) return groups.length <= 7
  return groups.length === 8
}

export function parseIpResponse(text: string): string | null {
  const value = text.trim()
  if (!value || /\s/.test(value)) return null
  return isValidIpv4(value) || isValidIpv6(value) ? value : null
}

export function normalizeNetworkCache(raw: unknown): NetworkCache | null {
  if (!isRecord(raw) || raw.key !== NETWORK_CACHE_ID) return null
  const fetchedAt = raw.fetchedAt
  if (typeof fetchedAt !== 'number' || !Number.isFinite(fetchedAt) || fetchedAt <= 0) return null
  if (!isRecord(raw.data)) return null
  const ip = typeof raw.data.ip === 'string' ? parseIpResponse(raw.data.ip) : null
  if (!ip) return null
  const latencyMs = raw.data.latencyMs
  if (
    typeof latencyMs !== 'number' ||
    !Number.isFinite(latencyMs) ||
    latencyMs < 0 ||
    latencyMs > 120_000
  ) {
    return null
  }
  return {
    version: 1,
    key: NETWORK_CACHE_ID,
    fetchedAt,
    data: { ip, latencyMs: Math.round(latencyMs) },
  }
}

export function networkCacheFresh(cache: NetworkCache, now: number): boolean {
  return isFresh(cache.fetchedAt, now, NETWORK_TTL_MS)
}

export async function fetchNetwork(signal?: AbortSignal): Promise<NetworkData> {
  const started = performance.now()
  const text = await fetchText(NETWORK_URL, { timeoutMs: 10_000, signal })
  const elapsed = performance.now() - started
  const ip = parseIpResponse(text)
  if (!ip) throw new NetworkError('parse')
  return { ip, latencyMs: Math.max(0, Math.round(elapsed)) }
}
