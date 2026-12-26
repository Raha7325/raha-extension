import { ChartLine, Pencil, RefreshCw, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { formatPercentChange } from '@/lib/i18n/format'
import { containsOriginAccess, requestOriginAccess } from '@/lib/permissions'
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
import {
  fetchIranMarket,
  IRAN_MARKET_CACHE_ID,
  IRAN_MARKET_CACHE_KEY,
  IRAN_MARKET_ORIGIN,
  iranMarketCacheFresh,
  normalizeIranMarketCache,
} from './iran-market'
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

function changeTone(changePct: number | null): 'up' | 'down' | 'none' {
  if (changePct === null) return 'none'
  if (changePct > 0) return 'up'
  if (changePct < 0) return 'down'
  return 'none'
}

export function MarketsCard() {
  const { settings, update, ready: settingsReady } = useSettings()
  const { t, lang, n, digits } = useI18n()
  const globalCacheSlice = useStorageSlice(MARKETS_CACHE_KEY, normalizeMarketsCache)
  const iranCacheSlice = useStorageSlice(IRAN_MARKET_CACHE_KEY, normalizeIranMarketCache)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [turningOn, setTurningOn] = useState(false)
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [iranPermissionOk, setIranPermissionOk] = useState(false)
  const fetchSeq = useRef(0)

  const base = settings.markets.base
  const quotes = settings.markets.quotes
  const assets = settings.markets.assets
  const source = settings.markets.source
  const enabled = settings.markets.enabled
  const globalCacheKey = marketsCacheKey(base, quotes)
  const globalCache: MarketsCache | null =
    globalCacheSlice.value && globalCacheSlice.value.key === globalCacheKey
      ? globalCacheSlice.value
      : null
  const iranCache =
    iranCacheSlice.value && iranCacheSlice.value.key === IRAN_MARKET_CACHE_ID
      ? iranCacheSlice.value
      : null
  const activeKey = source === 'iran' ? IRAN_MARKET_CACHE_ID : globalCacheKey
  const hasGlobalCache = globalCache !== null
  const hasIranCache = iranCache !== null
  const hasError = errorKey !== null && errorKey === activeKey

  useEffect(() => {
    setPermissionDenied(false)
  }, [source])

  useEffect(() => {
    if (!settingsReady) return
    if (!enabled || source !== 'iran') {
      setIranPermissionOk(false)
      return
    }
    let alive = true
    void containsOriginAccess(IRAN_MARKET_ORIGIN).then((ok) => {
      if (!alive) return
      setIranPermissionOk(ok)
      if (!ok) {
        update((previous) => ({
          ...previous,
          markets: { ...previous.markets, enabled: false },
        }))
        setPermissionDenied(true)
      }
    })
    return () => {
      alive = false
    }
  }, [settingsReady, enabled, source, update])

  useEffect(() => {
    if (!enabled || source !== 'global' || quotes.length === 0 || !globalCacheSlice.ready) {
      return
    }
    const existing =
      globalCacheSlice.value && globalCacheSlice.value.key === globalCacheKey
        ? globalCacheSlice.value
        : null
    if (existing && marketsCacheFresh(existing, Date.now())) return
    const seq = ++fetchSeq.current
    const controller = new AbortController()
    setRefreshing(true)
    setErrorKey(null)
    fetchMarketSeries(base, quotes, new Date(), controller.signal)
      .then((series) => {
        if (seq !== fetchSeq.current) return
        globalCacheSlice.setValue({
          version: 1,
          key: globalCacheKey,
          fetchedAt: Date.now(),
          series,
        })
        setErrorKey(null)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (seq !== fetchSeq.current) return
        if ((error as Error).name === 'RequestAbortedError') return
        setErrorKey(globalCacheKey)
      })
      .finally(() => {
        if (seq === fetchSeq.current) setRefreshing(false)
      })
    return () => {
      controller.abort()
    }
  }, [enabled, source, globalCacheKey, globalCacheSlice.ready, hasGlobalCache, quotes.length])

  useEffect(() => {
    if (!enabled || source !== 'iran' || !iranPermissionOk || !iranCacheSlice.ready) {
      return
    }
    const existing =
      iranCacheSlice.value && iranCacheSlice.value.key === IRAN_MARKET_CACHE_ID
        ? iranCacheSlice.value
        : null
    if (existing && iranMarketCacheFresh(existing, Date.now())) return
    const seq = ++fetchSeq.current
    const controller = new AbortController()
    setRefreshing(true)
    setErrorKey(null)
    fetchIranMarket(controller.signal)
      .then((data) => {
        if (seq !== fetchSeq.current) return
        iranCacheSlice.setValue({
          version: 1,
          key: IRAN_MARKET_CACHE_ID,
          fetchedAt: Date.now(),
          data,
        })
        setErrorKey(null)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (seq !== fetchSeq.current) return
        if ((error as Error).name === 'RequestAbortedError') return
        setErrorKey(IRAN_MARKET_CACHE_ID)
      })
      .finally(() => {
        if (seq === fetchSeq.current) setRefreshing(false)
      })
    return () => {
      controller.abort()
    }
  }, [enabled, source, iranPermissionOk, iranCacheSlice.ready, hasIranCache])

  const refresh = async () => {
    if (!enabled || refreshing) return
    if (source === 'iran' && !iranPermissionOk) return
    if (source === 'global' && quotes.length === 0) return
    const seq = ++fetchSeq.current
    setRefreshing(true)
    setErrorKey(null)
    try {
      if (source === 'iran') {
        const data = await fetchIranMarket()
        if (seq !== fetchSeq.current) return
        iranCacheSlice.setValue({
          version: 1,
          key: IRAN_MARKET_CACHE_ID,
          fetchedAt: Date.now(),
          data,
        })
      } else {
        const series = await fetchMarketSeries(base, quotes, new Date())
        if (seq !== fetchSeq.current) return
        globalCacheSlice.setValue({
          version: 1,
          key: globalCacheKey,
          fetchedAt: Date.now(),
          series,
        })
      }
    } catch {
      if (seq === fetchSeq.current) setErrorKey(activeKey)
    } finally {
      if (seq === fetchSeq.current) setRefreshing(false)
    }
  }

  const turnOn = async () => {
    if (turningOn) return
    setPermissionDenied(false)
    if (source === 'iran') {
      setTurningOn(true)
      const granted = await requestOriginAccess(IRAN_MARKET_ORIGIN)
      setTurningOn(false)
      if (!granted) {
        setPermissionDenied(true)
        return
      }
    }
    update((previous) => ({
      ...previous,
      markets: { ...previous.markets, enabled: true },
    }))
  }

  if (!enabled) {
    const isIran = source === 'iran'
    return (
      <section className="glass-card widget-card market-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.markets.title')}</h2>
          <div className="widget-actions">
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
        <div className="widget-empty">
          <span className="empty-icon">
            <ChartLine size={26} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="widget-empty-title">
            {t(isIran ? 'markets.offTitleIran' : 'markets.offTitle')}
          </p>
          {permissionDenied ? (
            <p className="widget-empty-body" role="status">
              {t('markets.permissionDenied')}
            </p>
          ) : (
            <p className="widget-empty-body">
              {t(isIran ? 'markets.offBodyIran' : 'markets.offBody')}
            </p>
          )}
          <Button variant="primary" size="sm" onClick={() => void turnOn()} disabled={turningOn}>
            {t('markets.turnOn')}
          </Button>
        </div>
        <MarketsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  if (source === 'iran' ? !hasIranCache : !hasGlobalCache) {
    return (
      <section className="glass-card widget-card market-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.markets.title')}</h2>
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
        {hasError ? (
          <div className="widget-empty">
            <p className="widget-empty-title">
              {t(source === 'iran' ? 'markets.errorIran' : 'markets.error')}
            </p>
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

  const isIran = source === 'iran'
  const iranData = isIran ? (iranCache?.data ?? null) : null
  const globalSeries = !isIran ? (globalCache?.series ?? null) : null
  const dateLabel = latestDateLabel(globalSeries?.latestDate ?? null, lang)
  const iranDate = iranData?.date ? digits(iranData.date) : '—'
  const iranTime = iranData?.time ? digits(iranData.time) : '—'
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
        {isIran && iranData
          ? assets.map((asset) => {
              const rate = iranData.rates[asset] ?? null
              const changePct = iranData.changes[asset] ?? null
              const rateText = rate === null ? '—' : n(rate, { maximumFractionDigits: 2 })
              const changeText = formatPercentChange(changePct, lang)
              const changeClass = changeTone(changePct)
              const label = t(`markets.iran.${asset}` as MessageKey)
              return (
                <div className="market-row market-row-iran" key={asset}>
                  <div className="market-pair">
                    <b>{label}</b>
                    <span>{t('markets.iranUnit')}</span>
                  </div>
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
            })
          : null}
        {!isIran && globalSeries
          ? globalSeries.pairs.map((pair) => {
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
              const changeClass = changeTone(pair.changePct)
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
            })
          : null}
      </div>

      <div className="market-foot">
        {isIran ? (
          <>
            <span>{t('markets.iranSource')}</span>
            <span>{t('markets.iranUpdated', { date: iranDate, time: iranTime })}</span>
          </>
        ) : (
          <>
            <span>{t('markets.baseFoot', { base })}</span>
            <span>{t('markets.ecbDaily', { date: dateLabel })}</span>
          </>
        )}
      </div>

      <MarketsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
