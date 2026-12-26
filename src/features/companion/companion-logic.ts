import type { MessageKey } from '@/lib/i18n/translate'
import { addDaysKey, daysBetweenKeys } from '@/lib/time'
import { type CompanionState, type MoodLevel, pruneMoodHistory } from './companion-store'

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night'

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
