import { Search } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Segmented } from '@/components/ui/Segmented'
import { SwitchRow } from '@/components/ui/Switch'
import { useSettings } from '@/features/settings/SettingsProvider'
import type { City, WeatherUnits } from '@/features/settings/settings'
import { useI18n } from '@/lib/i18n'
import { searchCities } from './weather-api'

function sameCity(a: City | null, b: City | null): boolean {
  if (!a || !b) return false
  return Math.abs(a.latitude - b.latitude) < 0.0001 && Math.abs(a.longitude - b.longitude) < 0.0001
}

function cityLabel(city: City): string {
  return [city.admin1, city.country].filter(Boolean).join(', ')
}

export function WeatherDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [dirty, setDirty] = useState(false)
  const [results, setResults] = useState<City[]>([])
  const [selected, setSelected] = useState<City | null>(null)
  const [units, setUnits] = useState<WeatherUnits>('metric')
  const [syncClock, setSyncClock] = useState(false)
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const requestSeq = useRef(0)

  useEffect(() => {
    if (!open) return
    setQuery(settings.weather.city?.name ?? '')
    setDirty(false)
    setResults([])
    setSelected(settings.weather.city)
    setUnits(settings.weather.units)
    setSyncClock(false)
    setSearching(false)
    setSearched(false)
    setSearchError(false)
  }, [open])

  const runSearch = async (text: string) => {
    const q = text.trim()
    if (q.length < 2) {
      setResults([])
      setSearched(false)
      setSearching(false)
      setSearchError(false)
      return
    }
    const seq = ++requestSeq.current
    setSearching(true)
    setSearchError(false)
    setSearched(true)
    try {
      const cities = await searchCities(q)
      if (seq !== requestSeq.current) return
      setResults(cities)
    } catch (error) {
      if (seq !== requestSeq.current) return
      if ((error as Error).name === 'RequestAbortedError') return
      setResults([])
      setSearchError(true)
    } finally {
      if (seq === requestSeq.current) setSearching(false)
    }
  }

  useEffect(() => {
    if (!open || !dirty) return
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearched(false)
      setSearchError(false)
      setSearching(false)
      return
    }
    const timer = setTimeout(() => {
      void runSearch(q)
    }, 450)
    return () => clearTimeout(timer)
  }, [open, dirty, query])

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (query.trim().length >= 2) void runSearch(query)
  }

  const save = () => {
    if (!selected) return
    update((previous) => ({
      ...previous,
      weather: { enabled: true, city: selected, units },
      clock: syncClock ? { ...previous.clock, timezone: selected.timezone } : previous.clock,
    }))
    onClose()
  }

  const turnOff = () => {
    update((previous) => ({
      ...previous,
      weather: { ...previous.weather, enabled: false },
    }))
    onClose()
  }

  const canTurnOff = settings.weather.enabled || settings.weather.city !== null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('weather.dialogTitle')}
      size="md"
      footer={
        <div className="dialog-foot-split">
          <div>
            {canTurnOff ? (
              <Button variant="dangerGhost" size="sm" onClick={turnOff}>
                {t('weather.turnOff')}
              </Button>
            ) : null}
          </div>
          <div className="dialog-foot-actions">
            <Button variant="quiet" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={save} disabled={!selected}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="form-stack">
        <div className="field">
          <label className="label" htmlFor="weather-city">
            {t('weather.cityLabel')}
          </label>
          <form className="search-inline" onSubmit={onSubmit}>
            <input
              id="weather-city"
              className="input"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setDirty(true)
                setSelected(null)
              }}
              placeholder={t('weather.cityPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" variant="ghost" size="sm" disabled={query.trim().length < 2}>
              <Search size={14} strokeWidth={2} aria-hidden="true" />
              {t('weather.searchCity')}
            </Button>
          </form>
        </div>

        {searching ? (
          <p className="hint" role="status">
            {t('weather.searching')}
          </p>
        ) : null}

        {searched && !searching && !searchError && results.length === 0 ? (
          <p className="hint">{t('weather.noResults')}</p>
        ) : null}

        {searchError ? (
          <p className="dialog-error" role="status">
            {t('weather.searchError')}
          </p>
        ) : null}

        {results.length > 0 ? (
          <ul className="city-list scroll-thin" aria-label={t('weather.cityLabel')}>
            {results.map((city) => {
              const active = sameCity(selected, city)
              return (
                <li key={`${city.name}-${city.latitude}-${city.longitude}`}>
                  <button
                    type="button"
                    aria-pressed={active}
                    data-on={active}
                    className="city-option"
                    onClick={() => {
                      setSelected(city)
                      setQuery(city.name)
                      setDirty(false)
                    }}
                  >
                    <span className="city-option-name">
                      <b>{city.name}</b>
                      <small>{cityLabel(city)}</small>
                    </span>
                    <span className="city-option-meta ltr">{city.timezone}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}

        {selected ? (
          <div className="selected-city" role="status">
            <span className="selected-city-name">
              <b>{selected.name}</b> · {cityLabel(selected)}
            </span>
            <span className="selected-city-tz ltr">{selected.timezone}</span>
          </div>
        ) : (
          <p className="hint">{t('weather.selectCity')}</p>
        )}

        <div className="field">
          <span className="label" id="weather-units-label">
            {t('weather.units')}
          </span>
          <div>
            <Segmented
              value={units}
              onChange={setUnits}
              label={t('weather.units')}
              options={[
                { value: 'metric', label: t('weather.unitMetric') },
                { value: 'imperial', label: t('weather.unitImperial') },
              ]}
            />
          </div>
        </div>

        <SwitchRow
          label={t('weather.syncClock')}
          checked={syncClock}
          onChange={setSyncClock}
          disabled={!selected}
        />

        <p className="hint">{t('weather.sourceNote')}</p>
        <p className="hint">{t('weather.geocodeNote')}</p>
      </div>
    </Dialog>
  )
}
