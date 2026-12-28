import { toJalaali } from 'jalaali-js'
import { describe, expect, it } from 'vitest'
import {
  buildGregorianMonth,
  buildJalaliMonth,
  clockDateLabels,
  currentMonthFor,
  fullDateLabels,
  monthTitle,
  resolvePrimaryCalendar,
  resolveWeekStart,
  secondaryRangeLabel,
  shiftMonth,
  todayInfoFromParts,
  weekdayLabels,
  weekdayLongLabels,
  weekStartForLang,
} from '@/features/calendar/calendar-logic'
import {
  formatClockTime,
  greetingForHour,
  greetingText,
  timeZoneDisplayLabel,
} from '@/features/clock/clock-logic'
import { zonedParts } from '@/lib/time'

describe('clock logic', () => {
  it('picks greeting periods by hour', () => {
    expect(greetingForHour(4)).toBe('night')
    expect(greetingForHour(5)).toBe('morning')
    expect(greetingForHour(11)).toBe('morning')
    expect(greetingForHour(12)).toBe('afternoon')
    expect(greetingForHour(16)).toBe('afternoon')
    expect(greetingForHour(17)).toBe('evening')
    expect(greetingForHour(21)).toBe('evening')
    expect(greetingForHour(22)).toBe('night')
  })

  it('greets with and without a name in both languages', () => {
    expect(greetingText(9, '', 'en')).toBe('Good morning')
    expect(greetingText(9, 'Sara', 'en')).toBe('Good morning, Sara')
    expect(greetingText(9, '', 'fa')).toBe('صبح بخیر')
    expect(greetingText(9, 'سارا', 'fa')).toBe('صبح بخیر، سارا')
    expect(greetingText(20, '', 'fa')).toBe('عصر بخیر')
  })

  it('formats 24h and 12h times with localized digits and seconds', () => {
    const parts = { hour: 0, minute: 5, second: 9 }
    expect(formatClockTime(parts, { use24h: true, showSeconds: false, lang: 'en' })).toEqual({
      time: '00:05',
      suffix: null,
    })
    expect(formatClockTime(parts, { use24h: true, showSeconds: true, lang: 'fa' })).toEqual({
      time: '۰۰:۰۵:۰۹',
      suffix: null,
    })
    expect(
      formatClockTime(
        { hour: 13, minute: 41, second: 0 },
        { use24h: false, showSeconds: false, lang: 'en' },
      ),
    ).toEqual({
      time: '01:41',
      suffix: 'PM',
    })
    expect(
      formatClockTime(
        { hour: 0, minute: 41, second: 0 },
        { use24h: false, showSeconds: false, lang: 'fa' },
      ),
    ).toEqual({
      time: '۱۲:۴۱',
      suffix: 'ق.ظ',
    })
    expect(
      formatClockTime(
        { hour: 12, minute: 0, second: 0 },
        { use24h: false, showSeconds: false, lang: 'fa' },
      ),
    ).toEqual({
      time: '۱۲:۰۰',
      suffix: 'ب.ظ',
    })
  })

  it('labels local and chosen time zones', () => {
    const winter = new Date('2026-12-26T12:00:00Z')
    expect(timeZoneDisplayLabel('Asia/Tehran', winter, 'en')).toBe('Tehran · GMT+3:30')
    expect(timeZoneDisplayLabel('Asia/Tehran', winter, 'fa')).toBe('Tehran · GMT+۳:۳۰')
    expect(timeZoneDisplayLabel('local', winter, 'en')).toMatch(/^GMT/)
  })
})

describe('calendar logic', () => {
  it('resolves primary calendar and week start from language', () => {
    expect(resolvePrimaryCalendar('auto', 'en')).toBe('gregorian')
    expect(resolvePrimaryCalendar('auto', 'fa')).toBe('jalali')
    expect(resolvePrimaryCalendar('jalali', 'en')).toBe('jalali')
    expect(resolvePrimaryCalendar('gregorian', 'fa')).toBe('gregorian')
    expect(weekStartForLang('en')).toBe(1)
    expect(weekStartForLang('fa')).toBe(6)
    expect(resolveWeekStart('auto', 'en')).toBe(1)
    expect(resolveWeekStart('auto', 'fa')).toBe(6)
  })

  it('builds calendar grids starting on any chosen weekday', () => {
    const gregorian = buildGregorianMonth(2026, 12, 0)
    expect(gregorian.weekStart).toBe(0)
    expect(gregorian.cells[0]).toMatchObject({
      gy: 2026,
      gm: 11,
      gd: 29,
      weekday: 0,
      inMonth: false,
    })
    expect(gregorian.cells.find((cell) => cell.key === '2026-12-01')).toMatchObject({
      weekday: 2,
      inMonth: true,
    })
    const jalali = buildJalaliMonth(1405, 10, 0)
    expect(jalali.weekStart).toBe(0)
    expect(jalali.cells[0]?.weekday).toBe(0)
    expect(jalali.cells.filter((cell) => cell.inMonth)).toHaveLength(30)
    expect(weekdayLabels(0, 'en')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(weekdayLongLabels(0, 'fa')[0]).toBe('یکشنبه')
  })

  it('builds December 2026 (Monday-first) with dual dates', () => {
    const grid = buildGregorianMonth(2026, 12, 1)
    expect(grid.weeks).toBe(5)
    expect(grid.cells).toHaveLength(35)
    expect(grid.cells[0]).toMatchObject({
      gy: 2026,
      gm: 11,
      gd: 30,
      jy: 1405,
      jm: 9,
      jd: 9,
      inMonth: false,
    })
    expect(grid.cells[1]).toMatchObject({
      gy: 2026,
      gm: 12,
      gd: 1,
      jy: 1405,
      jm: 9,
      jd: 10,
      weekday: 2,
      inMonth: true,
    })
    const today = grid.cells.find((cell) => cell.key === '2026-12-26')
    expect(today).toMatchObject({ jy: 1405, jm: 10, jd: 5, weekday: 6, inMonth: true })
    expect(grid.cells[34]).toMatchObject({ gy: 2027, gm: 1, gd: 3, inMonth: false })
  })

  it('builds a six-week month and leap February 2028', () => {
    const march2026 = buildGregorianMonth(2026, 3, 1)
    expect(march2026.weeks).toBe(6)
    expect(march2026.cells.filter((cell) => cell.inMonth)).toHaveLength(31)
    const feb2026 = buildGregorianMonth(2026, 2, 1)
    expect(feb2026.weeks).toBe(5)
    expect(feb2026.cells.filter((cell) => cell.inMonth)).toHaveLength(28)
    const feb2028 = buildGregorianMonth(2028, 2, 1)
    const inMonth = feb2028.cells.filter((cell) => cell.inMonth)
    expect(inMonth).toHaveLength(29)
    expect(inMonth[28]).toMatchObject({ gy: 2028, gm: 2, gd: 29 })
    expect(inMonth[28]?.jy).toBe(1406)
  })

  it('builds Dey 1405 with Saturday-first week and Gregorian sub-numbers', () => {
    const grid = buildJalaliMonth(1405, 10, 6)
    expect(grid.weeks).toBe(5)
    expect(grid.cells).toHaveLength(35)
    const first = grid.cells.find((cell) => cell.jy === 1405 && cell.jm === 10 && cell.jd === 1)
    expect(first).toMatchObject({ gy: 2026, gm: 12, gd: 22, weekday: 2, inMonth: true })
    const today = grid.cells.find((cell) => cell.jy === 1405 && cell.jm === 10 && cell.jd === 5)
    expect(today).toMatchObject({ key: '2026-12-26', weekday: 6, inMonth: true })
    expect(grid.cells.filter((cell) => cell.inMonth)).toHaveLength(30)
  })

  it('handles leap Esfand length', () => {
    const leap = buildJalaliMonth(1403, 12, 6)
    expect(leap.cells.filter((cell) => cell.inMonth)).toHaveLength(30)
    const common = buildJalaliMonth(1404, 12, 6)
    expect(common.cells.filter((cell) => cell.inMonth)).toHaveLength(29)
    expect(toJalaali(2025, 3, 20)).toMatchObject({ jy: 1403, jm: 12, jd: 30 })
  })

  it('shifts months across year boundaries in both calendars', () => {
    expect(shiftMonth('gregorian', 2026, 12, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth('gregorian', 2027, 1, -1)).toEqual({ year: 2026, month: 12 })
    expect(shiftMonth('jalali', 1405, 12, 1)).toEqual({ year: 1406, month: 1 })
    expect(shiftMonth('jalali', 1406, 1, -1)).toEqual({ year: 1405, month: 12 })
    expect(shiftMonth('ordinal' as never, 0, 0, 0)).toBeDefined()
  })

  it('computes today and current months from zoned parts', () => {
    const parts = zonedParts(new Date('2026-12-26T18:30:00Z'), 'Asia/Tehran') // 22:00 local, still Dec 26
    const info = todayInfoFromParts(parts)
    expect(info).toMatchObject({
      gy: 2026,
      gm: 12,
      gd: 26,
      jy: 1405,
      jm: 10,
      jd: 5,
      key: '2026-12-26',
    })
    expect(currentMonthFor('gregorian', parts)).toEqual({ year: 2026, month: 12 })
    expect(currentMonthFor('jalali', parts)).toEqual({ year: 1405, month: 10 })
    const late = zonedParts(new Date('2026-12-26T21:00:00Z'), 'Asia/Tehran') // 00:30 next day
    expect(todayInfoFromParts(late).jy).toBe(1405)
    expect(todayInfoFromParts(late).jd).toBe(6)
    expect(currentMonthFor('gregorian', late)).toEqual({ year: 2026, month: 12 })
  })

  it('titles months and secondary ranges in both languages', () => {
    expect(monthTitle('gregorian', 2026, 12, 'en')).toBe('December 2026')
    expect(monthTitle('gregorian', 2026, 12, 'fa')).toContain('۲۰۲۶')
    expect(monthTitle('jalali', 1405, 10, 'fa')).toBe('دی ۱۴۰۵')
    expect(monthTitle('jalali', 1405, 10, 'en')).toBe('Dey 1405')
    expect(secondaryRangeLabel('gregorian', 2026, 12, 'en')).toBe('Azar – Dey 1405')
    expect(secondaryRangeLabel('gregorian', 2026, 12, 'fa')).toBe('آذر – دی ۱۴۰۵')
    expect(secondaryRangeLabel('gregorian', 2026, 1, 'en')).toBe('Dey – Bahman 1404')
    expect(secondaryRangeLabel('jalali', 1405, 10, 'en')).toBe('Dec 2026 – Jan 2027')
    expect(secondaryRangeLabel('jalali', 1405, 10, 'fa')).toContain('۲۰۲۶')
    expect(secondaryRangeLabel('jalali', 1405, 10, 'fa')).toContain('۲۰۲۷')
  })

  it('labels weekdays in week-start order', () => {
    expect(weekdayLabels(1, 'en')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(weekdayLabels(6, 'fa')).toEqual(['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'])
    expect(weekdayLongLabels(1, 'en')).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ])
    expect(weekdayLongLabels(6, 'fa')[0]).toBe('شنبه')
    expect(weekdayLongLabels(6, 'fa')[6]).toBe('جمعه')
  })

  it('formats full day labels for both primaries', () => {
    let cell = null
    for (const candidate of buildGregorianMonth(2026, 12, 1).cells) {
      if (candidate.key === '2026-12-26') cell = candidate
    }
    expect(cell).not.toBeNull()
    if (!cell) return
    const enGreg = fullDateLabels(cell, 'gregorian', 'en')
    expect(enGreg.primary).toBe('Saturday, December 26, 2026')
    expect(enGreg.secondary).toBe('5 Dey 1405')
    const faGreg = fullDateLabels(cell, 'gregorian', 'fa')
    expect(faGreg.primary).toContain('۲۰۲۶')
    expect(faGreg.secondary).toBe('۵ دی ۱۴۰۵')
    const faJalali = fullDateLabels(cell, 'jalali', 'fa')
    expect(faJalali.primary).toBe('شنبه ۵ دی ۱۴۰۵')
    expect(faJalali.secondary).toContain('۲۰۲۶')
    expect(faJalali.secondary).not.toContain('شنبه')
    const enJalali = fullDateLabels(cell, 'jalali', 'en')
    expect(enJalali.primary).toBe('Saturday, 5 Dey 1405')
    expect(enJalali.secondary).toBe('December 26, 2026')
  })

  it('formats compact clock date labels', () => {
    let cell = null
    for (const candidate of buildGregorianMonth(2026, 12, 1).cells) {
      if (candidate.key === '2026-12-26') cell = candidate
    }
    if (!cell) throw new Error('cell missing')
    expect(clockDateLabels(cell, 'gregorian', 'en')).toEqual({
      primary: 'Saturday, December 26',
      secondary: '5 Dey 1405',
    })
    expect(clockDateLabels(cell, 'jalali', 'fa')).toEqual({
      primary: 'شنبه ۵ دی ۱۴۰۵',
      secondary: '۲۶ دسامبر',
    })
  })
})
