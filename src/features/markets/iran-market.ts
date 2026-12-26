import { isFresh } from '@/lib/cache'
import { fetchJson } from '@/lib/online'
import { IRAN_MARKET_ASSETS } from './market-config'

export const IRAN_MARKET_ORIGIN = 'https://nerkh.jahankhahan.shop'
export const IRAN_MARKET_URL = `${IRAN_MARKET_ORIGIN}/data/live.json`
export const IRAN_MARKET_CACHE_KEY = 'raha.cache.iranMarket'
export const IRAN_MARKET_CACHE_ID = 'iran'
export const IRAN_MARKET_TTL_MS = 10 * 60 * 1000

export interface IranMarketData {
  date: string | null
  time: string | null
  rates: Record<string, number>
  changes: Record<string, number | null>
}

export interface IranMarketCache {
  version: 1
  key: typeof IRAN_MARKET_CACHE_ID
  fetchedAt: number
  data: IranMarketData
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : null
}

function finitePositive(value: unknown): number | null {
  const num = finiteNumber(value)
  return num !== null && num > 0 ? num : null
}

export function parseIranMarket(raw: unknown): IranMarketData {
  if (!isRecord(raw) || !isRecord(raw.rates)) throw new Error('invalid-iran-market')
  const rawChange = isRecord(raw.change) ? raw.change : isRecord(raw.changes) ? raw.changes : {}
  const rates: Record<string, number> = {}
  const changes: Record<string, number | null> = {}
  for (const asset of IRAN_MARKET_ASSETS) {
    const value = finitePositive(raw.rates[asset])
    if (value === null) continue
    rates[asset] = value
    changes[asset] = finiteNumber(rawChange[asset])
  }
  if (Object.keys(rates).length === 0) throw new Error('invalid-iran-market')
  const date = typeof raw.date === 'string' ? raw.date.trim().slice(0, 24) : ''
  const time = typeof raw.time === 'string' ? raw.time.trim().slice(0, 16) : ''
  return {
    date: date || null,
    time: time || null,
    rates,
    changes,
  }
}

export function normalizeIranMarketCache(raw: unknown): IranMarketCache | null {
  if (!isRecord(raw) || raw.key !== IRAN_MARKET_CACHE_ID) return null
  const fetchedAt = finiteNumber(raw.fetchedAt)
  if (fetchedAt === null || fetchedAt <= 0) return null
  if (!isRecord(raw.data)) return null
  try {
    const data = parseIranMarket(raw.data)
    return { version: 1, key: IRAN_MARKET_CACHE_ID, fetchedAt, data }
  } catch {
    return null
  }
}

export function iranMarketCacheFresh(cache: IranMarketCache | null, now: number): boolean {
  return cache !== null && isFresh(cache.fetchedAt, now, IRAN_MARKET_TTL_MS)
}

export async function fetchIranMarket(signal?: AbortSignal): Promise<IranMarketData> {
  const raw = await fetchJson(IRAN_MARKET_URL, { timeoutMs: 12_000, signal })
  return parseIranMarket(raw)
}
