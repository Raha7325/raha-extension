import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js'
import {
  JALALI_MONTHS_FA,
  JALALI_MONTHS_LATIN,
  WEEKDAYS_LONG_EN,
  WEEKDAYS_LONG_FA,
  WEEKDAYS_SHORT_EN,
  WEEKDAYS_SHORT_FA,
} from '@/lib/i18n/calendar-data'
import { toLocaleDigits } from '@/lib/i18n/format'
import type { Lang } from '@/lib/i18n/locales'
import { pad2, type ZonedParts } from '@/lib/time'

export type CalendarSystem = 'gregorian' | 'jalali'
export type CalendarPrimarySetting = 'auto' | CalendarSystem
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type WeekStartSetting = 'auto' | WeekStart

export interface DayCell {
  gy: number
  gm: number
  gd: number
  jy: number
  jm: number
  jd: number
  weekday: number
  inMonth: boolean
  key: string
  jalaliKey: string
}

export interface MonthGrid {
  system: CalendarSystem
  year: number
  month: number
  weekStart: WeekStart
  cells: DayCell[]
  weeks: number
}

export function gregorianKey(gy: number, gm: number, gd: number): string {
  return `${String(gy).padStart(4, '0')}-${pad2(gm)}-${pad2(gd)}`
}

export function jalaliKey(jy: number, jm: number, jd: number): string {
  return `${jy}-${pad2(jm)}-${pad2(jd)}`
}

function makeCellFromDate(date: Date): DayCell {
  const gy = date.getFullYear()
  const gm = date.getMonth() + 1
  const gd = date.getDate()
  const weekday = date.getDay()
  const j = toJalaali(gy, gm, gd)
  return {
    gy,
    gm,
    gd,
    jy: j.jy,
    jm: j.jm,
    jd: j.jd,
    weekday,
    inMonth: false,
    key: gregorianKey(gy, gm, gd),
    jalaliKey: jalaliKey(j.jy, j.jm, j.jd),
  }
}

export function resolvePrimaryCalendar(
  setting: CalendarPrimarySetting,
  lang: Lang,
): CalendarSystem {
  if (setting === 'gregorian' || setting === 'jalali') return setting
  return lang === 'fa' ? 'jalali' : 'gregorian'
}

export function weekStartForLang(lang: Lang): WeekStart {
  return lang === 'fa' ? 6 : 1
}

export function resolveWeekStart(setting: WeekStartSetting, lang: Lang): WeekStart {
  return setting === 'auto' ? weekStartForLang(lang) : setting
}

export function buildGregorianMonth(year: number, month: number, weekStart: WeekStart): MonthGrid {
  const first = new Date(year, month - 1, 1, 12)
  const offset = (first.getDay() - weekStart + 7) % 7
  const daysInMonth = new Date(year, month, 0).getDate()
  const total = Math.ceil((offset + daysInMonth) / 7) * 7
  const cells: DayCell[] = []
  for (let i = 0; i < total; i += 1) {
    const date = new Date(year, month - 1, 1 - offset + i, 12)
    const cell = makeCellFromDate(date)
    cell.inMonth = cell.gy === year && cell.gm === month
    cells.push(cell)
  }
  return { system: 'gregorian', year, month, weekStart, cells, weeks: total / 7 }
}

export function buildJalaliMonth(jy: number, jm: number, weekStart: WeekStart): MonthGrid {
  const length = jalaaliMonthLength(jy, jm)
  const start = toGregorian(jy, jm, 1)
  const first = new Date(start.gy, start.gm - 1, start.gd, 12)
  const offset = (first.getDay() - weekStart + 7) % 7
  const total = Math.ceil((offset + length) / 7) * 7
  const cells: DayCell[] = []
  for (let i = 0; i < total; i += 1) {
    const date = new Date(start.gy, start.gm - 1, start.gd - offset + i, 12)
    const cell = makeCellFromDate(date)
    cell.inMonth = cell.jy === jy && cell.jm === jm
    cells.push(cell)
  }
  return { system: 'jalali', year: jy, month: jm, weekStart, cells, weeks: total / 7 }
}

export function shiftMonth(
  system: CalendarSystem,
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  if (system !== 'gregorian' && system !== 'jalali') return { year, month }
  const total = year * 12 + (month - 1) + delta
  const nextYear = Math.floor(total / 12)
  const nextMonth = (((total % 12) + 12) % 12) + 1
  return { year: nextYear, month: nextMonth }
}

export interface TodayInfo {
  gy: number
  gm: number
  gd: number
  jy: number
  jm: number
  jd: number
  key: string
  jalaliKey: string
}

export function todayInfoFromParts(parts: Pick<ZonedParts, 'year' | 'month' | 'day'>): TodayInfo {
  const j = toJalaali(parts.year, parts.month, parts.day)
  return {
    gy: parts.year,
    gm: parts.month,
    gd: parts.day,
    jy: j.jy,
    jm: j.jm,
    jd: j.jd,
    key: gregorianKey(parts.year, parts.month, parts.day),
    jalaliKey: jalaliKey(j.jy, j.jm, j.jd),
  }
}

export function currentMonthFor(
  system: CalendarSystem,
  parts: Pick<ZonedParts, 'year' | 'month' | 'day'>,
): { year: number; month: number } {
  if (system === 'gregorian') return { year: parts.year, month: parts.month }
  const j = toJalaali(parts.year, parts.month, parts.day)
  return { year: j.jy, month: j.jm }
}

export function weekdayLabels(weekStart: WeekStart, lang: Lang): string[] {
  const source = lang === 'fa' ? WEEKDAYS_SHORT_FA : WEEKDAYS_SHORT_EN
  const labels: string[] = []
  for (let i = 0; i < 7; i += 1) labels.push(source[(weekStart + i) % 7] ?? '')
  return labels
}

export function weekdayLongLabels(weekStart: WeekStart, lang: Lang): string[] {
  const source = lang === 'fa' ? WEEKDAYS_LONG_FA : WEEKDAYS_LONG_EN
  const labels: string[] = []
  for (let i = 0; i < 7; i += 1) labels.push(source[(weekStart + i) % 7] ?? '')
  return labels
}

function weekdayLong(weekday: number, lang: Lang): string {
  const source = lang === 'fa' ? WEEKDAYS_LONG_FA : WEEKDAYS_LONG_EN
  return source[weekday] ?? ''
}

function gregorianLocale(lang: Lang): string {
  return lang === 'fa' ? 'fa-IR-u-ca-gregory' : 'en-US'
}

function safeIntl(date: Date, lang: Lang, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat(gregorianLocale(lang), options).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-US', options).format(date)
  }
}

function formatJalaliDate(
  jy: number,
  jm: number,
  jd: number,
  weekday: number,
  lang: Lang,
  includeYear: boolean,
): string {
  if (lang === 'fa') {
    const day = toLocaleDigits(String(jd), 'fa')
    const year = toLocaleDigits(String(jy), 'fa')
    const month = JALALI_MONTHS_FA[jm - 1] ?? ''
    return `${weekdayLong(weekday, 'fa')} ${day} ${month}${includeYear ? ` ${year}` : ''}`
  }
  const month = JALALI_MONTHS_LATIN[jm - 1] ?? ''
  return `${weekdayLong(weekday, 'en')}, ${jd} ${month}${includeYear ? ` ${jy}` : ''}`
}

export function monthTitle(
  system: CalendarSystem,
  year: number,
  month: number,
  lang: Lang,
): string {
  if (system === 'gregorian') {
    return safeIntl(new Date(year, month - 1, 15, 12), lang, { month: 'long', year: 'numeric' })
  }
  if (lang === 'fa') {
    const y = toLocaleDigits(String(year), 'fa')
    return `${JALALI_MONTHS_FA[month - 1] ?? ''} ${y}`
  }
  return `${JALALI_MONTHS_LATIN[month - 1] ?? ''} ${year}`
}

export function secondaryRangeLabel(
  system: CalendarSystem,
  year: number,
  month: number,
  lang: Lang,
): string {
  if (system === 'gregorian') {
    const first = toJalaali(year, month, 1)
    const lastDay = new Date(year, month, 0).getDate()
    const last = toJalaali(year, month, lastDay)
    const names = lang === 'fa' ? JALALI_MONTHS_FA : JALALI_MONTHS_LATIN
    const fmtYear = (y: number) => (lang === 'fa' ? toLocaleDigits(String(y), 'fa') : String(y))
    if (first.jy === last.jy && first.jm === last.jm) {
      return `${names[first.jm - 1] ?? ''} ${fmtYear(first.jy)}`
    }
    if (first.jy === last.jy) {
      return `${names[first.jm - 1] ?? ''} – ${names[last.jm - 1] ?? ''} ${fmtYear(first.jy)}`
    }
    return `${names[first.jm - 1] ?? ''} ${fmtYear(first.jy)} – ${names[last.jm - 1] ?? ''} ${fmtYear(last.jy)}`
  }

  const start = toGregorian(year, month, 1)
  const end = toGregorian(year, month, jalaaliMonthLength(year, month))
  const opts: Intl.DateTimeFormatOptions = {
    month: lang === 'en' ? 'short' : 'long',
    year: 'numeric',
  }
  const a = safeIntl(new Date(start.gy, start.gm - 1, start.gd, 12), lang, opts)
  const b = safeIntl(new Date(end.gy, end.gm - 1, end.gd, 12), lang, opts)
  return a === b ? a : `${a} – ${b}`
}

function gregorianDateOf(cell: Pick<DayCell, 'gy' | 'gm' | 'gd'>): Date {
  return new Date(cell.gy, cell.gm - 1, cell.gd, 12)
}

export function fullDateLabels(
  cell: Pick<DayCell, 'gy' | 'gm' | 'gd' | 'jy' | 'jm' | 'jd' | 'weekday'>,
  system: CalendarSystem,
  lang: Lang,
): { primary: string; secondary: string } {
  const date = gregorianDateOf(cell)
  const gregorianPrimary = safeIntl(date, lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const gregorianSecondary = safeIntl(date, lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const jalaliPrimary = formatJalaliDate(cell.jy, cell.jm, cell.jd, cell.weekday, lang, true)
  const jalaliSecondary = formatJalaliShort(cell.jy, cell.jm, cell.jd, lang)
  return system === 'gregorian'
    ? { primary: gregorianPrimary, secondary: jalaliSecondary }
    : { primary: jalaliPrimary, secondary: gregorianSecondary }
}

function formatJalaliShort(jy: number, jm: number, jd: number, lang: Lang): string {
  if (lang === 'fa') {
    return `${toLocaleDigits(String(jd), 'fa')} ${JALALI_MONTHS_FA[jm - 1] ?? ''} ${toLocaleDigits(String(jy), 'fa')}`
  }
  return `${jd} ${JALALI_MONTHS_LATIN[jm - 1] ?? ''} ${jy}`
}

export function clockDateLabels(
  cell: Pick<DayCell, 'gy' | 'gm' | 'gd' | 'jy' | 'jm' | 'jd' | 'weekday'>,
  system: CalendarSystem,
  lang: Lang,
): { primary: string; secondary: string } {
  const date = gregorianDateOf(cell)
  if (system === 'gregorian') {
    const primary = safeIntl(date, lang, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    return { primary, secondary: formatJalaliShort(cell.jy, cell.jm, cell.jd, lang) }
  }
  const primary = formatJalaliDate(cell.jy, cell.jm, cell.jd, cell.weekday, lang, true)
  const secondary = safeIntl(date, lang, { day: 'numeric', month: 'long' })
  return { primary, secondary }
}
