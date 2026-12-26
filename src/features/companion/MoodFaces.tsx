import { useI18n } from '@/lib/i18n'
import { moodMessageKey } from './companion-logic'
import { MOOD_LEVELS, type MoodLevel } from './companion-store'

export function MoodFaceIcon({ mood }: { mood: MoodLevel }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.7" />
      {mood === 5 ? (
        <path
          d="M7.9 10.3c.6-.9 1.6-.9 2.2 0M13.9 10.3c.6-.9 1.6-.9 2.2 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="9" cy="10" r="1" fill="currentColor" />
          <circle cx="15" cy="10" r="1" fill="currentColor" />
        </>
      )}
      {mood === 1 ? (
        <path
          d="M8.6 16.4c1.5-2.3 5.3-2.3 6.8 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : null}
      {mood === 2 ? (
        <path
          d="M9 15.8c1.6-1.2 4.4-1.2 6 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : null}
      {mood === 3 ? (
        <path d="M9 15.2h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      ) : null}
      {mood === 4 ? (
        <path
          d="M8.8 14.6c1.6 2.1 4.8 2.1 6.4 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : null}
      {mood === 5 ? (
        <path
          d="M8 14.2c1.8 2.9 6.2 2.9 8 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  )
}

export function MoodFaces({
  value,
  onChange,
}: {
  value: MoodLevel | undefined
  onChange: (mood: MoodLevel) => void
}) {
  const { t } = useI18n()
  return (
    <div className="moods">
      {MOOD_LEVELS.map((mood) => {
        const label = t(moodMessageKey(mood))
        return (
          <button
            key={mood}
            type="button"
            className="mood-btn"
            data-on={value === mood}
            aria-pressed={value === mood}
            aria-label={t('companion.moodAria', { mood: label })}
            title={label}
            onClick={() => onChange(mood)}
          >
            <MoodFaceIcon mood={mood} />
          </button>
        )
      })}
    </div>
  )
}
