import type { MessageKey } from '@/lib/i18n/messages.en'

export const THEME_MODES = ['auto', 'light', 'dark'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export const PALETTE_IDS = [
  'lapis',
  'dusk',
  'golestan',
  'porcelain',
  'sakura',
  'emerald',
  'violet',
  'crimson',
] as const
export type PaletteId = (typeof PALETTE_IDS)[number]

export const SCENE_IDS = ['ambient', 'dusk', 'golestan', 'dawn', 'minimal'] as const
export type SceneId = (typeof SCENE_IDS)[number]

export const WALLPAPER_IDS = [...SCENE_IDS, 'custom'] as const
export type WallpaperId = (typeof WALLPAPER_IDS)[number]

export const DIM_IDS = ['soft', 'medium', 'deep'] as const
export type Dim = (typeof DIM_IDS)[number]

export interface PaletteMeta {
  id: PaletteId
  labelKey: MessageKey
  descKey: MessageKey
  preview: { dark: [string, string, string]; light: [string, string, string] }
}

export const PALETTES: readonly PaletteMeta[] = [
  {
    id: 'lapis',
    labelKey: 'palette.lapis',
    descKey: 'palette.lapis.desc',
    preview: { dark: ['#0B2132', '#D6A548', '#F4ECDD'], light: ['#DCE8F0', '#D6A548', '#16232C'] },
  },
  {
    id: 'dusk',
    labelKey: 'palette.dusk',
    descKey: 'palette.dusk.desc',
    preview: { dark: ['#0E333B', '#F2A65A', '#8FD3C1'], light: ['#DFF0EC', '#F2A65A', '#175D5B'] },
  },
  {
    id: 'golestan',
    labelKey: 'palette.golestan',
    descKey: 'palette.golestan.desc',
    preview: { dark: ['#123B36', '#E2B25C', '#C6554F'], light: ['#DCE8D0', '#E2B25C', '#7A5A1D'] },
  },
  {
    id: 'porcelain',
    labelKey: 'palette.porcelain',
    descKey: 'palette.porcelain.desc',
    preview: { dark: ['#1C2A36', '#3B63E0', '#9DB7FF'], light: ['#F1F4F6', '#3B63E0', '#16232C'] },
  },
  {
    id: 'sakura',
    labelKey: 'palette.sakura',
    descKey: 'palette.sakura.desc',
    preview: { dark: ['#2A0B26', '#F25C9A', '#FFE4F0'], light: ['#FFF0F6', '#F25C9A', '#3B0B23'] },
  },
  {
    id: 'emerald',
    labelKey: 'palette.emerald',
    descKey: 'palette.emerald.desc',
    preview: { dark: ['#06241F', '#34D399', '#DAFBEF'], light: ['#E9FBF4', '#34D399', '#043D2E'] },
  },
  {
    id: 'violet',
    labelKey: 'palette.violet',
    descKey: 'palette.violet.desc',
    preview: { dark: ['#140A30', '#7C3AED', '#EDE9FE'], light: ['#F3EEFF', '#7C3AED', '#2E1065'] },
  },
  {
    id: 'crimson',
    labelKey: 'palette.crimson',
    descKey: 'palette.crimson.desc',
    preview: { dark: ['#280A13', '#E11D48', '#FFE4E8'], light: ['#FFF1F2', '#E11D48', '#5C0A1F'] },
  },
]

export interface SceneMeta {
  id: SceneId
  labelKey: MessageKey
  supportsPattern: boolean
}

export const SCENES: readonly SceneMeta[] = [
  { id: 'ambient', labelKey: 'scene.ambient', supportsPattern: true },
  { id: 'dusk', labelKey: 'scene.dusk', supportsPattern: false },
  { id: 'golestan', labelKey: 'scene.golestan', supportsPattern: true },
  { id: 'dawn', labelKey: 'scene.dawn', supportsPattern: false },
  { id: 'minimal', labelKey: 'scene.minimal', supportsPattern: false },
]

export function sceneSupportsPattern(id: WallpaperId | string): boolean {
  return SCENES.some((scene) => scene.id === id && scene.supportsPattern)
}

export function isSceneId(value: unknown): value is SceneId {
  return typeof value === 'string' && (SCENE_IDS as readonly string[]).includes(value)
}
