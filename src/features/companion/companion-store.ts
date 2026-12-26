import { addDaysKey, daysBetweenKeys, parseDateKey } from '@/lib/time'

export const COMPANION_KEY = 'raha.companion'
export const MAX_MOOD_HISTORY_DAYS = 730

export type MoodLevel = 1 | 2 | 3 | 4 | 5
export const MOOD_LEVELS: readonly MoodLevel[] = [1, 2, 3, 4, 5]

export interface CompanionState {
  version: 1
  adoptedAt: string
  moodHistory: Record<string, MoodLevel>
  pets: number
  lastPettedAt?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isMoodLevel(value: unknown): value is MoodLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

export function pruneMoodHistory(
  history: Record<string, MoodLevel>,
  todayKey: string,
  keepDays = MAX_MOOD_HISTORY_DAYS,
): Record<string, MoodLevel> {
  const out: Record<string, MoodLevel> = {}
  for (const [key, mood] of Object.entries(history)) {
    const age = daysBetweenKeys(key, todayKey)
    if (age === null) continue
    if (age > keepDays || age < -1) continue
    out[key] = mood
  }
  return out
}

export function defaultCompanion(todayKey: string): CompanionState {
  return { version: 1, adoptedAt: todayKey, moodHistory: {}, pets: 0 }
}

export function normalizeCompanion(raw: unknown, todayKey: string): CompanionState {
  if (!isRecord(raw)) return defaultCompanion(todayKey)
  const adoptedRaw = typeof raw.adoptedAt === 'string' ? parseDateKey(raw.adoptedAt) : null
  let adoptedAt = adoptedRaw ? (raw.adoptedAt as string) : todayKey
  const adoptedAge = daysBetweenKeys(adoptedAt, todayKey)
  if (adoptedAge === null || adoptedAge < 0) adoptedAt = todayKey

  const history: Record<string, MoodLevel> = {}
  if (isRecord(raw.moodHistory)) {
    for (const [key, mood] of Object.entries(raw.moodHistory)) {
      if (!parseDateKey(key) || !isMoodLevel(mood)) continue
      history[key] = mood
    }
  }
  const petsRaw = typeof raw.pets === 'number' ? raw.pets : 0
  const pets = Number.isFinite(petsRaw) ? Math.min(1_000_000, Math.max(0, Math.round(petsRaw))) : 0
  const lastPettedAt =
    typeof raw.lastPettedAt === 'number' && Number.isFinite(raw.lastPettedAt)
      ? raw.lastPettedAt
      : undefined
  const state: CompanionState = {
    version: 1,
    adoptedAt,
    moodHistory: pruneMoodHistory(history, todayKey),
    pets,
  }
  if (lastPettedAt !== undefined) state.lastPettedAt = lastPettedAt
  return state
}

export function moodCutoffKey(todayKey: string, keepDays = MAX_MOOD_HISTORY_DAYS): string | null {
  return addDaysKey(todayKey, -keepDays)
}
