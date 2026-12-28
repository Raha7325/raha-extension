import { Heart, Pencil } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useNow } from '@/lib/hooks/useNow'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { readRaw, useStorageSlice } from '@/lib/storage'
import { effectiveTimeZone, zonedParts } from '@/lib/time'
import { CatArt } from './CatArt'
import { CockatielArt } from './CockatielArt'
import { CompanionDialog } from './CompanionDialog'
import {
  bubbleKey,
  dayNumber,
  lastSevenDays,
  moodMessageKey,
  pickPetReply,
  statusKey,
  withMood,
} from './companion-logic'
import { COMPANION_KEY, type MoodLevel, normalizeCompanion } from './companion-store'
import { DogArt } from './DogArt'
import { MoodFaces } from './MoodFaces'

const HEART_COUNT = 5
const HEART_SLOTS = ['heart-a', 'heart-b', 'heart-c', 'heart-d', 'heart-e'] as const

export function CompanionCard() {
  const { settings } = useSettings()
  const { t, n } = useI18n()
  const now = useNow('minute')
  const timezone = effectiveTimeZone(settings.clock.timezone)
  const parts = zonedParts(now, timezone)
  const todayKey = parts.dateKey
  const normalize = useCallback((raw: unknown) => normalizeCompanion(raw, todayKey), [todayKey])
  const companionSlice = useStorageSlice(COMPANION_KEY, normalize)
  const state = companionSlice.value
  const initializedRef = useRef(false)

  useEffect(() => {
    if (!companionSlice.ready || initializedRef.current) return
    initializedRef.current = true
    void readRaw(COMPANION_KEY).then((raw) => {
      if (raw === undefined) companionSlice.setValue((previous) => ({ ...previous }))
    })
  }, [companionSlice])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [heartBurst, setHeartBurst] = useState(0)
  const [reply, setReply] = useState<MessageKey | null>(null)
  const lastReplyRef = useRef<MessageKey | null>(null)
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current)
    }
  }, [])

  const name = settings.companion.name
  const kind = settings.companion.kind
  const todayMood = state.moodHistory[todayKey]
  const days = dayNumber(state.adoptedAt, todayKey)
  const dots = lastSevenDays(state.moodHistory, todayKey)
  const bubble = t(bubbleKey({ hour: parts.hour, todayMood, override: reply }))
  const caption =
    todayMood !== undefined
      ? t('companion.caption', { mood: t(moodMessageKey(todayMood)), n: n(days) })
      : t('companion.captionNoMood', { n: n(days) })

  const pet = () => {
    setHeartBurst((count) => count + 1)
    const next = pickPetReply(Math.random(), lastReplyRef.current)
    lastReplyRef.current = next
    setReply(next)
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current)
    replyTimerRef.current = setTimeout(() => setReply(null), 2500)
    companionSlice.setValue((previous) => ({
      ...previous,
      pets: Math.min(1_000_000, previous.pets + 1),
      lastPettedAt: Date.now(),
    }))
  }

  const chooseMood = (mood: MoodLevel) => {
    companionSlice.setValue((previous) => withMood(previous, todayKey, mood))
  }

  return (
    <section className="glass-card widget-card companion-card">
      <div className="companion-art" data-pet={kind}>
        <button
          type="button"
          className="pet-button"
          onClick={pet}
          aria-label={t('companion.petAria', { name })}
          title={t('companion.petAria', { name })}
        >
          {kind === 'dog' ? <DogArt /> : kind === 'cockatiel' ? <CockatielArt /> : <CatArt />}
          {heartBurst > 0 ? (
            <span className="heart-burst" key={heartBurst} aria-hidden="true">
              {HEART_SLOTS.slice(0, HEART_COUNT).map((slot, index) => (
                <Heart
                  key={slot}
                  size={14}
                  className={`heart heart-${index}`}
                  fill="currentColor"
                  strokeWidth={0}
                />
              ))}
            </span>
          ) : null}
        </button>
      </div>

      <div className="companion-info">
        <div className="companion-head">
          <div className="companion-bubble">{bubble}</div>
          <button
            type="button"
            className="icon-btn companion-edit"
            onClick={() => setDialogOpen(true)}
            aria-label={t('companion.dialogTitle')}
            title={t('companion.dialogTitle')}
          >
            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
        <div className="companion-name">
          <b>{name}</b>
          <span>{t(statusKey(todayMood))}</span>
        </div>
        <div className="mood-label">{t('companion.moodPrompt')}</div>
        <MoodFaces value={todayMood} onChange={chooseMood} />
        <div className="mood-dots" role="img" aria-label={t('companion.last7')}>
          {dots.map((dot) => (
            <span
              key={dot.key}
              className="mood-dot"
              data-level={dot.mood ?? 0}
              data-today={dot.isToday ? 'true' : undefined}
            />
          ))}
        </div>
        <div className="mood-caption">{caption}</div>
      </div>

      <CompanionDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  )
}
