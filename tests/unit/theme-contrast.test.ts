import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ]
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (lighter + 0.05) / (darker + 0.05)
}

const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8')

function tokensFor(selector: string): Record<string, string> {
  const start = css.indexOf(selector)
  if (start < 0) throw new Error(`missing selector ${selector}`)
  const open = css.indexOf('{', start)
  const close = css.indexOf('}', open)
  const body = css.slice(open + 1, close)
  const tokens: Record<string, string> = {}
  for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const name = match[1]
    const value = match[2]
    if (name && value) tokens[name] = value.trim()
  }
  return tokens
}

describe('theme tokens meet WCAG AA contrast', () => {
  const themes = ['dark', 'light'] as const

  for (const theme of themes) {
    it(`structural text tokens pass on the ${theme} surface`, () => {
      const tokens = tokensFor(`:root[data-theme="${theme}"]`)
      const surface = tokens['surface-solid'] ?? ''
      for (const key of ['text', 'text-muted', 'text-faint', 'positive', 'negative']) {
        const value = tokens[key] ?? ''
        expect(value, key).toMatch(/^#[0-9a-f]{6}$/i)
        expect(contrast(value, surface), `${theme} ${key}`).toBeGreaterThanOrEqual(4.5)
      }

      const paper = tokens.paper ?? ''
      expect(paper).toMatch(/^#[0-9a-f]{6}$/i)
      for (const key of [
        'paper-ink',
        'paper-ink-muted',
        'paper-ink-faint',
        'paper-positive',
        'paper-negative',
      ]) {
        const value = tokens[key] ?? ''
        expect(value, key).toMatch(/^#[0-9a-f]{6}$/i)
        expect(contrast(value, paper), `${theme} ${key} on paper`).toBeGreaterThanOrEqual(4.5)
      }

      const inkPlate = tokens['plate-ink'] ?? ''
      expect(inkPlate).toMatch(/^#[0-9a-f]{6}$/i)
      for (const key of [
        'plate-ink-text',
        'plate-ink-muted',
        'plate-ink-faint',
        'plate-ink-positive',
        'plate-ink-negative',
      ]) {
        const value = tokens[key] ?? ''
        expect(value, key).toMatch(/^#[0-9a-f]{6}$/i)
        expect(contrast(value, inkPlate), `${theme} ${key} on ink plate`).toBeGreaterThanOrEqual(
          4.5,
        )
      }
    })

    for (const palette of [
      'lapis',
      'dusk',
      'golestan',
      'porcelain',
      'sakura',
      'emerald',
      'violet',
      'crimson',
    ]) {
      it(`${palette} / ${theme} accent pairs pass`, () => {
        const paletteTokens = tokensFor(`:root[data-palette="${palette}"][data-theme="${theme}"]`)
        const surface = tokensFor(`:root[data-theme="${theme}"]`)['surface-solid'] ?? ''
        const accent = paletteTokens.accent ?? ''
        const onAccent = paletteTokens['on-accent'] ?? ''
        const accentStrong = paletteTokens['accent-strong'] ?? ''
        const accentInk = paletteTokens['accent-ink'] ?? ''
        const paper = tokensFor(`:root[data-theme="${theme}"]`).paper ?? ''
        expect(accent).toMatch(/^#[0-9a-f]{6}$/i)
        expect(onAccent).toMatch(/^#[0-9a-f]{6}$/i)
        expect(contrast(accent, onAccent), 'accent on-accent').toBeGreaterThanOrEqual(4.5)
        expect(contrast(accentStrong, surface), 'accent text on surface').toBeGreaterThanOrEqual(
          4.5,
        )
        expect(accentInk).toMatch(/^#[0-9a-f]{6}$/i)
        expect(contrast(accentInk, paper), 'accent ink on paper').toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
