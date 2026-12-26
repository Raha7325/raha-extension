import { describe, expect, it } from 'vitest'
import { FeedParseError, parseFeed, stripHtml } from '@/features/reading/rss-parser'

const rss2 = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Example Feed</title>
    <link>https://example.com/</link>
    <item>
      <title><![CDATA[First <em>story</em>]]></title>
      <link>https://example.com/first</link>
      <guid isPermaLink="false">guid-1</guid>
      <pubDate>Fri, 25 Dec 2026 09:00:00 GMT</pubDate>
      <description><![CDATA[<p>Hello <b>world</b> &amp; friends</p><script>alert(1)</script>]]></description>
    </item>
    <item>
      <title>Unsafe link</title>
      <link>javascript:alert(1)</link>
      <description>Should be skipped</description>
    </item>
    <item>
      <title>Second story</title>
      <link>https://example.com/second</link>
      <pubDate>not a date</pubDate>
      <dc:date>2026-12-24T10:00:00Z</dc:date>
    </item>
    <item>
      <title>No link</title>
      <description>Missing link</description>
    </item>
  </channel>
</rss>`

const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Example</title>
  <entry>
    <title>Atom entry one</title>
    <link rel="self" href="https://example.com/self"/>
    <link rel="alternate" type="text/html" href="https://example.com/atom-1"/>
    <id>tag:example.com,2026:1</id>
    <published>2026-12-20T08:00:00Z</published>
    <summary>Short summary</summary>
  </entry>
  <entry>
    <title>Atom entry two</title>
    <link href="https://example.com/atom-2"/>
    <updated>2026-12-21T08:00:00Z</updated>
  </entry>
</feed>`

const rdf = `<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">
  <channel>
    <title>RDF Feed</title>
  </channel>
  <item>
    <title>RDF story</title>
    <link>https://example.com/rdf-story</link>
  </item>
</rdf:RDF>`

describe('stripHtml', () => {
  it('turns html into collapsed plain text without scripts', () => {
    expect(stripHtml('<p>Hello <b>world</b> &amp; friends</p><script>alert(1)</script>')).toBe(
      'Hello world & friends',
    )
    expect(stripHtml('  plain   text  ')).toBe('plain text')
    expect(stripHtml('')).toBe('')
  })
})

describe('parseFeed', () => {
  it('parses RSS 2.0, sanitizes items and extracts fields', () => {
    const feed = parseFeed(rss2)
    expect(feed.title).toBe('Example Feed')
    expect(feed.items).toHaveLength(2)
    expect(feed.items[0]).toEqual({
      id: 'guid-1',
      title: 'First story',
      link: 'https://example.com/first',
      publishedAt: '2026-12-25T09:00:00.000Z',
      summary: 'Hello world & friends',
    })
    expect(feed.items[1]).toEqual({
      id: 'https://example.com/second',
      title: 'Second story',
      link: 'https://example.com/second',
      publishedAt: null,
    })
  })

  it('parses Atom with alternate links', () => {
    const feed = parseFeed(atom)
    expect(feed.title).toBe('Atom Example')
    expect(feed.items).toHaveLength(2)
    expect(feed.items[0]).toEqual({
      id: 'tag:example.com,2026:1',
      title: 'Atom entry one',
      link: 'https://example.com/atom-1',
      publishedAt: '2026-12-20T08:00:00.000Z',
      summary: 'Short summary',
    })
    expect(feed.items[1]).toMatchObject({
      id: 'https://example.com/atom-2',
      link: 'https://example.com/atom-2',
      publishedAt: '2026-12-21T08:00:00.000Z',
    })
  })

  it('parses RDF/RSS 1.0 feeds', () => {
    const feed = parseFeed(rdf)
    expect(feed.title).toBe('RDF Feed')
    expect(feed.items).toHaveLength(1)
    expect(feed.items[0]).toMatchObject({
      title: 'RDF story',
      link: 'https://example.com/rdf-story',
    })
  })

  it('caps parsed items at 30', () => {
    const items = Array.from(
      { length: 40 },
      (_, i) => `<item><title>Story ${i}</title><link>https://example.com/${i}</link></item>`,
    ).join('')
    const feed = parseFeed(`<rss version="2.0"><channel>${items}</channel></rss>`)
    expect(feed.items).toHaveLength(30)
  })

  it('throws typed errors for malformed or non-feed documents', () => {
    expect(() => parseFeed('')).toThrow(FeedParseError)
    expect(() => parseFeed('<rss><channel><item>')).toThrow(FeedParseError)
    try {
      parseFeed('<rss><channel><item>')
    } catch (error) {
      expect((error as FeedParseError).code).toBe('invalid-xml')
    }
    try {
      parseFeed('<html><body><p>Not a feed</p></body></html>')
    } catch (error) {
      expect((error as FeedParseError).code).toBe('invalid-format')
    }
    expect(() => parseFeed('<?xml version="1.0"?><json/>')).toThrow(FeedParseError)
  })
})
