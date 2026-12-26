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
    preview: { dark: ['#0D1730', '#E2A63E', '#F3EDDF'], light: ['#DCE7F3', '#E2A63E', '#151B27'] },
  },
  {
    id: 'dusk',
    labelKey: 'palette.dusk',
    descKey: 'palette.dusk.desc',
    preview: { dark: ['#10373D', '#F2A55C', '#86D4C0'], light: ['#DAEFEA', '#F2A55C', '#8B4A14'] },
  },
  {
    id: 'golestan',
    labelKey: 'palette.golestan',
    descKey: 'palette.golestan.desc',
    preview: { dark: ['#123E39', '#E4B45E', '#CD5850'], light: ['#CBE0C5', '#E4B45E', '#7F5814'] },
  },
  {
    id: 'porcelain',
    labelKey: 'palette.porcelain',
    descKey: 'palette.porcelain.desc',
    preview: { dark: ['#1D2B3A', '#3D63E6', '#9FB9FF'], light: ['#F1F5F8', '#3D63E6', '#151B27'] },
  },
  {
    id: 'sakura',
    labelKey: 'palette.sakura',
    descKey: 'palette.sakura.desc',
    preview: { dark: ['#45143E', '#F25C9A', '#F8A8CA'], light: ['#FFF0F6', '#F25C9A', '#A11D62'] },
  },
  {
    id: 'emerald',
    labelKey: 'palette.emerald',
    descKey: 'palette.emerald.desc',
    preview: { dark: ['#0C3B34', '#34D399', '#6EE7B7'], light: ['#E9FBF4', '#34D399', '#047056'] },
  },
  {
    id: 'violet',
    labelKey: 'palette.violet',
    descKey: 'palette.violet.desc',
    preview: { dark: ['#2B1263', '#7C3AED', '#C4B5FD'], light: ['#F3EEFF', '#7C3AED', '#5B21B6'] },
  },
  {
    id: 'crimson',
    labelKey: 'palette.crimson',
    descKey: 'palette.crimson.desc',
    preview: { dark: ['#4A101F', '#E11D48', '#FDA4AF'], light: ['#FFF1F2', '#E11D48', '#9F1239'] },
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
