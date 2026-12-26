import { describe, expect, it } from 'vitest'
import {
  formatNumber,
  formatPercentChange,
  formatRelativeTime,
  toLocaleDigits,
} from '@/lib/i18n/format'
import {
  addDaysKey,
  cityFromTimeZone,
  daysBetweenKeys,
  effectiveTimeZone,
  isValidTimeZone,
  listTimeZones,
  offsetMinutesFromLabel,
  parseDateKey,
  timeZoneOffsetLabel,
  todayKeyIn,
  zonedParts,
} from '@/lib/time'

describe('zonedParts', () => {
  it('formats Asia/Tehran (+3:30) correctly', () => {
    const parts = zonedParts(new Date('2026-12-26T06:11:00Z'), 'Asia/Tehran')
    expect(parts).toMatchObject({
      year: 2026,
      month: 12,
      day: 26,
      hour: 9,
      minute: 41,
      second: 0,
      weekday: 6,
      dateKey: '2026-12-26',
    })
  })

  it('handles cross-midnight differences between zones', () => {
    const instant = new Date('2026-12-26T22:30:00Z')
    expect(zonedParts(instant, 'Asia/Tehran').dateKey).toBe('2026-12-27')
    expect(zonedParts(instant, 'Asia/Tehran').hour).toBe(2)
    expect(zonedParts(instant, 'UTC').dateKey).toBe('2026-12-26')
    expect(zonedParts(instant, 'America/Los_Angeles').dateKey).toBe('2026-12-26')
    expect(zonedParts(instant, 'America/Los_Angeles').hour).toBe(14)
  })

  it('handles DST transitions in New York', () => {
    const before = zonedParts(new Date('2026-03-08T06:30:00Z'), 'America/New_York')
    const after = zonedParts(new Date('2026-03-08T07:30:00Z'), 'America/New_York')
    expect(before.hour).toBe(1)
    expect(after.hour).toBe(3)
    expect(before.dateKey).toBe('2026-03-08')
    expect(after.dateKey).toBe('2026-03-08')
  })

  it('returns a date key for the effective timezone', () => {
    const instant = new Date('2026-12-26T22:30:00Z')
    expect(todayKeyIn('Asia/Tehran', instant)).toBe('2026-12-27')
    expect(todayKeyIn('UTC', instant)).toBe('2026-12-26')
  })
})

describe('timezone helpers', () => {
  it('validates time zones', () => {
    expect(isValidTimeZone('Asia/Tehran')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
    expect(isValidTimeZone(42)).toBe(false)
  })

  it('resolves local and explicit effective time zones', () => {
    expect(effectiveTimeZone('Europe/Berlin')).toBe('Europe/Berlin')
    expect(isValidTimeZone(effectiveTimeZone('local'))).toBe(true)
    expect(isValidTimeZone(effectiveTimeZone('Not/AZone'))).toBe(true)
  })

  it('formats offsets including non-hour zones', () => {
    const winter = new Date('2026-12-26T12:00:00Z')
    expect(timeZoneOffsetLabel('Asia/Tehran', winter)).toBe('GMT+3:30')
    expect(timeZoneOffsetLabel('America/New_York', winter)).toBe('GMT-5')
    expect(timeZoneOffsetLabel('Asia/Kathmandu', winter)).toBe('GMT+5:45')
    expect(timeZoneOffsetLabel('UTC', winter)).toBe('GMT')
    expect(offsetMinutesFromLabel('GMT+3:30')).toBe(210)
    expect(offsetMinutesFromLabel('GMT-5')).toBe(-300)
    expect(offsetMinutesFromLabel('GMT+5:45')).toBe(345)
    expect(offsetMinutesFromLabel('GMT')).toBe(0)
  })

  it('lists zones sorted by offset and includes known cities', () => {
    const zones = listTimeZones(new Date('2026-12-26T12:00:00Z'))
    expect(zones.length).toBeGreaterThan(10)
    const tehran = zones.find((zone) => zone.id === 'Asia/Tehran')
    expect(tehran).toMatchObject({ city: 'Tehran', offsetLabel: 'GMT+3:30', offsetMinutes: 210 })
    const offsets = zones.map((zone) => zone.offsetMinutes)
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
    expect(cityFromTimeZone('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
  })
})

describe('date keys', () => {
  it('parses valid keys and rejects impossible dates', () => {
    expect(parseDateKey('2026-12-26')).toEqual({ year: 2026, month: 12, day: 26 })
    expect(parseDateKey('2026-02-30')).toBeNull()
    expect(parseDateKey('26-12-2026')).toBeNull()
    expect(parseDateKey('2026-13-01')).toBeNull()
  })

  it('counts days across months, years and leap days', () => {
    expect(daysBetweenKeys('2026-12-26', '2027-01-01')).toBe(6)
    expect(daysBetweenKeys('2028-02-28', '2028-03-01')).toBe(2)
    expect(daysBetweenKeys('2026-12-26', '2026-12-26')).toBe(0)
    expect(daysBetweenKeys('bad', '2026-12-26')).toBeNull()
  })

  it('adds days across boundaries', () => {
    expect(addDaysKey('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDaysKey('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDaysKey('2026-01-01', -1)).toBe('2025-12-31')
    expect(addDaysKey('nope', 1)).toBeNull()
  })
})

describe('number, percent and time formatting', () => {
  it('uses Persian digits and separators for fa', () => {
    expect(toLocaleDigits('09:41', 'fa')).toBe('۰۹:۴۱')
    expect(toLocaleDigits('09:41', 'en')).toBe('09:41')
    expect(formatNumber(1234.5, 'fa', { minimumFractionDigits: 2 })).toContain('٫')
    expect(formatPercentChange(0.1234, 'en')).toBe('+0.12%')
    expect(formatPercentChange(-0.1234, 'fa')).toContain('−')
    expect(formatPercentChange(-0.1234, 'fa')).toContain('٪')
    expect(formatPercentChange(null, 'en')).toBe('—')
  })

  it('formats relative time in both languages', () => {
    const now = Date.parse('2026-12-26T12:00:00Z')
    expect(formatRelativeTime(now - 2 * 3600 * 1000, now, 'en')).toContain('2')
    expect(formatRelativeTime(now - 2 * 3600 * 1000, now, 'en')).toContain('ago')
    expect(formatRelativeTime(now - 2 * 3600 * 1000, now, 'fa')).toContain('۲')
    expect(formatRelativeTime(now + 5000, now, 'en')).toBeTruthy()
  })
})
