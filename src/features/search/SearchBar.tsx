import { Check, ChevronDown, Plus, Search } from 'lucide-react'
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import {
  BANGS,
  BUILTIN_ENGINES,
  engineLabelKey,
  type SearchEngineId,
  validateCustomTemplate,
} from './engines'
import { resolveQuery } from './resolve-query'

export function SearchBar() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const [value, setValue] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState(settings.search.customTemplate)
  const [customError, setCustomError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  const isMac = useMemo(
    () =>
      typeof navigator !== 'undefined' &&
      /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    [],
  )
  const keyHint = isMac ? '⌘K' : 'Ctrl K'

  const customTemplate = settings.search.customTemplate
  const hasCustom = validateCustomTemplate(customTemplate) !== null
  const effectiveEngine: SearchEngineId =
    settings.search.engine === 'custom' && !hasCustom ? 'duckduckgo' : settings.search.engine
  const engineLabel = t(engineLabelKey(effectiveEngine))

  useEffect(() => {
    if (!menuOpen) {
      setCustomOpen(false)
      setCustomError(false)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (typing) return
      if (document.querySelector('dialog[open]')) return
      const key = event.key.toLowerCase()
      if (
        (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) ||
        ((event.metaKey || event.ctrlKey) && key === 'k')
      ) {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const submit = () => {
    const resolved = resolveQuery(value, settings.search)
    if (!resolved) return
    window.location.assign(resolved.url)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit()
  }

  const chooseEngine = (engine: SearchEngineId) => {
    update((previous) => ({ ...previous, search: { ...previous.search, engine } }))
    setMenuOpen(false)
  }

  const saveCustom = (event: FormEvent) => {
    event.preventDefault()
    const validated = validateCustomTemplate(customValue)
    if (!validated) {
      setCustomError(true)
      return
    }
    update((previous) => ({
      ...previous,
      search: { engine: 'custom', customTemplate: validated },
    }))
    setCustomValue(validated)
    setCustomError(false)
    setMenuOpen(false)
  }

  const bangPrefix = /^![a-z]*$/i.test(value) ? value.toLowerCase() : ''
  const bangMatches =
    bangPrefix.length > 0
      ? BANGS.filter((bang) => bang.shortcut.startsWith(bangPrefix) || bangPrefix === '!')
      : []

  return (
    <div className="search-root" ref={rootRef}>
      <form
        className="search-pill"
        onSubmit={onSubmit}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            event.stopPropagation()
            setMenuOpen(false)
          }
        }}
      >
        <Search className="search-icon" size={20} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={inputRef}
          className="search-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              if (value) setValue('')
              else inputRef.current?.blur()
            }
          }}
          placeholder={t('search.placeholder')}
          aria-label={t('search.placeholder')}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="search"
        />
        <button
          type="button"
          className="engine-chip"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label={`${t('search.engineLabel')}: ${engineLabel}`}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="engine-dot" aria-hidden="true" />
          <span className="engine-chip-label">{engineLabel}</span>
          <ChevronDown size={13} strokeWidth={2} aria-hidden="true" />
        </button>
        <kbd className="key-hint ltr" aria-label={t('search.keyHintAria')}>
          {keyHint}
        </kbd>
      </form>

      {bangMatches.length > 0 ? (
        <div className="bang-hint" role="status" aria-label={t('search.bangHintAria')}>
          <span className="bang-hint-label">{t('search.bangHint')}</span>
          {bangMatches.map((bang) => (
            <button
              key={bang.key}
              type="button"
              className="bang-chip"
              onClick={() => {
                setValue(`${bang.shortcut} `)
                inputRef.current?.focus()
              }}
            >
              <b className="ltr">{bang.shortcut}</b>
              <span>{t(bang.labelKey)}</span>
            </button>
          ))}
        </div>
      ) : null}

      {menuOpen ? (
        <div className="engine-menu" role="menu" aria-label={t('search.engineLabel')}>
          {BUILTIN_ENGINES.map((engine) => {
            const active = effectiveEngine === engine.id
            return (
              <button
                key={engine.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className="engine-option"
                onClick={() => chooseEngine(engine.id)}
              >
                <span>{t(engine.labelKey)}</span>
                {active ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : null}
              </button>
            )
          })}
          {hasCustom ? (
            <button
              type="button"
              role="menuitemradio"
              aria-checked={effectiveEngine === 'custom'}
              className="engine-option"
              onClick={() => chooseEngine('custom')}
            >
              <span>{t('search.engine.custom')}</span>
              {effectiveEngine === 'custom' ? (
                <Check size={15} strokeWidth={2} aria-hidden="true" />
              ) : null}
            </button>
          ) : null}

          {customOpen ? (
            <form className="custom-engine" onSubmit={saveCustom}>
              <label className="label" htmlFor="custom-engine-url">
                {t('search.customLabel')}
              </label>
              <input
                id="custom-engine-url"
                className="input"
                value={customValue}
                onChange={(event) => {
                  setCustomValue(event.target.value)
                  setCustomError(false)
                }}
                placeholder={t('search.customPlaceholder')}
                autoComplete="off"
                spellCheck={false}
              />
              {customError ? (
                <span className="field-error">{t('search.customInvalid')}</span>
              ) : null}
              <Button type="submit" variant="primary" size="sm">
                {t('search.customSave')}
              </Button>
            </form>
          ) : (
            <button
              type="button"
              className="engine-option engine-option-custom"
              onClick={() => {
                setCustomValue(settings.search.customTemplate)
                setCustomError(false)
                setCustomOpen(true)
              }}
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              <span>{t('search.customEdit')}</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
}
