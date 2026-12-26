import { Pencil, RefreshCw, TriangleAlert, Wifi } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { containsOriginAccess, requestOriginAccess } from '@/lib/permissions'
import { useStorageSlice } from '@/lib/storage'
import { NetworkDialog } from './NetworkDialog'
import {
  fetchNetwork,
  NETWORK_CACHE_ID,
  NETWORK_CACHE_KEY,
  NETWORK_ORIGIN,
  type NetworkCache,
  networkCacheFresh,
  normalizeNetworkCache,
} from './network-api'

export function NetworkCard() {
  const { settings, update, ready } = useSettings()
  const { t, n } = useI18n()
  const cacheSlice = useStorageSlice(NETWORK_CACHE_KEY, normalizeNetworkCache)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [permissionOk, setPermissionOk] = useState(false)
  const [enabling, setEnabling] = useState(false)
  const [denied, setDenied] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const fetchSeq = useRef(0)

  const enabled = settings.network.enabled
  const cache: NetworkCache | null =
    cacheSlice.value && cacheSlice.value.key === NETWORK_CACHE_ID ? cacheSlice.value : null
  const hasCache = cache !== null
  const hasError = errorKey === NETWORK_CACHE_ID

  useEffect(() => {
    if (!ready || !enabled) {
      setPermissionOk(false)
      return
    }
    let alive = true
    void containsOriginAccess(NETWORK_ORIGIN).then((ok) => {
      if (!alive) return
      setPermissionOk(ok)
      if (ok) {
        setDenied(false)
      } else {
        update((previous) => ({
          ...previous,
          network: { ...previous.network, enabled: false },
        }))
        setDenied(true)
      }
    })
    return () => {
      alive = false
    }
  }, [ready, enabled, update])

  useEffect(() => {
    if (!enabled || !permissionOk || !cacheSlice.ready) return
    const existing =
      cacheSlice.value && cacheSlice.value.key === NETWORK_CACHE_ID ? cacheSlice.value : null
    if (existing && networkCacheFresh(existing, Date.now())) return
    const seq = ++fetchSeq.current
    const controller = new AbortController()
    setRefreshing(true)
    setErrorKey(null)
    fetchNetwork(controller.signal)
      .then((data) => {
        if (seq !== fetchSeq.current) return
        cacheSlice.setValue({
          version: 1,
          key: NETWORK_CACHE_ID,
          fetchedAt: Date.now(),
          data,
        })
        setErrorKey(null)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (seq !== fetchSeq.current) return
        if ((error as Error).name === 'RequestAbortedError') return
        setErrorKey(NETWORK_CACHE_ID)
      })
      .finally(() => {
        if (seq === fetchSeq.current) setRefreshing(false)
      })
    return () => {
      controller.abort()
    }
  }, [enabled, permissionOk, cacheSlice.ready, hasCache])

  const refresh = async () => {
    if (!enabled || !permissionOk || refreshing) return
    const seq = ++fetchSeq.current
    setRefreshing(true)
    setErrorKey(null)
    try {
      const data = await fetchNetwork()
      if (seq !== fetchSeq.current) return
      cacheSlice.setValue({
        version: 1,
        key: NETWORK_CACHE_ID,
        fetchedAt: Date.now(),
        data,
      })
    } catch {
      if (seq === fetchSeq.current) setErrorKey(NETWORK_CACHE_ID)
    } finally {
      if (seq === fetchSeq.current) setRefreshing(false)
    }
  }

  const turnOn = async () => {
    if (enabling) return
    setEnabling(true)
    setDenied(false)
    const granted = await requestOriginAccess(NETWORK_ORIGIN)
    if (granted) {
      update((previous) => ({
        ...previous,
        network: { ...previous.network, enabled: true },
      }))
    } else {
      setDenied(true)
    }
    setEnabling(false)
  }

  if (!enabled) {
    return (
      <section className="glass-card widget-card network-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.network.title')}</h2>
        </div>
        <div className="widget-empty">
          <span className="empty-icon">
            <Wifi size={26} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="widget-empty-title">{t('network.offTitle')}</p>
          {denied ? (
            <p className="widget-empty-body" role="status">
              {t('network.permissionDenied')}
            </p>
          ) : (
            <p className="widget-empty-body">{t('network.offBody')}</p>
          )}
          <Button variant="primary" size="sm" onClick={() => void turnOn()} disabled={enabling}>
            {t('network.turnOn')}
          </Button>
        </div>
        <NetworkDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  if (!cache) {
    return (
      <section className="glass-card widget-card network-card">
        <div className="widget-head">
          <h2 className="widget-title">{t('widget.network.title')}</h2>
          <div className="widget-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => void refresh()}
              aria-label={t('network.refresh')}
              title={t('network.refresh')}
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
              aria-label={t('network.edit')}
              title={t('network.edit')}
            >
              <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>
        {hasError ? (
          <div className="widget-empty">
            <p className="widget-empty-title">{t('network.error')}</p>
            <Button variant="primary" size="sm" onClick={() => void refresh()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <div className="widget-loading" role="status">
            <RefreshCw size={18} className="spin" aria-hidden="true" />
            <span>{t('network.loading')}</span>
          </div>
        )}
        <NetworkDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </section>
    )
  }

  const data = cache.data
  const latencyText = t('network.latencyValue', { value: n(data.latencyMs) })

  return (
    <section className="glass-card widget-card network-card">
      <div className="widget-head">
        <h2 className="widget-title">
          {t('widget.network.title')}
          {hasError ? (
            <span
              className="data-flag"
              role="img"
              title={t('network.stale')}
              aria-label={t('network.stale')}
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
            aria-label={t('network.refresh')}
            title={t('network.refresh')}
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
            aria-label={t('network.edit')}
            title={t('network.edit')}
          >
            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="network-body">
        <div className="network-stat">
          <span className="network-label">{t('network.ipLabel')}</span>
          <span className="network-ip" dir="ltr">
            {data.ip}
          </span>
        </div>
        <div className="network-stat network-latency">
          <span className="network-label">{t('network.latencyLabel')}</span>
          <span className="network-value" dir="ltr">
            {latencyText}
          </span>
        </div>
      </div>

      <NetworkDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
