import { toLocaleDigits } from '@/lib/i18n/format'
import type { Lang } from '@/lib/i18n/locales'
import { type MessageKey, translate } from '@/lib/i18n/translate'
import type { ZonedParts } from '@/lib/time'
import { cityFromTimeZone, effectiveTimeZone, timeZoneOffsetLabel } from '@/lib/time'

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening' | 'night'

export function greetingForHour(hour: number): GreetingPeriod {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

export function greetingText(hour: number, userName: string, lang: Lang): string {
  const period = greetingForHour(hour)
  const name = userName.trim()
  const key = (name ? `clock.greetingNamed.${period}` : `clock.greeting.${period}`) as MessageKey
  return translate(lang, key, name ? { name } : undefined)
}

export interface ClockTimeDisplay {
  time: string
  suffix: string | null
}

function two(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatClockTime(
  parts: Pick<ZonedParts, 'hour' | 'minute' | 'second'>,
  options: { use24h: boolean; showSeconds: boolean; lang: Lang },
): ClockTimeDisplay {
  const { use24h, showSeconds, lang } = options
  let hour = parts.hour
  let suffix: string | null = null
  if (!use24h) {
    suffix = hour >= 12 ? translate(lang, 'clock.pm') : translate(lang, 'clock.am')
    hour = hour % 12 || 12
  }
  let text = `${two(hour)}:${two(parts.minute)}`
  if (showSeconds) text += `:${two(parts.second)}`
  return { time: toLocaleDigits(text, lang), suffix }
}

export function timeZoneDisplayLabel(
  timezoneSetting: 'local' | string,
  now: Date,
  lang: Lang,
): string {
  const tz = effectiveTimeZone(timezoneSetting)
  const offset = timeZoneOffsetLabel(tz, now)
  const text = timezoneSetting === 'local' ? offset : `${cityFromTimeZone(tz)} · ${offset}`
  return toLocaleDigits(text, lang)
}
