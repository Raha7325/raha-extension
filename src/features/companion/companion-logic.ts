import type { MessageKey } from '@/lib/i18n/translate'
import { addDaysKey, daysBetweenKeys } from '@/lib/time'
import { type CompanionState, type MoodLevel, pruneMoodHistory } from './companion-store'

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night'

export const PET_REPLY_KEYS = [
  'companion.petReply',
  'companion.petReplyAlt',
  'companion.petReply.3',
  'companion.petReply.4',
  'companion.petReply.5',
  'companion.petReply.6',
  'companion.petReply.7',
  'companion.petReply.8',
] as const satisfies readonly MessageKey[]

export function pickPetReply(
  randomValue = Math.random(),
  previous: MessageKey | null = null,
): MessageKey {
  const clamped = Number.isFinite(randomValue) ? Math.min(0.999999, Math.max(0, randomValue)) : 0
  const index = Math.floor(clamped * PET_REPLY_KEYS.length)
  const candidate = PET_REPLY_KEYS[index] ?? PET_REPLY_KEYS[0]
  if (previous && candidate === previous) {
    return PET_REPLY_KEYS[(index + 1) % PET_REPLY_KEYS.length] ?? candidate
  }
  return candidate
}

export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

export function dayNumber(adoptedAt: string, todayKey: string): number {
  const diff = daysBetweenKeys(adoptedAt, todayKey)
  if (diff === null || diff < 0) return 1
  return diff + 1
}

export interface DayDot {
  key: string
  mood: MoodLevel | null
  isToday: boolean
}

export function lastSevenDays(history: Record<string, MoodLevel>, todayKey: string): DayDot[] {
  const dots: DayDot[] = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = addDaysKey(todayKey, -offset)
    if (!key) continue
    dots.push({ key, mood: history[key] ?? null, isToday: offset === 0 })
  }
  return dots
}

export function bubbleKey(options: {
  hour: number
  todayMood?: MoodLevel
  override?: MessageKey | null
}): MessageKey {
  if (options.override) return options.override
  if (options.todayMood !== undefined && options.todayMood <= 2) return 'companion.checkin'
  return `companion.greeting.${timeOfDay(options.hour)}` as MessageKey
}

export function statusKey(todayMood?: MoodLevel): MessageKey {
  if (todayMood === undefined) return 'companion.status.calm'
  if (todayMood >= 4) return 'companion.status.bright'
  if (todayMood <= 2) return 'companion.status.low'
  return 'companion.status.calm'
}

export function moodMessageKey(mood: MoodLevel): MessageKey {
  return `mood.${mood}` as MessageKey
}

export function withMood(state: CompanionState, todayKey: string, mood: MoodLevel): CompanionState {
  return {
    ...state,
    moodHistory: pruneMoodHistory({ ...state.moodHistory, [todayKey]: mood }, todayKey),
  }
}
