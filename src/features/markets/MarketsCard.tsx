import { ChartLine, Pencil, RefreshCw, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { formatPercentChange } from '@/lib/i18n/format'
import { useStorageSlice } from '@/lib/storage'
import {
  currencyName,
  FALLBACK_CURRENCIES,
  fetchMarketSeries,
  MARKETS_CACHE_KEY,
  type MarketsCache,
  marketsCacheFresh,
  marketsCacheKey,
  normalizeMarketsCache,
} from './frankfurter'
import { MarketsDialog } from './MarketsDialog'
import { Sparkline } from './Sparkline'

function latestDateLabel(iso: string | null, lang: 'en' | 'fa'): string {
  if (!iso) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return iso
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  try {
    return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-gregory' : 'en-US', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(year, month - 1, day, 12))
  } catch {
    return iso
  }
}

export function MarketsCard() {
  const { settings, update } = useSettings()
  const { t, lang, n } = useI18n()
  const cacheSlice = useStorageSlice(MARKETS_CACHE_KEY, normalizeMarketsCache)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const fetchSeq = useRef(0)

  const base = settings.markets.base
  const quotes = settings.markets.quotes
  const enabled = settings.markets.enabled
  const cacheKey = marketsCacheKey(base, quotes)
  const cache: MarketsCache | null =
    cacheSlice.value && cacheSlice.value.key === cacheKey ? cacheSlice.value : null
  const hasCache = cache !== null
  const hasError = errorKey !== null && errorKey === cacheKey

  useEffect(() => {
    if (!enabled || quotes.length === 0 || !cacheSlice.ready) return
    const existing = cacheSlice.value && cacheSlice.value.key === cacheKey ? cacheSlice.value : null
    if (existing && marketsCacheFresh(existing, Date.now())) return
    const seq = ++fetchSeq.current
    const controller = new AbortController()
    setRefreshing(true)
    setErrorKey(null)
    fetchMarketSeries(base, quotes, new Date(), controller.signal)
      .then((series) => {
        if (seq !== fetchSeq.current) return
        cacheSlice.setValue({ version: 1, key: cacheKey, fetchedAt: Date.now(), series })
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
    if (!enabled || quotes.length === 0 || refreshing) return
    const seq = ++fetchSeq.current
    setRefreshing(true)
    setErrorKey(null)
    try {
      const series = await fetchMarketSeries(base, quotes, new Date())
      if (seq !== fetchSeq.current) return
      cacheSlice.setValue({ version: 1, key: cacheKey, fetchedAt: Date.now(), series })
    } catch {
      if (seq === fetchSeq.current) setErrorKey(cacheKey)
    } finally {
      if (seq === fetchSeq.current) setRefreshing(false)
    }
  }

  const turnOn = () => {
    update((previous) => ({
      ...previous,
      markets: { ...previous.markets, enabled: true },
    }))
  }

  if (!enabled) {
    return (
      <section className="glass-card widget-card market-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.markets.title')}</h2>
        </div>
        <div className="widget-empty">
          <span className="empty-icon">
            <ChartLine size={26} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="widget-empty-title">{t('markets.offTitle')}</p>
          <p className="widget-empty-body">{t('markets.offBody')}</p>
          <Button variant="primary" size="sm" onClick={turnOn}>
            {t('markets.turnOn')}
          </Button>
        </div>
        <MarketsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  if (!cache) {
    return (
      <section className="glass-card widget-card market-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.markets.title')}</h2>
        </div>
        {hasError ? (
          <div className="widget-empty">
            <p className="widget-empty-title">{t('markets.error')}</p>
            <Button variant="primary" size="sm" onClick={() => void refresh()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <div className="widget-loading" role="status">
            <RefreshCw size={18} className="spin" aria-hidden="true" />
            <span>{t('markets.loading')}</span>
          </div>
        )}
        <MarketsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  const dateLabel = latestDateLabel(cache.series.latestDate, lang)
  const locale = lang === 'fa' ? 'fa-IR' : 'en-US'

  return (
    <section className="glass-card widget-card market-card">
      <div className="widget-head">
        <h2 className="widget-title">
          {t('widget.markets.title')}
          {hasError ? (
            <span
              className="data-flag"
              role="img"
              title={t('markets.stale')}
              aria-label={t('markets.stale')}
            >
              <TriangleAlert size={12} strokeWidth={2} aria-hidden="true" />
            </span>
          ) : null}
        </h2>
        <div className="widget-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => void refresh()}
            aria-label={t('markets.refresh')}
            title={t('markets.refresh')}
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
            aria-label={t('markets.edit')}
            title={t('markets.edit')}
          >
            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="market-rows scroll-thin">
        {cache.series.pairs.map((pair) => {
          const pairLabel = `${base}/${pair.quote}`
          const trend = pair.changePct === null ? 'flat' : pair.changePct >= 0 ? 'up' : 'down'
          const decimals = pair.rate !== null && pair.rate < 10 ? 4 : 2
          const rateText =
            pair.rate === null
              ? '—'
              : n(pair.rate, {
                  minimumFractionDigits: decimals,
                  maximumFractionDigits: decimals,
                })
          const changeText = formatPercentChange(pair.changePct, lang)
          const changeClass =
            pair.changePct === null
              ? 'none'
              : pair.changePct > 0
                ? 'up'
                : pair.changePct < 0
                  ? 'down'
                  : 'none'
          return (
            <div className="market-row" key={pair.quote}>
              <div className="market-pair">
                <b className="ltr">
                  {base} → {pair.quote}
                </b>
                <span>{currencyName(pair.quote, locale, FALLBACK_CURRENCIES)}</span>
              </div>
              <span className="market-spark">
                <Sparkline
                  values={pair.spark}
                  trend={trend}
                  ariaLabel={t('markets.sparkAria', { pair: pairLabel })}
                />
              </span>
              <div className="market-quote">
                <b>
                  <bdi className="ltr">{rateText}</bdi>
                </b>
                <span className={`market-change ${changeClass}`}>
                  <bdi className="ltr">{changeText}</bdi>
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="market-foot">
        <span>{t('markets.baseFoot', { base })}</span>
        <span>{t('markets.ecbDaily', { date: dateLabel })}</span>
      </div>

      <MarketsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
