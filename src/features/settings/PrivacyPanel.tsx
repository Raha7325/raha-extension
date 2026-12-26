import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { SwitchRow } from '@/components/ui/Switch'
import { clearOnlineCaches } from '@/features/backup/backup-io'
import { IRAN_MARKET_ORIGIN } from '@/features/markets/iran-market'
import { NETWORK_ORIGIN } from '@/features/network/network-api'
import { FEEDS_KEY, normalizeFeeds } from '@/features/reading/feeds-store'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { removeOriginAccess, requestOriginAccess } from '@/lib/permissions'
import { useStorageSlice } from '@/lib/storage'
import { useSettings } from './SettingsProvider'

const REQUEST_ROWS: ReadonlyArray<[MessageKey, MessageKey, MessageKey]> = [
  [
    'settings.privacy.reqWeather',
    'settings.privacy.reqWeatherWhere',
    'settings.privacy.reqWeatherWhen',
  ],
  [
    'settings.privacy.reqGeocode',
    'settings.privacy.reqGeocodeWhere',
    'settings.privacy.reqGeocodeWhen',
  ],
  [
    'settings.privacy.reqIranMarkets',
    'settings.privacy.reqIranMarketsWhere',
    'settings.privacy.reqIranMarketsWhen',
  ],
  [
    'settings.privacy.reqMarkets',
    'settings.privacy.reqMarketsWhere',
    'settings.privacy.reqMarketsWhen',
  ],
  [
    'settings.privacy.reqReading',
    'settings.privacy.reqReadingWhere',
    'settings.privacy.reqReadingWhen',
  ],
  [
    'settings.privacy.reqNetwork',
    'settings.privacy.reqNetworkWhere',
    'settings.privacy.reqNetworkWhen',
  ],
  [
    'settings.privacy.reqFavicon',
    'settings.privacy.reqFaviconWhere',
    'settings.privacy.reqFaviconWhen',
  ],
  [
    'settings.privacy.reqSearch',
    'settings.privacy.reqSearchWhere',
    'settings.privacy.reqSearchWhen',
  ],
  ['settings.privacy.reqClick', 'settings.privacy.reqClickWhere', 'settings.privacy.reqClickWhen'],
]

export function PrivacyPanel() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const feedsSlice = useStorageSlice(FEEDS_KEY, normalizeFeeds)
  const [cleared, setCleared] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [networkBusy, setNetworkBusy] = useState(false)
  const [networkDenied, setNetworkDenied] = useState(false)
  const [marketsBusy, setMarketsBusy] = useState(false)
  const [marketsDenied, setMarketsDenied] = useState(false)

  const weatherCity = settings.weather.city
  const feedHosts = Array.from(new Set(feedsSlice.value.items.map((feed) => feed.origin)))

  const setMarketsEnabled = async (next: boolean) => {
    if (marketsBusy) return
    setMarketsDenied(false)
    if (!next) {
      update((previous) => ({
        ...previous,
        markets: { ...previous.markets, enabled: false },
      }))
      if (settings.markets.source === 'iran') await removeOriginAccess(IRAN_MARKET_ORIGIN)
      return
    }
    if (settings.markets.source === 'iran') {
      setMarketsBusy(true)
      const granted = await requestOriginAccess(IRAN_MARKET_ORIGIN)
      setMarketsBusy(false)
      if (!granted) {
        setMarketsDenied(true)
        return
      }
    }
    update((previous) => ({
      ...previous,
      markets: { ...previous.markets, enabled: true },
    }))
  }

  const setNetworkEnabled = async (next: boolean) => {
    if (networkBusy) return
    setNetworkDenied(false)
    if (!next) {
      update((previous) => ({
        ...previous,
        network: { ...previous.network, enabled: false },
      }))
      await removeOriginAccess(NETWORK_ORIGIN)
      return
    }
    setNetworkBusy(true)
    const granted = await requestOriginAccess(NETWORK_ORIGIN)
    setNetworkBusy(false)
    if (granted) {
      update((previous) => ({
        ...previous,
        network: { ...previous.network, enabled: true },
      }))
    } else {
      setNetworkDenied(true)
    }
  }

  const handleClear = async () => {
    setClearing(true)
    setCleared(false)
    await clearOnlineCaches()
    setClearing(false)
    setCleared(true)
  }

  return (
    <div className="settings-sections">
      <section className="settings-section">
        <p className="privacy-lead">{t('settings.privacy.lead')}</p>
        <p className="hint">{t('settings.privacy.noTelemetry')}</p>
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.privacy.controls')}</h3>
        <SwitchRow
          label={t('settings.privacy.weatherToggle')}
          description={weatherCity ? undefined : t('settings.privacy.weatherNeedsCity')}
          checked={settings.weather.enabled && weatherCity !== null}
          disabled={weatherCity === null}
          onChange={(next) =>
            update((previous) => ({
              ...previous,
              weather: { ...previous.weather, enabled: next },
            }))
          }
        />
        <SwitchRow
          label={t('settings.privacy.marketsToggle')}
          checked={settings.markets.enabled}
          disabled={marketsBusy}
          onChange={(next) => {
            void setMarketsEnabled(next)
          }}
        />
        {marketsDenied ? (
          <p className="field-error" role="status">
            {t('markets.permissionDenied')}
          </p>
        ) : null}
        <SwitchRow
          label={t('settings.privacy.networkToggle')}
          checked={settings.network.enabled}
          disabled={networkBusy}
          onChange={(next) => {
            void setNetworkEnabled(next)
          }}
        />
        {networkDenied ? (
          <p className="field-error" role="status">
            {t('network.permissionDenied')}
          </p>
        ) : null}
        <div className="privacy-feeds">
          <span className="label">{t('settings.privacy.feedsTitle')}</span>
          {feedHosts.length === 0 ? (
            <p className="hint">{t('settings.privacy.noFeeds')}</p>
          ) : (
            <div className="host-chips">
              {feedHosts.map((origin) => (
                <span className="chip" key={origin}>
                  <span className="ltr">{origin.replace(/^https?:\/\//, '')}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="settings-actions">
          <Button variant="ghost" size="sm" onClick={() => void handleClear()} disabled={clearing}>
            {t('settings.privacy.clearCaches')}
          </Button>
        </div>
        {cleared ? (
          <p className="dialog-success" role="status">
            {t('settings.privacy.cachesCleared')}
          </p>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.privacy.requestsTitle')}</h3>
        <div className="privacy-table-wrap scroll-thin">
          <table className="privacy-table">
            <thead>
              <tr>
                <th scope="col">{t('settings.privacy.colWhat')}</th>
                <th scope="col">{t('settings.privacy.colWhere')}</th>
                <th scope="col">{t('settings.privacy.colWhen')}</th>
              </tr>
            </thead>
            <tbody>
              {REQUEST_ROWS.map(([whatKey, whereKey, whenKey]) => (
                <tr key={whatKey}>
                  <td>{t(whatKey)}</td>
                  <td>{t(whereKey)}</td>
                  <td>{t(whenKey)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
