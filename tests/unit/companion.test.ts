import { describe, expect, it } from 'vitest'
import {
  bubbleKey,
  dayNumber,
  lastSevenDays,
  moodMessageKey,
  PET_REPLY_KEYS,
  pickPetReply,
  statusKey,
  timeOfDay,
  withMood,
} from '@/features/companion/companion-logic'
import { defaultCompanion, type MoodLevel } from '@/features/companion/companion-store'

describe('companion logic', () => {
  it('derives time of day periods', () => {
    expect(timeOfDay(4)).toBe('night')
    expect(timeOfDay(5)).toBe('morning')
    expect(timeOfDay(11)).toBe('morning')
    expect(timeOfDay(12)).toBe('afternoon')
    expect(timeOfDay(16)).toBe('afternoon')
    expect(timeOfDay(17)).toBe('evening')
    expect(timeOfDay(21)).toBe('evening')
    expect(timeOfDay(22)).toBe('night')
  })

  it('counts days together inclusively', () => {
    expect(dayNumber('2026-12-26', '2026-12-26')).toBe(1)
    expect(dayNumber('2026-12-01', '2026-12-26')).toBe(26)
    expect(dayNumber('2026-12-26', '2027-01-02')).toBe(8)
    expect(dayNumber('bad-date', '2026-12-26')).toBe(1)
    expect(dayNumber('2026-12-26', '2026-12-01')).toBe(1)
  })

  it('selects a bubble line by mood, time and override', () => {
    expect(bubbleKey({ hour: 9 })).toBe('companion.greeting.morning')
    expect(bubbleKey({ hour: 13 })).toBe('companion.greeting.afternoon')
    expect(bubbleKey({ hour: 19 })).toBe('companion.greeting.evening')
    expect(bubbleKey({ hour: 23 })).toBe('companion.greeting.night')
    expect(bubbleKey({ hour: 9, todayMood: 1 })).toBe('companion.checkin')
    expect(bubbleKey({ hour: 9, todayMood: 2 })).toBe('companion.checkin')
    expect(bubbleKey({ hour: 9, todayMood: 4 })).toBe('companion.greeting.morning')
    expect(bubbleKey({ hour: 9, override: 'companion.petReply' })).toBe('companion.petReply')
  })

  it('picks a random pet reply from the full list without repeating the previous one', () => {
    expect(new Set(PET_REPLY_KEYS).size).toBe(PET_REPLY_KEYS.length)
    expect(PET_REPLY_KEYS.length).toBeGreaterThanOrEqual(8)
    expect(pickPetReply(0)).toBe(PET_REPLY_KEYS[0])
    expect(pickPetReply(0.999999)).toBe(PET_REPLY_KEYS[PET_REPLY_KEYS.length - 1])
    expect(pickPetReply(Number.NaN)).toBe(PET_REPLY_KEYS[0])
    expect(pickPetReply(-1)).toBe(PET_REPLY_KEYS[0])
    expect(pickPetReply(0.999999, PET_REPLY_KEYS[PET_REPLY_KEYS.length - 1])).toBe(
      PET_REPLY_KEYS[0],
    )
    for (let i = 0; i < PET_REPLY_KEYS.length; i += 1) {
      const first = pickPetReply(i / PET_REPLY_KEYS.length)
      const second = pickPetReply(i / PET_REPLY_KEYS.length, first)
      expect(second).not.toBe(first)
    }
  })

  it('selects status and mood labels', () => {
    expect(statusKey(undefined)).toBe('companion.status.calm')
    expect(statusKey(5)).toBe('companion.status.bright')
    expect(statusKey(4)).toBe('companion.status.bright')
    expect(statusKey(3)).toBe('companion.status.calm')
    expect(statusKey(2)).toBe('companion.status.low')
    expect(moodMessageKey(4)).toBe('mood.4')
  })

  it('builds the last seven days oldest first', () => {
    const history: Record<string, MoodLevel> = {
      '2026-12-26': 5,
      '2026-12-24': 2,
      '2026-12-19': 1, // outside the window
    }
    const dots = lastSevenDays(history, '2026-12-26')
    expect(dots.map((dot) => dot.key)).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
    ])
    expect(dots[0]?.mood).toBeNull()
    expect(dots[4]?.mood).toBe(2)
    expect(dots[6]).toEqual({ key: '2026-12-26', mood: 5, isToday: true })
  })

  it('records a mood for today without touching other days', () => {
    const state = defaultCompanion('2026-12-20')
    const updated = withMood(state, '2026-12-26', 4)
    expect(updated.moodHistory).toEqual({ '2026-12-26': 4 })
    expect(state.moodHistory).toEqual({})
    expect(withMood(updated, '2026-12-26', 2).moodHistory['2026-12-26']).toBe(2)
  })
})
