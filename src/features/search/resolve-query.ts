import { looksLikeHost, normalizeHttpUrl } from '@/lib/url'
import { BANGS, engineTemplate, type SearchEngineId } from './engines'

export interface SearchPreferences {
  engine: SearchEngineId
  customTemplate: string
}

export interface ResolvedQuery {
  url: string
  via: 'url' | 'engine' | 'bang'
  engineId?: SearchEngineId
  bangKey?: string
}

export function resolveQuery(input: string, search: SearchPreferences): ResolvedQuery | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const bangMatch = /^!([a-z]+)(?:\s+([\s\S]+))?$/i.exec(trimmed)
  if (bangMatch) {
    const key = (bangMatch[1] ?? '').toLowerCase()
    const rest = bangMatch[2]?.trim()
    const bang = BANGS.find((entry) => entry.key === key)
    if (bang && rest) {
      const resolved: ResolvedQuery = {
        url: bang.template.replace('%s', encodeURIComponent(rest)),
        via: 'bang',
        bangKey: bang.key,
      }
      if (bang.engineId) resolved.engineId = bang.engineId
      return resolved
    }
  }

  if (!/\s/.test(trimmed) && (looksLikeHost(trimmed) || /^https?:\/\//i.test(trimmed))) {
    const normalized = normalizeHttpUrl(trimmed)
    if (normalized) return { url: normalized, via: 'url' }
  }

  const template = engineTemplate(search.engine, search.customTemplate)
  return {
    url: template.replace('%s', encodeURIComponent(trimmed)),
    via: 'engine',
    engineId: search.engine,
  }
}
