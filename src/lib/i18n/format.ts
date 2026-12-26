import type { Lang } from './locales'

export function localeOf(lang: Lang): string {
  return lang === 'fa' ? 'fa-IR' : 'en-US'
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

export function toLocaleDigits(input: string, lang: Lang): string {
  if (lang !== 'fa') return input
  return input.replace(/[0-9]/g, (digit) => FA_DIGITS[Number(digit)] ?? digit)
}

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

export function formatNumber(
  value: number,
  lang: Lang,
  options?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(value)) return '—'
  try {
    return new Intl.NumberFormat(localeOf(lang), options).format(value)
  } catch {
    return String(value)
  }
}

export function formatPercentWhole(percentValue: number, lang: Lang): string {
  if (!Number.isFinite(percentValue)) return '—'
  try {
    return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(percentValue / 100)
  } catch {
    return `${Math.round(percentValue)}%`
  }
}

export function formatPercentChange(pct: number | null, lang: Lang): string {
  if (pct === null || !Number.isFinite(pct)) return '—'
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : ''
  const absolute = formatNumber(Math.abs(pct), lang, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${sign}${absolute}${lang === 'fa' ? '٪' : '%'}`
}

export function formatRelativeTime(iso: number | string, nowMs: number, lang: Lang): string {
  const then = typeof iso === 'number' ? iso : Date.parse(iso)
  if (!Number.isFinite(then)) return '—'
  const diffSeconds = Math.max(0, Math.round((nowMs - then) / 1000))
  const locale = localeOf(lang)
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' })
    if (diffSeconds < 60) return rtf.format(-diffSeconds, 'second')
    const minutes = Math.round(diffSeconds / 60)
    if (minutes < 60) return rtf.format(-minutes, 'minute')
    const hours = Math.round(minutes / 60)
    if (hours < 24) return rtf.format(-hours, 'hour')
    const days = Math.round(hours / 24)
    if (days < 7) return rtf.format(-days, 'day')
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(then)
  } catch {
    return new Date(then).toLocaleDateString()
  }
}

export function formatMonthYear(dateMs: number, lang: Lang, options?: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat(localeOf(lang), {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...options,
    }).format(dateMs)
  } catch {
    return new Date(dateMs).toLocaleDateString()
  }
}
