import type { MessageKey } from '@/lib/i18n/messages.en'

export const SEARCH_ENGINE_IDS = [
  'duckduckgo',
  'google',
  'brave',
  'startpage',
  'ecosia',
  'bing',
  'wikipedia',
  'custom',
] as const
export type SearchEngineId = (typeof SEARCH_ENGINE_IDS)[number]

export interface BuiltinEngine {
  id: Exclude<SearchEngineId, 'custom'>
  labelKey: MessageKey
  template: string
}

export const BUILTIN_ENGINES: readonly BuiltinEngine[] = [
  {
    id: 'duckduckgo',
    labelKey: 'search.engine.duckduckgo',
    template: 'https://duckduckgo.com/?q=%s',
  },
  {
    id: 'google',
    labelKey: 'search.engine.google',
    template: 'https://www.google.com/search?q=%s',
  },
  {
    id: 'brave',
    labelKey: 'search.engine.brave',
    template: 'https://search.brave.com/search?q=%s',
  },
  {
    id: 'startpage',
    labelKey: 'search.engine.startpage',
    template: 'https://www.startpage.com/sp/search?query=%s',
  },
  {
    id: 'ecosia',
    labelKey: 'search.engine.ecosia',
    template: 'https://www.ecosia.org/search?q=%s',
  },
  { id: 'bing', labelKey: 'search.engine.bing', template: 'https://www.bing.com/search?q=%s' },
  {
    id: 'wikipedia',
    labelKey: 'search.engine.wikipedia',
    template: 'https://en.wikipedia.org/w/index.php?search=%s',
  },
]

export const DEFAULT_ENGINE: SearchEngineId = 'duckduckgo'

export function isSearchEngineId(value: unknown): value is SearchEngineId {
  return typeof value === 'string' && (SEARCH_ENGINE_IDS as readonly string[]).includes(value)
}

export function validateCustomTemplate(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed || trimmed.length > 400 || !trimmed.includes('%s')) return null
  if (/\s/.test(trimmed)) return null
  try {
    const probe = new URL(trimmed.replaceAll('%s', 'raha'))
    if (probe.protocol !== 'https:') return null
    return trimmed
  } catch {
    return null
  }
}

export function engineTemplate(id: SearchEngineId, customTemplate: string): string {
  if (id === 'custom') {
    const validated = validateCustomTemplate(customTemplate)
    if (validated) return validated
    const fallback = BUILTIN_ENGINES.find((engine) => engine.id === DEFAULT_ENGINE)
    return fallback?.template ?? 'https://duckduckgo.com/?q=%s'
  }
  const engine = BUILTIN_ENGINES.find((entry) => entry.id === id)
  return engine?.template ?? 'https://duckduckgo.com/?q=%s'
}

export function engineLabelKey(id: SearchEngineId): MessageKey {
  if (id === 'custom') return 'search.engine.custom'
  const engine = BUILTIN_ENGINES.find((entry) => entry.id === id)
  return engine?.labelKey ?? 'search.engine.duckduckgo'
}

export interface Bang {
  key: string
  shortcut: string
  labelKey: MessageKey
  template: string
  engineId?: SearchEngineId
}

export const BANGS: readonly Bang[] = [
  {
    key: 'g',
    shortcut: '!g',
    labelKey: 'search.engine.google',
    engineId: 'google',
    template: 'https://www.google.com/search?q=%s',
  },
  {
    key: 'd',
    shortcut: '!d',
    labelKey: 'search.engine.duckduckgo',
    engineId: 'duckduckgo',
    template: 'https://duckduckgo.com/?q=%s',
  },
  {
    key: 'b',
    shortcut: '!b',
    labelKey: 'search.engine.brave',
    engineId: 'brave',
    template: 'https://search.brave.com/search?q=%s',
  },
  {
    key: 'w',
    shortcut: '!w',
    labelKey: 'search.engine.wikipedia',
    engineId: 'wikipedia',
    template: 'https://en.wikipedia.org/w/index.php?search=%s',
  },
  {
    key: 'yt',
    shortcut: '!yt',
    labelKey: 'search.bang.youtube',
    template: 'https://www.youtube.com/results?search_query=%s',
  },
  {
    key: 'gh',
    shortcut: '!gh',
    labelKey: 'search.bang.github',
    template: 'https://github.com/search?q=%s',
  },
]
