export const MARKET_SOURCES = ['iran', 'global'] as const
export type MarketSource = (typeof MARKET_SOURCES)[number]

export const IRAN_MARKET_ASSETS = [
  'dollar',
  'euro',
  'pound',
  'yuan',
  'aed',
  'lira',
  'tether',
  'bitcoin',
  'gold',
  'gold24',
  'coin',
  'bahar',
  'half',
  'quarter',
  'gram',
  'mesghal',
  'silver',
  'cad',
  'aud',
  'chf',
  'sar',
  'qar',
  'kwd',
  'omr',
  'iqd',
  'afn',
  'rub',
  'inr',
] as const

export type IranMarketAsset = (typeof IRAN_MARKET_ASSETS)[number]

export const DEFAULT_IRAN_ASSETS: readonly IranMarketAsset[] = ['dollar', 'euro', 'gold', 'coin']

export function isIranMarketAsset(value: unknown): value is IranMarketAsset {
  return typeof value === 'string' && (IRAN_MARKET_ASSETS as readonly string[]).includes(value)
}
