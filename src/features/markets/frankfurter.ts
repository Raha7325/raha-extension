import { isFresh } from '@/lib/cache'
import { fetchJson } from '@/lib/online'

export const FRANKFURTER_BASE = 'https://api.frankfurter.dev/v1'
export const MARKETS_CACHE_KEY = 'raha.cache.markets'
export const CURRENCIES_CACHE_KEY = 'raha.cache.currencies'
export const MARKET_TTL_MS = 6 * 60 * 60 * 1000
export const CURRENCIES_TTL_MS = 7 * 24 * 60 * 60 * 1000

export const FALLBACK_CURRENCIES: Record<string, string> = {
  AUD: 'Australian Dollar',
  BRL: 'Brazilian Real',
  CAD: 'Canadian Dollar',
  CHF: 'Swiss Franc',
  CNY: 'Chinese Renminbi Yuan',
  CZK: 'Czech Koruna',
  DKK: 'Danish Krone',
  EUR: 'Euro',
  GBP: 'British Pound',
  HKD: 'Hong Kong Dollar',
  HUF: 'Hungarian Forint',
  IDR: 'Indonesian Rupiah',
  ILS: 'Israeli New Shekel',
  INR: 'Indian Rupee',
  ISK: 'Icelandic Króna',
  JPY: 'Japanese Yen',
  KRW: 'South Korean Won',
  MXN: 'Mexican Peso',
  MYR: 'Malaysian Ringgit',
  NOK: 'Norwegian Krone',
  NZD: 'New Zealand Dollar',
  PHP: 'Philippine Peso',
  PLN: 'Polish Złoty',
  RON: 'Romanian Leu',
  SEK: 'Swedish Krona',
  SGD: 'Singapore Dollar',
  THB: 'Thai Baht',
  TRY: 'Turkish Lira',
  USD: 'United States Dollar',
  ZAR: 'South African Rand',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function dateStamp(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function buildSeriesUrl(base: string, quotes: string[], today: Date): string {
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const start = new Date(end.getTime() - 20 * 86_400_000)
  const params = new URLSearchParams({ base, symbols: quotes.join(',') })
  return `${FRANKFURTER_BASE}/${dateStamp(start)}..${dateStamp(end)}?${params.toString()}`
}

export function buildCurrenciesUrl(): string {
  return `${FRANKFURTER_BASE}/currencies`
}

export interface MarketPair {
  quote: string
  rate: number | null
  previous: number | null
  changePct: number | null
  spark: number[]
}

export interface MarketSeries {
  base: string
  latestDate: string | null
  pairs: MarketPair[]
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function finitePositive(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) && num > 0 ? num : null
}

export function parseSeries(raw: unknown, quotes: string[]): MarketSeries {
  if (!isRecord(raw) || !isRecord(raw.rates)) throw new Error('invalid-series')
  const rates = raw.rates
  const dates = Object.keys(rates)
    .filter((key) => DATE_RE.test(key) && isRecord(rates[key]))
    .sort()
  const pairs: MarketPair[] = []
  let latestDate: string | null = null

  for (const quote of quotes) {
    const points: Array<{ date: string; value: number }> = []
    for (const date of dates) {
      const row = rates[date]
      if (!isRecord(row)) continue
      const value = finitePositive(row[quote])
      if (value === null) continue
      points.push({ date, value })
      if (latestDate === null || date > latestDate) latestDate = date
    }
    const latest = points.length > 0 ? points[points.length - 1] : undefined
    const previous = points.length > 1 ? points[points.length - 2] : undefined
    let changePct: number | null = null
    if (latest && previous && previous.value > 0) {
      changePct = (latest.value / previous.value - 1) * 100
    }
    pairs.push({
      quote,
      rate: latest ? latest.value : null,
      previous: previous ? previous.value : null,
      changePct,
      spark: points.slice(-14).map((point) => point.value),
    })
  }

  if (pairs.every((pair) => pair.rate === null)) throw new Error('invalid-series')
  return {
    base: typeof raw.base === 'string' ? raw.base.toUpperCase().slice(0, 4) : '',
    latestDate,
    pairs,
  }
}

export function parseCurrencies(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) throw new Error('invalid-currencies')
  const out: Record<string, string> = {}
  for (const [code, name] of Object.entries(raw)) {
    if (!/^[A-Z]{3}$/.test(code) || typeof name !== 'string') continue
    const trimmed = name.trim().slice(0, 80)
    if (trimmed) out[code] = trimmed
  }
  if (Object.keys(out).length === 0) throw new Error('invalid-currencies')
  return out
}

export interface MarketsCache {
  version: 1
  key: string
  fetchedAt: number
  series: MarketSeries
}

export function marketsCacheKey(base: string, quotes: string[]): string {
  return `${base}|${quotes.join(',')}`
}

function finiteOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : null
}

export function normalizeMarketsCache(raw: unknown): MarketsCache | null {
  if (!isRecord(raw) || typeof raw.key !== 'string' || !isRecord(raw.series)) return null
  const fetchedAt = finiteOrNull(raw.fetchedAt)
  if (fetchedAt === null || fetchedAt <= 0) return null
  const series = raw.series
  if (!Array.isArray(series.pairs)) return null
  const pairs: MarketPair[] = []
  for (const entry of series.pairs) {
    if (pairs.length >= 8 || !isRecord(entry)) continue
    if (typeof entry.quote !== 'string' || !/^[A-Z]{3}$/.test(entry.quote)) continue
    const spark = Array.isArray(entry.spark)
      ? entry.spark
          .map((n) => finiteOrNull(n))
          .filter((n): n is number => n !== null)
          .slice(-30)
      : []
    pairs.push({
      quote: entry.quote,
      rate: finiteOrNull(entry.rate),
      previous: finiteOrNull(entry.previous),
      changePct: finiteOrNull(entry.changePct),
      spark,
    })
  }
  if (pairs.length === 0) return null
  const latestDate =
    typeof series.latestDate === 'string' && DATE_RE.test(series.latestDate)
      ? series.latestDate
      : null
  return {
    version: 1,
    key: raw.key.slice(0, 80),
    fetchedAt,
    series: {
      base: typeof series.base === 'string' ? series.base.toUpperCase().slice(0, 4) : '',
      latestDate,
      pairs,
    },
  }
}

export function marketsCacheFresh(cache: MarketsCache | null, now: number): boolean {
  return cache !== null && isFresh(cache.fetchedAt, now, MARKET_TTL_MS)
}

export interface CurrenciesCache {
  version: 1
  fetchedAt: number
  currencies: Record<string, string>
}

export function normalizeCurrenciesCache(raw: unknown): CurrenciesCache | null {
  if (!isRecord(raw) || !isRecord(raw.currencies)) return null
  const fetchedAt = finiteOrNull(raw.fetchedAt)
  if (fetchedAt === null || fetchedAt <= 0) return null
  const currencies: Record<string, string> = {}
  for (const [code, name] of Object.entries(raw.currencies)) {
    if (/^[A-Z]{3}$/.test(code) && typeof name === 'string' && name.trim()) {
      currencies[code] = name.trim().slice(0, 80)
    }
  }
  if (Object.keys(currencies).length === 0) return null
  return { version: 1, fetchedAt, currencies }
}

export function currenciesCacheFresh(cache: CurrenciesCache | null, now: number): boolean {
  return cache !== null && isFresh(cache.fetchedAt, now, CURRENCIES_TTL_MS)
}

export async function fetchMarketSeries(
  base: string,
  quotes: string[],
  today: Date = new Date(),
  signal?: AbortSignal,
): Promise<MarketSeries> {
  const raw = await fetchJson(buildSeriesUrl(base, quotes, today), {
    timeoutMs: 12_000,
    signal,
  })
  return parseSeries(raw, quotes)
}

export async function fetchCurrencies(signal?: AbortSignal): Promise<Record<string, string>> {
  const raw = await fetchJson(buildCurrenciesUrl(), { timeoutMs: 10_000, signal })
  return parseCurrencies(raw)
}

export function currencyName(
  code: string,
  displayLocale: string,
  fallbackNames: Record<string, string>,
): string {
  try {
    const display = new Intl.DisplayNames([displayLocale], { type: 'currency' })
    const name = display.of(code)
    if (name && name !== code) return name
  } catch {
    // fall through
  }
  return fallbackNames[code] ?? code
}
