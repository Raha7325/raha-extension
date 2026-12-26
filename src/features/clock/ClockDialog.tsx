import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SwitchRow } from '@/components/ui/Switch'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import {
  effectiveTimeZone,
  listTimeZones,
  type TimeZoneOption,
  timeZoneOffsetLabel,
} from '@/lib/time'

interface ClockDraft {
  timezone: string
  use24h: boolean
  showSeconds: boolean
  showGreeting: boolean
}

export function ClockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [zones, setZones] = useState<TimeZoneOption[]>([])
  const [localOffset, setLocalOffset] = useState('GMT')
  const [draft, setDraft] = useState<ClockDraft>({
    timezone: settings.clock.timezone,
    use24h: settings.clock.use24h,
    showSeconds: settings.clock.showSeconds,
    showGreeting: settings.clock.showGreeting,
  })

  useEffect(() => {
    if (!open) return
    const now = new Date()
    setZones(listTimeZones(now))
    setLocalOffset(timeZoneOffsetLabel(effectiveTimeZone('local'), now))
    setQuery('')
    setDraft({
      timezone: settings.clock.timezone,
      use24h: settings.clock.use24h,
      showSeconds: settings.clock.showSeconds,
      showGreeting: settings.clock.showGreeting,
    })
  }, [
    open,
    settings.clock.timezone,
    settings.clock.use24h,
    settings.clock.showSeconds,
    settings.clock.showGreeting,
  ])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return zones
    return zones.filter(
      (zone) =>
        zone.city.toLowerCase().includes(needle) ||
        zone.id.toLowerCase().includes(needle) ||
        zone.offsetLabel.toLowerCase().includes(needle),
    )
  }, [zones, query])

  const save = () => {
    update((previous) => ({
      ...previous,
      clock: {
        timezone: draft.timezone,
        use24h: draft.use24h,
        showSeconds: draft.showSeconds,
        showGreeting: draft.showGreeting,
      },
    }))
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('clock.dialogTitle')}
      size="md"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={save}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="form-stack">
        <div className="field">
          <label className="label" htmlFor="clock-tz-search">
            {t('clock.timeZone')}
          </label>
          <input
            id="clock-tz-search"
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('clock.timeZoneSearch')}
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div className="tz-list scroll-thin">
          <ul className="tz-options" aria-label={t('clock.timeZone')}>
            <li>
              <button
                type="button"
                aria-pressed={draft.timezone === 'local'}
                data-on={draft.timezone === 'local'}
                className="tz-option"
                onClick={() => setDraft((current) => ({ ...current, timezone: 'local' }))}
              >
                <span>{t('clock.timeZoneLocal')}</span>
                <span className="tz-offset ltr">{localOffset}</span>
              </button>
            </li>
            {filtered.map((zone) => (
              <li key={zone.id}>
                <button
                  type="button"
                  aria-pressed={draft.timezone === zone.id}
                  data-on={draft.timezone === zone.id}
                  className="tz-option"
                  onClick={() => setDraft((current) => ({ ...current, timezone: zone.id }))}
                >
                  <span className="tz-city">
                    {zone.city}
                    <small className="ltr">{zone.id}</small>
                  </span>
                  <span className="tz-offset ltr">{zone.offsetLabel}</span>
                </button>
              </li>
            ))}
          </ul>
          {filtered.length === 0 ? <p className="tz-empty">{t('clock.noZones')}</p> : null}
        </div>
        <p className="hint">{t('clock.timeZoneHint')}</p>

        <div className="dialog-section">
          <SwitchRow
            label={t('clock.use24h')}
            checked={draft.use24h}
            onChange={(value) => setDraft((current) => ({ ...current, use24h: value }))}
          />
          <SwitchRow
            label={t('clock.showSeconds')}
            checked={draft.showSeconds}
            onChange={(value) => setDraft((current) => ({ ...current, showSeconds: value }))}
          />
          <SwitchRow
            label={t('clock.showGreeting')}
            checked={draft.showGreeting}
            onChange={(value) => setDraft((current) => ({ ...current, showGreeting: value }))}
          />
        </div>
      </div>
    </Dialog>
  )
}
