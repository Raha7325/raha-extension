import { Moon, Pencil, Sun } from 'lucide-react'
import { useState } from 'react'
import {
  clockDateLabels,
  resolvePrimaryCalendar,
  todayInfoFromParts,
} from '@/features/calendar/calendar-logic'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useNow } from '@/lib/hooks/useNow'
import { useI18n } from '@/lib/i18n'
import { effectiveTimeZone, zonedParts } from '@/lib/time'
import { ClockDialog } from './ClockDialog'
import { formatClockTime, greetingForHour, greetingText, timeZoneDisplayLabel } from './clock-logic'

export function ClockCard() {
  const { settings } = useSettings()
  const { t, lang } = useI18n()
  const [dialogOpen, setDialogOpen] = useState(false)
  const now = useNow(settings.clock.showSeconds ? 'second' : 'minute')
  const timezone = effectiveTimeZone(settings.clock.timezone)
  const parts = zonedParts(now, timezone)
  const primary = resolvePrimaryCalendar(settings.calendarPrimary, lang)
  const today = todayInfoFromParts(parts)
  const dateLabels = clockDateLabels({ ...today, weekday: parts.weekday }, primary, lang)
  const time = formatClockTime(parts, {
    use24h: settings.clock.use24h,
    showSeconds: settings.clock.showSeconds,
    lang,
  })
  const zoneLabel = timeZoneDisplayLabel(settings.clock.timezone, now, lang)
  const greeting = greetingText(parts.hour, settings.userName, lang)
  const period = greetingForHour(parts.hour)
  const GreetingIcon = period === 'night' || period === 'evening' ? Moon : Sun

  return (
    <section className="glass-card widget-card clock-card">
      <svg className="clock-rings" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
        <circle cx="210" cy="210" r="34" />
        <circle cx="210" cy="210" r="66" />
        <circle cx="210" cy="210" r="100" />
        <circle cx="210" cy="210" r="138" />
      </svg>
      <div className="clock-top">
        {settings.clock.showGreeting ? (
          <span className="pill-badge">
            <GreetingIcon size={14} strokeWidth={1.9} aria-hidden="true" />
            <span className="pill-badge-text">{greeting}</span>
          </span>
        ) : (
          <span className="sr-only">{t('clock.settings')}</span>
        )}
        <button
          type="button"
          className="clock-tz-btn"
          onClick={() => setDialogOpen(true)}
          aria-label={t('clock.editAria')}
          title={t('clock.editAria')}
        >
          <span>{zoneLabel}</span>
          <Pencil size={13} strokeWidth={1.9} aria-hidden="true" />
        </button>
      </div>

      <div className="clock-time-row">
        <span className="clock-time" dir="ltr">
          {time.time}
        </span>
        {time.suffix ? <span className="clock-suffix">{time.suffix}</span> : null}
      </div>

      <div className="clock-date">
        <span>{dateLabels.primary}</span>
        <span className="clock-dot" aria-hidden="true" />
        <span>{dateLabels.secondary}</span>
      </div>

      <ClockDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
