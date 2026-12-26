export type Lang = 'en' | 'fa'

export const LANGS: readonly Lang[] = ['en', 'fa']

export function resolveLanguage(setting: string | undefined, navigatorLanguage?: string): Lang {
  if (setting === 'en' || setting === 'fa') return setting
  const nav =
    navigatorLanguage ??
    (typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language
      : 'en')
  return nav.toLowerCase().startsWith('fa') ? 'fa' : 'en'
}

export function dirOf(lang: Lang): 'ltr' | 'rtl' {
  return lang === 'fa' ? 'rtl' : 'ltr'
}
