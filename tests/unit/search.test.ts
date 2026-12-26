import { describe, expect, it } from 'vitest'
import { BANGS, engineTemplate, validateCustomTemplate } from '@/features/search/engines'
import { resolveQuery } from '@/features/search/resolve-query'
import { looksLikeHost, normalizeHttpUrl } from '@/lib/url'

const ddg = { engine: 'duckduckgo' as const, customTemplate: '' }

describe('URL helpers', () => {
  it('detects host-like inputs', () => {
    expect(looksLikeHost('example.com')).toBe(true)
    expect(looksLikeHost('sub.domain.co/path?x=1')).toBe(true)
    expect(looksLikeHost('localhost:5173')).toBe(true)
    expect(looksLikeHost('127.0.0.1:8080')).toBe(true)
    expect(looksLikeHost('hello world')).toBe(false)
    expect(looksLikeHost('hello')).toBe(false)
    expect(looksLikeHost('javascript:alert(1)')).toBe(false)
    expect(looksLikeHost('ftp://example.com')).toBe(false)
  })

  it('normalizes only http and https URLs', () => {
    expect(normalizeHttpUrl('example.com')).toBe('https://example.com/')
    expect(normalizeHttpUrl('localhost:5173/docs')).toBe('https://localhost:5173/docs')
    expect(normalizeHttpUrl('http://example.com/a?b=1')).toBe('http://example.com/a?b=1')
    expect(normalizeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeHttpUrl('data:text/html,hi')).toBeNull()
    expect(normalizeHttpUrl('ftp://example.com/file')).toBeNull()
    expect(normalizeHttpUrl('not a url')).toBeNull()
    expect(normalizeHttpUrl('')).toBeNull()
  })
})

describe('resolveQuery', () => {
  it('returns null for empty input', () => {
    expect(resolveQuery('   ', ddg)).toBeNull()
  })

  it('navigates directly to URLs and host-like inputs', () => {
    expect(resolveQuery('https://example.com/path?q=1', ddg)).toEqual({
      url: 'https://example.com/path?q=1',
      via: 'url',
    })
    expect(resolveQuery('example.com', ddg)).toEqual({
      url: 'https://example.com/',
      via: 'url',
    })
    expect(resolveQuery('localhost:5173/app', ddg)).toEqual({
      url: 'https://localhost:5173/app',
      via: 'url',
    })
  })

  it('searches with the chosen engine', () => {
    expect(resolveQuery('hello world', ddg)).toEqual({
      url: 'https://duckduckgo.com/?q=hello%20world',
      via: 'engine',
      engineId: 'duckduckgo',
    })
    expect(resolveQuery('hello', { engine: 'google', customTemplate: '' })).toEqual({
      url: 'https://www.google.com/search?q=hello',
      via: 'engine',
      engineId: 'google',
    })
    expect(resolveQuery('cats & dogs', ddg)?.url).toContain('cats%20%26%20dogs')
  })

  it('supports bangs overriding the engine', () => {
    expect(resolveQuery('!g openai', ddg)).toEqual({
      url: 'https://www.google.com/search?q=openai',
      via: 'bang',
      bangKey: 'g',
      engineId: 'google',
    })
    expect(resolveQuery('!w Alan Turing', ddg)).toEqual({
      url: 'https://en.wikipedia.org/w/index.php?search=Alan%20Turing',
      via: 'bang',
      bangKey: 'w',
      engineId: 'wikipedia',
    })
    expect(resolveQuery('!yt lo-fi', ddg)).toEqual({
      url: 'https://www.youtube.com/results?search_query=lo-fi',
      via: 'bang',
      bangKey: 'yt',
    })
    expect(resolveQuery('!gh react hooks', ddg)?.url).toBe(
      'https://github.com/search?q=react%20hooks',
    )
    expect(BANGS.map((bang) => bang.key)).toEqual(['g', 'd', 'b', 'w', 'yt', 'gh'])
  })

  it('treats unknown bangs as a normal search', () => {
    const result = resolveQuery('!zz top', ddg)
    expect(result?.via).toBe('engine')
    expect(result?.url).toContain('!zz%20top')
  })

  it('falls back to the engine for non-http schemes and malformed URLs', () => {
    const result = resolveQuery('javascript:alert(1)', ddg)
    expect(result?.via).toBe('engine')
    expect(result?.url.startsWith('https://duckduckgo.com/')).toBe(true)
    const spaceUrl = resolveQuery('https://example.com/a b', ddg)
    expect(spaceUrl?.via).toBe('engine')
  })

  it('validates and uses custom templates safely', () => {
    expect(validateCustomTemplate('https://search.example/?q=%s')).toBe(
      'https://search.example/?q=%s',
    )
    expect(validateCustomTemplate('http://search.example/?q=%s')).toBeNull()
    expect(validateCustomTemplate('https://search.example/?q=hi')).toBeNull()
    expect(validateCustomTemplate('javascript:alert(%s)')).toBeNull()
    expect(validateCustomTemplate('https://search.example/?q=%s and more')).toBeNull()

    expect(engineTemplate('custom', 'https://search.example/?q=%s')).toBe(
      'https://search.example/?q=%s',
    )
    expect(engineTemplate('custom', 'javascript:alert(%s)')).toBe('https://duckduckgo.com/?q=%s')
    expect(
      resolveQuery('quiet tabs', {
        engine: 'custom',
        customTemplate: 'https://search.example/?q=%s',
      })?.url,
    ).toBe('https://search.example/?q=quiet%20tabs')
    expect(
      resolveQuery('quiet tabs', { engine: 'custom', customTemplate: 'ftp://bad/%s' })?.url,
    ).toBe('https://duckduckgo.com/?q=quiet%20tabs')
  })
})
