import { describe, expect, it } from 'vitest'
import {
  defaultCompanion,
  normalizeCompanion,
  pruneMoodHistory,
} from '@/features/companion/companion-store'
import {
  defaultLinks,
  linkGridColumns,
  makeShortcut,
  normalizeLinks,
} from '@/features/links/links-store'
import {
  normalizeFeedCache,
  normalizeFeeds,
  normalizeFeedUrl,
} from '@/features/reading/feeds-store'
import { addDaysKey, daysBetweenKeys } from '@/lib/time'

describe('links store', () => {
  it('seeds five valid default shortcuts', () => {
    const links = defaultLinks()
    expect(links.items.length).toBe(5)
    for (const item of links.items) expect(item.url.startsWith('https://')).toBe(true)
    expect(normalizeLinks(undefined)).toEqual(links)
  })

  it('keeps an intentional empty list', () => {
    expect(normalizeLinks({ version: 1, items: [] }).items).toEqual([])
  })

  it('drops unsafe URLs, dedupes and caps the list', () => {
    const items = [
      { id: 'a', title: 'Good', url: 'example.com' },
      { id: 'b', title: 'Bad', url: 'javascript:alert(1)' },
      { id: 'c', title: 'Dup', url: 'https://example.com/' },
      { id: 'd', title: '', url: 'https://www.wikipedia.org/' },
      { id: 'e', title: 'FTP', url: 'ftp://example.com/file' },
    ]
    for (let i = 0; i < 30; i += 1) {
      items.push({ id: `x${i}`, title: `Site ${i}`, url: `https://site${i}.example/` })
    }
    const normalized = normalizeLinks({ version: 1, items })
    expect(normalized.items.length).toBe(16)
    expect(normalized.items[0]).toEqual({
      id: 'a',
      title: 'Good',
      url: 'https://example.com/',
    })
    expect(normalized.items[1]).toEqual({
      id: 'd',
      title: 'wikipedia.org',
      url: 'https://www.wikipedia.org/',
    })
    expect(normalized.items.some((item) => item.url.startsWith('javascript:'))).toBe(false)
  })

  it('makeShortcut validates and derives a title', () => {
    expect(makeShortcut('', 'https://news.ycombinator.com')).toMatchObject({
      title: 'news.ycombinator.com',
      url: 'https://news.ycombinator.com/',
    })
    expect(makeShortcut('x', 'data:text/html,hi')).toBeNull()
  })

  it('groups links into two or three balanced rows', () => {
    expect(linkGridColumns(0)).toBe(1)
    expect(linkGridColumns(1)).toBe(1)
    expect(linkGridColumns(2)).toBe(2)
    expect(linkGridColumns(5)).toBe(3)
    expect(linkGridColumns(8)).toBe(4)
    expect(linkGridColumns(9)).toBe(3)
    expect(linkGridColumns(12)).toBe(4)
    expect(linkGridColumns(16)).toBe(6)
    expect(linkGridColumns(40)).toBe(6)
  })
})

describe('feeds store', () => {
  it('accepts only https feed URLs', () => {
    expect(normalizeFeedUrl('https://example.com/feed.xml')).toBe('https://example.com/feed.xml')
    expect(normalizeFeedUrl('http://example.com/feed.xml')).toBeNull()
    expect(normalizeFeedUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeFeedUrl('example.com/feed.xml')).toBeNull()
  })

  it('normalizes feeds, drops invalid entries and dedupes URLs', () => {
    const state = normalizeFeeds({
      version: 1,
      items: [
        {
          id: 'one',
          url: 'https://example.com/feed.xml',
          title: '  Example  ',
          origin: 'https://evil.test',
          addedAt: '2026-12-26T00:00:00.000Z',
        },
        { id: 'two', url: 'https://example.com/feed.xml' },
        { id: 'three', url: 'http://insecure.example/feed.xml' },
        'nope',
      ],
    })
    expect(state.items).toHaveLength(1)
    expect(state.items[0]).toMatchObject({
      id: 'one',
      url: 'https://example.com/feed.xml',
      origin: 'https://example.com',
      title: 'Example',
    })
  })

  it('normalizes feed caches and drops invalid items', () => {
    const cache = normalizeFeedCache({
      version: 1,
      entries: {
        one: {
          fetchedAt: 123,
          error: false,
          items: [
            {
              id: 'i1',
              title: 'Hello',
              link: 'https://example.com/a',
              publishedAt: '2026-12-25T10:00:00.000Z',
              summary: '  some   summary  ',
            },
            { id: 'i2', title: '', link: 'https://example.com/b' },
            { id: 'i3', title: 'Bad link', link: 'javascript:alert(1)' },
          ],
        },
        two: 'bad',
      },
    })
    expect(Object.keys(cache.entries)).toEqual(['one'])
    expect(cache.entries.one?.items).toEqual([
      {
        id: 'i1',
        title: 'Hello',
        link: 'https://example.com/a',
        publishedAt: '2026-12-25T10:00:00.000Z',
        summary: 'some summary',
      },
    ])
    expect(cache.entries.one?.error).toBe(false)
    expect(normalizeFeedCache(null)).toEqual({ version: 1, entries: {} })
  })
})

describe('companion store', () => {
  const today = '2026-12-26'

  it('creates a default state adopted today', () => {
    expect(normalizeCompanion(undefined, today)).toEqual(defaultCompanion(today))
  })

  it('validates moods, dates and counters', () => {
    const state = normalizeCompanion(
      {
        adoptedAt: '2026-12-01',
        moodHistory: {
          '2026-12-26': 5,
          '2026-12-25': 1,
          '2026-12-24': 9,
          '2026-02-30': 3,
          'not-a-date': 2,
          '2026-12-27': 4,
          '2028-01-01': 3,
        },
        pets: -5,
        lastPettedAt: 1000,
      },
      today,
    )
    expect(state.adoptedAt).toBe('2026-12-01')
    expect(state.moodHistory).toEqual({ '2026-12-26': 5, '2026-12-25': 1, '2026-12-27': 4 })
    expect(state.pets).toBe(0)
    expect(state.lastPettedAt).toBe(1000)
  })

  it('resets invalid or future adopted dates to today', () => {
    expect(normalizeCompanion({ adoptedAt: 'garbage' }, today).adoptedAt).toBe(today)
    expect(normalizeCompanion({ adoptedAt: '2027-01-01' }, today).adoptedAt).toBe(today)
  })

  it('prunes mood history older than the retention window', () => {
    const cutoff = addDaysKey(today, -730)
    expect(cutoff).toBe('2024-12-26')
    const history = {
      [cutoff as string]: 3 as const,
      '2024-12-25': 3 as const,
      '2026-12-26': 5 as const,
    }
    expect(pruneMoodHistory(history, today)).toEqual({
      '2024-12-26': 3,
      '2026-12-26': 5,
    })
  })

  it('day math helpers work across years', () => {
    expect(daysBetweenKeys('2026-12-26', '2027-01-02')).toBe(7)
  })
})
