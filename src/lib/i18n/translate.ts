import type { Lang } from './locales'
import { en, type MessageKey } from './messages.en'
import { fa } from './messages.fa'

const catalogs: Record<Lang, Record<MessageKey, string>> = { en, fa }

export type { MessageKey }

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

export function translate(
  lang: Lang,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const template = catalogs[lang][key] ?? catalogs.en[key] ?? key
  return interpolate(template, vars)
}
