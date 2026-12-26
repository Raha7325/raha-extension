import { type City, normalizeCity, type WeatherUnits } from '@/features/settings/settings'
import { isFresh } from '@/lib/cache'
import { fetchJson } from '@/lib/online'

export const WEATHER_CACHE_KEY = 'raha.cache.weather'
export const WEATHER_TTL_MS = 20 * 60 * 1000
export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function buildGeocodeUrl(query: string): string {
  const params = new URLSearchParams({
    name: query.trim(),
    count: '6',
    language: 'en',
    format: 'json',
  })
  return `${GEOCODING_URL}?${params.toString()}`
}

export function parseGeocode(raw: unknown): City[] {
  if (!isRecord(raw) || !Array.isArray(raw.results)) return []
  const cities: City[] = []
  const seen = new Set<string>()
  for (const entry of raw.results) {
    if (!isRecord(entry)) continue
    const city = normalizeCity({
      name: entry.name,
      admin1: entry.admin1,
      country: entry.country,
      countryCode: entry.country_code,
      latitude: entry.latitude,
      longitude: entry.longitude,
      timezone: entry.timezone,
    })
    if (!city) continue
    const key = `${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`
    if (seen.has(key)) continue
    seen.add(key)
    cities.push(city)
  }
  return cities
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const text = query.trim()
  if (text.length < 2) return []
  const raw = await fetchJson(buildGeocodeUrl(text), { timeoutMs: 8_000, signal })
  return parseGeocode(raw)
}

export interface WeatherData {
  temperature: number
  apparent: number
  humidity: number
  windSpeed: number
  weatherCode: number
  isDay: boolean
  high: number
  low: number
}

export function buildForecastUrl(
  city: Pick<City, 'latitude' | 'longitude'>,
  units: WeatherUnits,
): string {
  const params = new URLSearchParams({
    latitude: city.latitude.toFixed(4),
    longitude: city.longitude.toFixed(4),
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '1',
  })
  if (units === 'imperial') {
    params.set('temperature_unit', 'fahrenheit')
    params.set('wind_speed_unit', 'mph')
  }
  return `${FORECAST_URL}?${params.toString()}`
}

function finiteNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function parseForecast(raw: unknown): WeatherData {
  if (!isRecord(raw) || !isRecord(raw.current) || !isRecord(raw.daily)) {
    throw new Error('invalid-forecast')
  }
  const current = raw.current
  const daily = raw.daily
  const temperature = finiteNumber(current.temperature_2m)
  const apparent = finiteNumber(current.apparent_temperature)
  const humidity = finiteNumber(current.relative_humidity_2m)
  const windSpeed = finiteNumber(current.wind_speed_10m)
  const weatherCode = finiteNumber(current.weather_code)
  const high = Array.isArray(daily.temperature_2m_max)
    ? finiteNumber(daily.temperature_2m_max[0])
    : null
  const low = Array.isArray(daily.temperature_2m_min)
    ? finiteNumber(daily.temperature_2m_min[0])
    : null
  if (
    temperature === null ||
    apparent === null ||
    humidity === null ||
    windSpeed === null ||
    weatherCode === null ||
    high === null ||
    low === null
  ) {
    throw new Error('invalid-forecast')
  }
  return {
    temperature,
    apparent,
    humidity,
    windSpeed,
    weatherCode,
    isDay: Number(current.is_day) === 1,
    high,
    low,
  }
}

export function weatherCacheKey(
  city: Pick<City, 'latitude' | 'longitude'>,
  units: WeatherUnits,
): string {
  return `${city.latitude.toFixed(3)},${city.longitude.toFixed(3)}|${units}`
}

export interface WeatherCache {
  version: 1
  key: string
  fetchedAt: number
  data: WeatherData
}

export function normalizeWeatherCache(raw: unknown): WeatherCache | null {
  if (!isRecord(raw) || typeof raw.key !== 'string') return null
  const fetchedAt = finiteNumber(raw.fetchedAt)
  if (fetchedAt === null || fetchedAt <= 0) return null
  if (!isRecord(raw.data)) return null
  const d = raw.data
  const temperature = finiteNumber(d.temperature)
  const apparent = finiteNumber(d.apparent)
  const humidity = finiteNumber(d.humidity)
  const windSpeed = finiteNumber(d.windSpeed)
  const weatherCode = finiteNumber(d.weatherCode)
  const high = finiteNumber(d.high)
  const low = finiteNumber(d.low)
  if (
    temperature === null ||
    apparent === null ||
    humidity === null ||
    windSpeed === null ||
    weatherCode === null ||
    high === null ||
    low === null
  ) {
    return null
  }
  return {
    version: 1,
    key: raw.key.slice(0, 80),
    fetchedAt,
    data: {
      temperature,
      apparent,
      humidity,
      windSpeed,
      weatherCode,
      isDay: d.isDay === true,
      high,
      low,
    },
  }
}

export function weatherCacheFresh(cache: WeatherCache | null, now: number): boolean {
  return cache !== null && isFresh(cache.fetchedAt, now, WEATHER_TTL_MS)
}

export async function fetchWeather(
  city: Pick<City, 'latitude' | 'longitude'>,
  units: WeatherUnits,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const raw = await fetchJson(buildForecastUrl(city, units), { timeoutMs: 10_000, signal })
  return parseForecast(raw)
}
