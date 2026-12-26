import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { formatNumber, toLocaleDigits } from './format'
import { dirOf, type Lang, resolveLanguage } from './locales'
import { interpolate, type MessageKey, translate } from './translate'

export type { Lang, MessageKey }
export { interpolate, resolveLanguage, translate }

export interface I18nValue {
  lang: Lang
  dir: 'ltr' | 'rtl'
  isFa: boolean
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
  n: (value: number, options?: Intl.NumberFormatOptions) => string
  digits: (input: string) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({
  languageSetting,
  children,
}: {
  languageSetting: string | undefined
  children: ReactNode
}) {
  const lang = resolveLanguage(languageSetting)
  const dir = dirOf(lang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      dir,
      isFa: lang === 'fa',
      t: (key, vars) => translate(lang, key, vars),
      n: (number, options) => formatNumber(number, lang, options),
      digits: (input) => toLocaleDigits(input, lang),
    }),
    [lang, dir],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
