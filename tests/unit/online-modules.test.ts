import { describe, expect, it } from 'vitest'
import {
  buildCurrenciesUrl,
  buildSeriesUrl,
  currenciesCacheFresh,
  currencyName,
  FALLBACK_CURRENCIES,
  marketsCacheFresh,
  marketsCacheKey,
  normalizeCurrenciesCache,
  normalizeMarketsCache,
  parseCurrencies,
  parseSeries,
} from '@/features/markets/frankfurter'
import {
  fetchIranMarket,
  IRAN_MARKET_CACHE_ID,
  IRAN_MARKET_TTL_MS,
  IRAN_MARKET_URL,
  iranMarketCacheFresh,
  normalizeIranMarketCache,
  parseIranMarket,
} from '@/features/markets/iran-market'
import {
  buildForecastUrl,
  buildGeocodeUrl,
  normalizeWeatherCache,
  parseForecast,
  parseGeocode,
  weatherCacheFresh,
  weatherCacheKey,
} from '@/features/weather/weather-api'
import { wmoCondition } from '@/features/weather/wmo'
import { isFresh } from '@/lib/cache'

const geocodeSample = {
  results: [
    {
      id: 112931,
      name: 'Tehran',
      latitude: 35.69439,
      longitude: 51.42151,
      timezone: 'Asia/Tehran',
      country: 'Iran',
      country_code: 'IR',
      admin1: 'Tehran',
    },
    { name: 'Nowhere', latitude: 300, longitude: 10, country: 'X' },
    {
      name: 'Tehran',
      latitude: 35.6944,
      longitude: 51.4215,
      timezone: 'Asia/Tehran',
      country: 'Iran',
    },
    { name: '', latitude: 1, longitude: 1, country: 'X' },
    {
      name: 'Tehran',
      latitude: 40.1,
      longitude: 20.2,
      timezone: 'Bad/Zone',
      country: 'Elsewhere',
    },
  ],
}

const forecastSample = {
  current: {
    temperature_2m: 14.2,
    apparent_temperature: 12.1,
    relative_humidity_2m: 41,
    wind_speed_10m: 9.3,
    weather_code: 1,
    is_day: 1,
  },
  daily: { temperature_2m_max: [17.1], temperature_2m_min: [7.8] },
}

describe('weather module', () => {
  it('builds geocoding URLs safely', () => {
    expect(buildGeocodeUrl('  New York ')).toBe(
      'https://geocoding-api.open-meteo.com/v1/search?name=New+York&count=6&language=en&format=json',
    )
  })

  it('parses and dedupes geocoding results, dropping invalid ones', () => {
    const cities = parseGeocode(geocodeSample)
    expect(cities).toHaveLength(2)
    expect(cities[0]).toMatchObject({
      name: 'Tehran',
      country: 'Iran',
      countryCode: 'IR',
      admin1: 'Tehran',
      timezone: 'Asia/Tehran',
      latitude: 35.69439,
      longitude: 51.42151,
    })
    expect(cities[1]?.timezone).toBe('UTC')
    expect(parseGeocode({})).toEqual([])
    expect(parseGeocode(null)).toEqual([])
  })

  it('builds metric and imperial forecast URLs', () => {
    const city = { latitude: 35.69439, longitude: 51.42151 }
    const metric = new URL(buildForecastUrl(city, 'metric'))
    expect(metric.origin + metric.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(metric.searchParams.get('latitude')).toBe('35.6944')
    expect(metric.searchParams.get('longitude')).toBe('51.4215')
    expect(metric.searchParams.get('timezone')).toBe('auto')
    expect(metric.searchParams.get('temperature_unit')).toBeNull()
    const imperial = new URL(buildForecastUrl(city, 'imperial'))
    expect(imperial.searchParams.get('temperature_unit')).toBe('fahrenheit')
    expect(imperial.searchParams.get('wind_speed_unit')).toBe('mph')
  })

  it('parses forecast payloads and rejects malformed ones', () => {
    expect(parseForecast(forecastSample)).toEqual({
      temperature: 14.2,
      apparent: 12.1,
      humidity: 41,
      windSpeed: 9.3,
      weatherCode: 1,
      isDay: true,
      high: 17.1,
      low: 7.8,
    })
    expect(() => parseForecast({})).toThrow()
    expect(() => parseForecast({ ...forecastSample, current: {} })).toThrow()
    expect(() =>
      parseForecast({
        ...forecastSample,
        daily: { temperature_2m_max: [], temperature_2m_min: [1] },
      }),
    ).toThrow()
  })

  it('maps WMO codes to condition groups', () => {
    expect(wmoCondition(0)).toBe('clear')
    expect(wmoCondition(1)).toBe('partly')
    expect(wmoCondition(2)).toBe('partly')
    expect(wmoCondition(3)).toBe('cloudy')
    expect(wmoCondition(45)).toBe('fog')
    expect(wmoCondition(48)).toBe('fog')
    expect(wmoCondition(53)).toBe('drizzle')
    expect(wmoCondition(63)).toBe('rain')
    expect(wmoCondition(75)).toBe('snow')
    expect(wmoCondition(81)).toBe('showers')
    expect(wmoCondition(86)).toBe('snow')
    expect(wmoCondition(96)).toBe('thunder')
    expect(wmoCondition(42)).toBe('unknown')
    expect(wmoCondition(Number.NaN)).toBe('unknown')
  })

  it('keys and normalizes weather caches', () => {
    const key = weatherCacheKey({ latitude: 35.69439, longitude: 51.42151 }, 'metric')
    expect(key).toBe('35.694,51.422|metric')
    const cache = normalizeWeatherCache({
      version: 1,
      key,
      fetchedAt: 1000,
      data: parseForecast(forecastSample),
    })
    expect(cache?.key).toBe(key)
    expect(cache?.data.temperature).toBe(14.2)
    expect(weatherCacheFresh(cache, 1000 + 1000)).toBe(true)
    expect(weatherCacheFresh(cache, 1000 + 20 * 60 * 1000)).toBe(false)
    expect(normalizeWeatherCache({ key: 'x', fetchedAt: 1, data: {} })).toBeNull()
    expect(normalizeWeatherCache('nope')).toBeNull()
  })
})

describe('markets module', () => {
  it('builds series URLs with a 20-day window', () => {
    const url = buildSeriesUrl('USD', ['EUR', 'GBP'], new Date('2026-12-26T12:00:00Z'))
    expect(url).toBe(
      'https://api.frankfurter.dev/v1/2026-12-06..2026-12-26?base=USD&symbols=EUR%2CGBP',
    )
    expect(buildCurrenciesUrl()).toBe('https://api.frankfurter.dev/v1/currencies')
  })

  it('parses series with gaps, single points and missing quotes', () => {
    const raw = {
      base: 'USD',
      rates: {
        '2026-12-24': { EUR: 1.1, GBP: 2 },
        '2026-12-22': { EUR: 1.0, JPY: 150 },
        '2026-12-23': { EUR: 1.05 },
        'bad-date': { EUR: 99 },
        '2026-12-25': 'nope',
      },
    }
    const series = parseSeries(raw, ['EUR', 'GBP', 'JPY', 'CHF'])
    expect(series.latestDate).toBe('2026-12-24')
    const eur = series.pairs[0]
    expect(eur?.rate).toBe(1.1)
    expect(eur?.previous).toBe(1.05)
    expect(eur?.changePct).toBeCloseTo((1.1 / 1.05 - 1) * 100, 6)
    expect(eur?.spark).toEqual([1.0, 1.05, 1.1])
    const gbp = series.pairs[1]
    expect(gbp?.rate).toBe(2)
    expect(gbp?.changePct).toBeNull()
    const jpy = series.pairs[2]
    expect(jpy?.rate).toBe(150)
    const chf = series.pairs[3]
    expect(chf?.rate).toBeNull()
    expect(chf?.spark).toEqual([])
  })

  it('rejects empty or malformed series', () => {
    expect(() => parseSeries({}, ['EUR'])).toThrow()
    expect(() => parseSeries({ rates: {} }, ['EUR'])).toThrow()
    expect(() => parseSeries({ rates: { '2026-12-24': { EUR: 0 } } }, ['EUR'])).toThrow()
    expect(() => parseSeries(null, ['EUR'])).toThrow()
  })

  it('caps sparkline length at 14 points', () => {
    const rates: Record<string, { EUR: number }> = {}
    for (let i = 1; i <= 20; i += 1) {
      rates[`2026-11-${String(i).padStart(2, '0')}`] = { EUR: 1 + i / 100 }
    }
    const series = parseSeries({ rates }, ['EUR'])
    expect(series.pairs[0]?.spark).toHaveLength(14)
    expect(series.pairs[0]?.spark[0]).toBeCloseTo(1.07)
    expect(series.pairs[0]?.spark[13]).toBeCloseTo(1.2)
  })

  it('parses currency maps and handles junk', () => {
    expect(parseCurrencies({ USD: 'US Dollar', EUR: 'Euro', bad: 'ignored', GBP: 5 })).toEqual({
      USD: 'US Dollar',
      EUR: 'Euro',
    })
    expect(() => parseCurrencies({})).toThrow()
    expect(() => parseCurrencies('nope')).toThrow()
    expect(Object.keys(FALLBACK_CURRENCIES).length).toBeGreaterThan(20)
  })

  it('normalizes caches and exposes freshness', () => {
    const series = parseSeries({ base: 'USD', rates: { '2026-12-24': { EUR: 1.1 } } }, ['EUR'])
    const key = marketsCacheKey('USD', ['EUR'])
    const cache = normalizeMarketsCache({ version: 1, key, fetchedAt: 5000, series })
    expect(cache?.series.pairs[0]?.quote).toBe('EUR')
    expect(marketsCacheFresh(cache, 5000 + 1000)).toBe(true)
    expect(marketsCacheFresh(cache, 5000 + 6 * 60 * 60 * 1000)).toBe(false)
    expect(normalizeMarketsCache({ key: 'x', fetchedAt: 1, series: { pairs: [] } })).toBeNull()

    const currencies = normalizeCurrenciesCache({
      version: 1,
      fetchedAt: 100,
      currencies: { USD: 'US Dollar', EUR: 'Euro' },
    })
    expect(currencies?.currencies.USD).toBe('US Dollar')
    expect(currenciesCacheFresh(currencies, 100 + 1000)).toBe(true)
    expect(currenciesCacheFresh(currencies, 100 + 8 * 24 * 60 * 60 * 1000)).toBe(false)
    expect(isFresh(0, 1000, 5000)).toBe(false)
    expect(isFresh(2000, 1000, 5000)).toBe(false)
  })

  it('resolves localized currency names with fallback', () => {
    expect(currencyName('EUR', 'en', FALLBACK_CURRENCIES).toLowerCase()).toContain('euro')
    expect(currencyName('USD', 'fa', FALLBACK_CURRENCIES)).not.toBe('USD')
    expect(currencyName('ZZZ', 'en', {})).toBe('ZZZ')
  })
})

describe('Iran market module', () => {
  const sample = {
    date: '1405/10/05',
    time: '19:38',
    rates: {
      dollar: 286200,
      euro: 307920,
      gold: 24690400,
      coin: 248690000,
      iqd: 184.3,
      unknown: 999,
      broken: -1,
    },
    change: {
      dollar: -1.23,
      euro: 0,
      iqd: 0.5,
      unknown: 2,
      broken: 1,
    },
  }

  it('parses live.json payloads and filters unsupported or invalid assets', () => {
    expect(IRAN_MARKET_URL).toBe('https://nerkh.jahankhahan.shop/data/live.json')
    const data = parseIranMarket(sample)
    expect(data.date).toBe('1405/10/05')
    expect(data.time).toBe('19:38')
    expect(data.rates).toEqual({
      dollar: 286200,
      euro: 307920,
      gold: 24690400,
      coin: 248690000,
      iqd: 184.3,
    })
    expect(data.changes.dollar).toBe(-1.23)
    expect(data.changes.euro).toBe(0)
    expect(data.changes.gold).toBeNull()
    expect(data.rates.unknown).toBeUndefined()
    expect(data.rates.broken).toBeUndefined()

    const missingChanges = parseIranMarket({ rates: { dollar: 100 } })
    expect(missingChanges).toEqual({
      date: null,
      time: null,
      rates: { dollar: 100 },
      changes: { dollar: null },
    })
    // Internal cached snapshots use `changes`; live API payloads use `change`.
    expect(
      parseIranMarket({ rates: { dollar: 100 }, changes: { dollar: 1.5 } }).changes.dollar,
    ).toBe(1.5)
    expect(() => parseIranMarket({})).toThrow()
    expect(() => parseIranMarket({ rates: { dollar: 0 } })).toThrow()
    expect(() => parseIranMarket({ rates: { unknown: 5 } })).toThrow()
    expect(() => parseIranMarket(null)).toThrow()
  })

  it('normalizes caches and exposes 10-minute freshness', () => {
    const cache = normalizeIranMarketCache({
      version: 1,
      key: IRAN_MARKET_CACHE_ID,
      fetchedAt: 5000,
      data: sample,
    })
    expect(cache?.data.rates.dollar).toBe(286200)
    expect(cache?.data.changes.dollar).toBe(-1.23)
    expect(iranMarketCacheFresh(cache, 5000 + IRAN_MARKET_TTL_MS - 1)).toBe(true)
    expect(iranMarketCacheFresh(cache, 5000 + IRAN_MARKET_TTL_MS)).toBe(false)
    expect(iranMarketCacheFresh(cache, 0)).toBe(false)
    expect(normalizeIranMarketCache(null)).toBeNull()
    expect(normalizeIranMarketCache({ ...cache, key: 'other' })).toBeNull()
    expect(normalizeIranMarketCache({ ...cache, fetchedAt: 0 })).toBeNull()
    expect(normalizeIranMarketCache({ ...cache, data: { rates: {} } })).toBeNull()
    expect(typeof fetchIranMarket).toBe('function')
  })
})
