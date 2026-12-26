import { describe, expect, it } from 'vitest'
import {
  NETWORK_CACHE_ID,
  NETWORK_TTL_MS,
  type NetworkCache,
  networkCacheFresh,
  normalizeNetworkCache,
  parseIpResponse,
} from '@/features/network/network-api'

describe('network module', () => {
  it('parses IPv4 and IPv6 responses and rejects junk', () => {
    expect(parseIpResponse('46.100.12.145\n')).toBe('46.100.12.145')
    expect(parseIpResponse('  2001:db8::1  ')).toBe('2001:db8::1')
    expect(parseIpResponse('::1')).toBe('::1')
    expect(parseIpResponse('::ffff:192.0.2.1')).toBe('::ffff:192.0.2.1')
    expect(parseIpResponse('999.1.1.1')).toBeNull()
    expect(parseIpResponse('01.2.3.4')).toBeNull()
    expect(parseIpResponse('1:2:3:4:5:6:7:8:9')).toBeNull()
    expect(parseIpResponse('2001:db8:::1')).toBeNull()
    expect(parseIpResponse('<html>error</html>')).toBeNull()
    expect(parseIpResponse('1.2.3.4 extra')).toBeNull()
    expect(parseIpResponse('')).toBeNull()
  })

  it('normalizes caches and reports freshness', () => {
    const cache = normalizeNetworkCache({
      version: 1,
      key: NETWORK_CACHE_ID,
      fetchedAt: 1000,
      data: { ip: '46.100.12.145', latencyMs: 42.4 },
    })
    expect(cache).toEqual({
      version: 1,
      key: NETWORK_CACHE_ID,
      fetchedAt: 1000,
      data: { ip: '46.100.12.145', latencyMs: 42 },
    })
    if (!cache) return
    expect(networkCacheFresh(cache, 1000 + NETWORK_TTL_MS - 1)).toBe(true)
    expect(networkCacheFresh(cache, 1000 + NETWORK_TTL_MS)).toBe(false)
    expect(networkCacheFresh(cache, 0)).toBe(false)

    expect(normalizeNetworkCache(null)).toBeNull()
    expect(normalizeNetworkCache({ ...cache, key: 'other' })).toBeNull()
    expect(normalizeNetworkCache({ ...cache, fetchedAt: 0 })).toBeNull()
    expect(normalizeNetworkCache({ ...cache, data: { ip: 'nope', latencyMs: 1 } })).toBeNull()
    expect(
      normalizeNetworkCache({ ...cache, data: { ip: '46.100.12.145', latencyMs: -1 } }),
    ).toBeNull()
    expect(
      normalizeNetworkCache({ ...cache, data: { ip: '46.100.12.145', latencyMs: 999_999 } }),
    ).toBeNull()
  })

  it('keeps cache type shape stable', () => {
    const cache: NetworkCache = {
      version: 1,
      key: NETWORK_CACHE_ID,
      fetchedAt: 1,
      data: { ip: '1.1.1.1', latencyMs: 0 },
    }
    expect(normalizeNetworkCache(cache)).toEqual(cache)
  })
})
