import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { interpolate, resolveLanguage, translate } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages.en'
import { fa } from '@/lib/i18n/messages.fa'

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)]
    .map((match) => match[1])
    .filter((value): value is string => typeof value === 'string')
    .sort()
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === 'i18n') continue
      sourceFiles(full, out)
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

describe('i18n catalogs', () => {
  it('has identical keys in English and Persian', () => {
    const enKeys = Object.keys(en).sort()
    const faKeys = Object.keys(fa).sort()
    expect(faKeys).toEqual(enKeys)
  })

  it('has no empty values and matching interpolation placeholders', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(en[key].trim().length, key).toBeGreaterThan(0)
      expect(fa[key].trim().length, key).toBeGreaterThan(0)
      expect(placeholders(fa[key]), key).toEqual(placeholders(en[key]))
    }
  })

  it('keeps Persian literals inside the i18n folder', () => {
    const root = resolve(process.cwd(), 'src')
    const offenders: string[] = []
    for (const file of sourceFiles(root)) {
      const content = readFileSync(file, 'utf8')
      if (/[\u0600-\u06FF]/.test(content)) offenders.push(relative(process.cwd(), file))
    }
    expect(offenders).toEqual([])
  })

  it('interpolates variables and falls back to the key', () => {
    expect(interpolate('Hello {name}, {count} new', { name: 'Sara', count: 2 })).toBe(
      'Hello Sara, 2 new',
    )
    expect(translate('en', 'common.save')).toBe('Save')
    expect(translate('fa', 'common.save')).toBe('ذخیره')
    expect(translate('fa', 'settings.data.lastExport', { when: 'x' })).toContain('x')
  })
})

describe('resolveLanguage', () => {
  it('uses explicit settings first', () => {
    expect(resolveLanguage('fa', 'en-US')).toBe('fa')
    expect(resolveLanguage('en', 'fa-IR')).toBe('en')
  })

  it('auto resolves Persian browser languages to fa and others to en', () => {
    expect(resolveLanguage('auto', 'fa-IR')).toBe('fa')
    expect(resolveLanguage('auto', 'fa')).toBe('fa')
    expect(resolveLanguage('auto', 'en-GB')).toBe('en')
    expect(resolveLanguage(undefined, 'de-DE')).toBe('en')
  })
})
