import { CloudSun, MapPin, Pencil, RefreshCw, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { formatPercentWhole } from '@/lib/i18n/format'
import { useStorageSlice } from '@/lib/storage'
import { WeatherArt } from './WeatherArt'
import { WeatherDialog } from './WeatherDialog'
import {
  fetchWeather,
  normalizeWeatherCache,
  WEATHER_CACHE_KEY,
  type WeatherCache,
  weatherCacheFresh,
  weatherCacheKey,
} from './weather-api'
import { wmoCondition } from './wmo'

export function WeatherCard() {
  const { settings } = useSettings()
  const { t, n, lang } = useI18n()
  const cacheSlice = useStorageSlice(WEATHER_CACHE_KEY, normalizeWeatherCache)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const fetchSeq = useRef(0)

  const city = settings.weather.city
  const units = settings.weather.units
  const enabled = settings.weather.enabled && city !== null
  const cacheKey = city ? weatherCacheKey(city, units) : null
  const cache: WeatherCache | null =
    cacheSlice.value && cacheKey && cacheSlice.value.key === cacheKey ? cacheSlice.value : null
  const hasCache = cache !== null
  const hasError = errorKey !== null && errorKey === cacheKey

  useEffect(() => {
    if (!enabled || !city || !cacheKey || !cacheSlice.ready) return
    const existing = cacheSlice.value && cacheSlice.value.key === cacheKey ? cacheSlice.value : null
    if (existing && weatherCacheFresh(existing, Date.now())) return
    const seq = ++fetchSeq.current
    const controller = new AbortController()
    setRefreshing(true)
    setErrorKey(null)
    fetchWeather(city, units, controller.signal)
      .then((data) => {
        if (seq !== fetchSeq.current) return
        cacheSlice.setValue({ version: 1, key: cacheKey, fetchedAt: Date.now(), data })
        setErrorKey(null)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (seq !== fetchSeq.current) return
        if ((error as Error).name === 'RequestAbortedError') return
        setErrorKey(cacheKey)
      })
      .finally(() => {
        if (seq === fetchSeq.current) setRefreshing(false)
      })
    return () => {
      controller.abort()
    }
  }, [enabled, cacheKey, cacheSlice.ready, hasCache])

  const refresh = async () => {
    if (!enabled || !city || !cacheKey || refreshing) return
    const seq = ++fetchSeq.current
    setRefreshing(true)
    setErrorKey(null)
    try {
      const data = await fetchWeather(city, units)
      if (seq !== fetchSeq.current) return
      cacheSlice.setValue({ version: 1, key: cacheKey, fetchedAt: Date.now(), data })
    } catch {
      if (seq === fetchSeq.current) setErrorKey(cacheKey)
    } finally {
      if (seq === fetchSeq.current) setRefreshing(false)
    }
  }

  if (!enabled || !city) {
    return (
      <section className="glass-card widget-card weather-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.weather.title')}</h2>
        </div>
        <div className="widget-empty">
          <span className="empty-icon">
            <CloudSun size={26} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="widget-empty-title">{t('weather.offTitle')}</p>
          <p className="widget-empty-body">{t('weather.offBody')}</p>
          <Button variant="primary" size="sm" onClick={() => setDialogOpen(true)}>
            {t('weather.setup')}
          </Button>
        </div>
        <WeatherDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  if (!cache) {
    return (
      <section className="glass-card widget-card weather-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.weather.title')}</h2>
        </div>
        {hasError ? (
          <div className="widget-empty">
            <p className="widget-empty-title">{t('weather.error')}</p>
            <div className="widget-empty-actions">
              <Button variant="primary" size="sm" onClick={() => void refresh()}>
                {t('common.retry')}
              </Button>
              <Button variant="quiet" size="sm" onClick={() => setDialogOpen(true)}>
                {t('weather.setup')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="widget-loading" role="status">
            <RefreshCw size={18} className="spin" aria-hidden="true" />
            <span>{t('weather.loading')}</span>
          </div>
        )}
        <WeatherDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  const data = cache.data
  const condition = wmoCondition(data.weatherCode)
  const conditionLabel = t(`weather.condition.${condition}` as MessageKey)
  const windValue =
    units === 'imperial'
      ? t('weather.windUnit.mph', { value: n(Math.round(data.windSpeed)) })
      : t('weather.windUnit.kmh', { value: n(Math.round(data.windSpeed)) })
  const windText = t('weather.wind', { value: windValue })
  const humidityText = t('weather.humidity', {
    value: formatPercentWhole(data.humidity, lang),
  })

  return (
    <section className="glass-card widget-card weather-card">
      <div className="widget-head weather-head">
        <span className="weather-place">
          <MapPin size={14} strokeWidth={2} aria-hidden="true" />
          <span className="weather-place-name">{city.name}</span>
          {hasError ? (
            <span
              className="data-flag"
              role="img"
              title={t('weather.stale')}
              aria-label={t('weather.stale')}
            >
              <TriangleAlert size={12} strokeWidth={2} aria-hidden="true" />
            </span>
          ) : null}
        </span>
        <div className="widget-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => void refresh()}
            aria-label={t('weather.refresh')}
            title={t('weather.refresh')}
            disabled={refreshing}
          >
            <RefreshCw
              size={15}
              strokeWidth={1.9}
              className={refreshing ? 'spin' : undefined}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDialogOpen(true)}
            aria-label={t('weather.edit')}
            title={t('weather.edit')}
          >
            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="weather-main">
        <div className="weather-temp-block">
          <div className="weather-temp" dir="ltr">
            {n(Math.round(data.temperature))}°
          </div>
          <div className="weather-condition">{conditionLabel}</div>
        </div>
        <span className="weather-art" aria-hidden="true">
          <WeatherArt condition={condition} isDay={data.isDay} />
        </span>
      </div>

      <div className="weather-meta">
        <span className="weather-hl">
          {t('weather.highLow', {
            high: n(Math.round(data.high)),
            low: n(Math.round(data.low)),
            feels: n(Math.round(data.apparent)),
          })}
        </span>
        <span className="weather-facts">
          <span>{windText}</span>
          <span>{humidityText}</span>
        </span>
      </div>

      <WeatherDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
