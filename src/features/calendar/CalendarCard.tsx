import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useNow } from '@/lib/hooks/useNow'
import { useI18n } from '@/lib/i18n'
import { toLocaleDigits } from '@/lib/i18n/format'
import { effectiveTimeZone, zonedParts } from '@/lib/time'
import {
  buildGregorianMonth,
  buildJalaliMonth,
  currentMonthFor,
  fullDateLabels,
  monthTitle,
  resolvePrimaryCalendar,
  resolveWeekStart,
  secondaryRangeLabel,
  shiftMonth,
  todayInfoFromParts,
  weekdayLabels,
} from './calendar-logic'

export function CalendarCard() {
  const { settings } = useSettings()
  const { t, lang, dir, digits } = useI18n()
  const now = useNow('minute')
  const timezone = effectiveTimeZone(settings.clock.timezone)
  const parts = zonedParts(now, timezone)
  const today = todayInfoFromParts(parts)
  const primary = resolvePrimaryCalendar(settings.calendarPrimary, lang)
  const weekStart = resolveWeekStart(settings.weekStart, lang)
  const weekendDays = settings.weekendDays

  const [view, setView] = useState(() => currentMonthFor(primary, parts))
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  useEffect(() => {
    setView(currentMonthFor(primary, parts))
    setSelectedKey(null)
  }, [primary, lang])

  const grid = useMemo(
    () =>
      primary === 'gregorian'
        ? buildGregorianMonth(view.year, view.month, weekStart)
        : buildJalaliMonth(view.year, view.month, weekStart),
    [primary, view.year, view.month, weekStart],
  )

  const todayCell = grid.cells.find((cell) => cell.key === today.key) ?? null
  const footerCell =
    grid.cells.find((cell) => cell.key === selectedKey) ??
    todayCell ??
    grid.cells.find((cell) => cell.inMonth) ??
    grid.cells[0] ??
    null
  const labels = footerCell ? fullDateLabels(footerCell, primary, lang) : null

  const goToToday = () => {
    setView(currentMonthFor(primary, parts))
    setSelectedKey(null)
  }

  const step = (delta: number) => {
    setView((current) => shiftMonth(primary, current.year, current.month, delta))
    setSelectedKey(null)
  }

  const PrevIcon = dir === 'rtl' ? ChevronRight : ChevronLeft
  const NextIcon = dir === 'rtl' ? ChevronLeft : ChevronRight
  const title = monthTitle(primary, view.year, view.month, lang)

  return (
    <section className="glass-card widget-card cal-card">
      <div className="cal-head">
        <div className="cal-heading">
          <h2 className="cal-title">{title}</h2>
          <p className="cal-sub">{secondaryRangeLabel(primary, view.year, view.month, lang)}</p>
        </div>
        <div className="cal-nav">
          <button type="button" className="cal-today-btn" onClick={goToToday}>
            {t('calendar.today')}
          </button>
          <button
            type="button"
            className="cal-nav-btn"
            onClick={() => step(-1)}
            aria-label={t('calendar.prev')}
            title={t('calendar.prev')}
          >
            <PrevIcon size={14} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="cal-nav-btn"
            onClick={() => step(1)}
            aria-label={t('calendar.next')}
            title={t('calendar.next')}
          >
            <NextIcon size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="cal-week" aria-hidden="true">
        {weekdayLabels(weekStart, lang).map((label, index) => (
          <span
            key={label}
            data-weekend={weekendDays.includes((weekStart + index) % 7) ? 'true' : undefined}
          >
            {label}
          </span>
        ))}
      </div>

      <div
        className="cal-grid"
        style={{ gridTemplateRows: `repeat(${grid.weeks}, minmax(0, 1fr))` }}
      >
        {grid.cells.map((cell) => {
          const isToday = cell.key === today.key
          const isSelected = cell.key === selectedKey
          const primaryDay = digits(String(primary === 'gregorian' ? cell.gd : cell.jd))
          const secondaryDay =
            primary === 'gregorian' ? toLocaleDigits(String(cell.jd), 'fa') : String(cell.gd)
          const cellLabel = fullDateLabels(cell, primary, lang).primary
          const isWeekend = weekendDays.includes(cell.weekday)
          return (
            <button
              key={`${cell.key}-${cell.jalaliKey}`}
              type="button"
              className="cal-cell"
              data-dim={cell.inMonth ? undefined : 'true'}
              data-today={isToday ? 'true' : undefined}
              data-weekend={isWeekend ? 'true' : undefined}
              data-selected={isSelected ? 'true' : undefined}
              aria-current={isToday ? 'date' : undefined}
              aria-label={cellLabel}
              aria-pressed={isSelected || undefined}
              onClick={() => setSelectedKey(cell.key)}
            >
              <span className="d1">{primaryDay}</span>
              <span className="d2">{secondaryDay}</span>
            </button>
          )
        })}
      </div>

      {labels && footerCell ? (
        <div className="cal-foot">
          <span title={labels.primary}>{labels.primary}</span>
          <span title={labels.secondary}>{labels.secondary}</span>
        </div>
      ) : null}
    </section>
  )
}
