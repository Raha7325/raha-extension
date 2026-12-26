import { Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Segmented } from '@/components/ui/Segmented'
import { useI18n } from '@/lib/i18n'
import { stripControlChars } from '@/lib/text'
import { useSettings } from './SettingsProvider'
import {
  CALENDAR_PRIMARY_MODES,
  type CalendarPrimary,
  LANGUAGE_SETTINGS,
  type LanguageSetting,
} from './settings'

export function GeneralPanel() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const [name, setName] = useState(settings.userName)

  useEffect(() => {
    setName(settings.userName)
  }, [settings.userName])

  return (
    <div className="settings-sections">
      <section className="settings-section">
        <label className="label" htmlFor="settings-language">
          {t('settings.general.language')}
        </label>
        <select
          id="settings-language"
          className="select settings-select"
          value={settings.language}
          onChange={(event) =>
            update((previous) => ({
              ...previous,
              language: event.target.value as LanguageSetting,
            }))
          }
        >
          {LANGUAGE_SETTINGS.map((value) => (
            <option key={value} value={value}>
              {t(`language.${value}`)}
            </option>
          ))}
        </select>
        <p className="hint">{t('settings.general.languageHint')}</p>
      </section>

      <section className="settings-section">
        <label className="label" htmlFor="settings-name">
          {t('settings.general.name')}
        </label>
        <input
          id="settings-name"
          className="input settings-input"
          value={name}
          maxLength={24}
          onChange={(event) => {
            const next = stripControlChars(event.target.value).slice(0, 24)
            setName(next)
            update((previous) => ({ ...previous, userName: next }))
          }}
          placeholder={t('settings.general.namePlaceholder')}
          autoComplete="off"
        />
        <p className="hint">{t('settings.general.nameHint')}</p>
      </section>

      <section className="settings-section">
        <span className="label" id="settings-calendar-label">
          {t('settings.general.calendar')}
        </span>
        <div>
          <Segmented
            value={settings.calendarPrimary}
            onChange={(value) =>
              update((previous) => ({
                ...previous,
                calendarPrimary: value as CalendarPrimary,
              }))
            }
            label={t('settings.general.calendar')}
            options={CALENDAR_PRIMARY_MODES.map((value) => ({
              value,
              label: t(`calendar.primary.${value}`),
            }))}
          />
        </div>
        <p className="hint">{t('settings.general.calendarHint')}</p>
      </section>

      <section className="settings-section">
        <div className="settings-note">
          <Clock3 size={16} strokeWidth={1.8} aria-hidden="true" />
          <p className="hint">{t('settings.general.clockHint')}</p>
        </div>
      </section>
    </div>
  )
}
