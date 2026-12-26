export interface ZonedParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  weekday: number
  dateKey: string
}

export interface TimeZoneOption {
  id: string
  city: string
  offsetLabel: string
  offsetMinutes: number
}

export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 80) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(0)
    return true
  } catch {
    return false
  }
}

export function systemTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function effectiveTimeZone(setting: 'local' | string | undefined): string {
  if (setting && setting !== 'local' && isValidTimeZone(setting)) return setting
  return systemTimeZone()
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function zonedParts(now: Date, tz: string): ZonedParts {
  const zone = isValidTimeZone(tz) ? tz : systemTimeZone()
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
  } catch {
    parts = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
  }
  const lookup: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') lookup[part.type] = part.value
  }
  const year = Number(lookup.year)
  const month = Number(lookup.month)
  const day = Number(lookup.day)
  const hour = Number(lookup.hour === '24' ? '0' : lookup.hour)
  const minute = Number(lookup.minute)
  const second = Number(lookup.second)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    dateKey: `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`,
  }
}

export function todayKeyIn(tz: string, now: Date = new Date()): string {
  return zonedParts(now, tz).dateKey
}

export function dateKeyOf(parts: Pick<ZonedParts, 'year' | 'month' | 'day'>): string {
  return `${String(parts.year).padStart(4, '0')}-${pad2(parts.month)}-${pad2(parts.day)}`
}

export function parseDateKey(key: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

function dateKeyToUtcMs(key: string): number | null {
  const parsed = parseDateKey(key)
  if (!parsed) return null
  return Date.UTC(parsed.year, parsed.month - 1, parsed.day)
}

export function daysBetweenKeys(fromKey: string, toKey: string): number | null {
  const from = dateKeyToUtcMs(fromKey)
  const to = dateKeyToUtcMs(toKey)
  if (from === null || to === null) return null
  return Math.round((to - from) / 86_400_000)
}

export function addDaysKey(key: string, days: number): string | null {
  const ms = dateKeyToUtcMs(key)
  if (ms === null) return null
  const date = new Date(ms + days * 86_400_000)
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

export function timeZoneOffsetLabel(tz: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(now)
    const zone = (parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT')
      .replace(/\s+/g, '')
      .replace('UTC', 'GMT')
    return /^GMT[+-]0(?::00)?$/.test(zone) ? 'GMT' : zone
  } catch {
    return 'GMT'
  }
}

export function offsetMinutesFromLabel(label: string): number {
  const match = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(label)
  if (!match) return 0
  const sign = match[1] === '-' ? -1 : 1
  const hours = Number(match[2] ?? 0)
  const minutes = Number(match[3] ?? 0)
  return sign * (hours * 60 + minutes)
}

export function cityFromTimeZone(id: string): string {
  const parts = id.split('/')
  const last = parts[parts.length - 1] ?? id
  return last.replace(/_/g, ' ')
}

export function listTimeZones(now: Date = new Date()): TimeZoneOption[] {
  let ids: string[] = []
  try {
    const supported = (
      Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
    ).supportedValuesOf?.('timeZone')
    ids = supported && supported.length > 0 ? supported : FALLBACK_ZONES
  } catch {
    ids = FALLBACK_ZONES
  }
  if (!ids.includes('UTC')) ids = [...ids, 'UTC']
  return ids
    .filter((id) => isValidTimeZone(id))
    .map((id) => {
      const offsetLabel = timeZoneOffsetLabel(id, now)
      return {
        id,
        city: cityFromTimeZone(id),
        offsetLabel,
        offsetMinutes: offsetMinutesFromLabel(offsetLabel),
      }
    })
    .sort((a, b) => a.offsetMinutes - b.offsetMinutes || a.city.localeCompare(b.city))
}

const FALLBACK_ZONES = [
  'UTC',
  'Asia/Tehran',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Australia/Sydney',
]
