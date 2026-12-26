import type { MessageKey } from '@/lib/i18n/messages.en'

export const FONT_FAMILY_IDS = [
  'editorial',
  'manrope',
  'vazirmatn',
  'instrument',
  'lora',
  'fraunces',
  'dmsans',
  'rubik',
] as const
export type FontFamilyId = (typeof FONT_FAMILY_IDS)[number]

export const FONT_SIZE_IDS = ['small', 'default', 'large'] as const
export type FontSizeId = (typeof FONT_SIZE_IDS)[number]

export interface FontFamilyMeta {
  id: FontFamilyId
  labelKey: MessageKey
}

export const FONT_FAMILIES: readonly FontFamilyMeta[] = [
  { id: 'editorial', labelKey: 'font.editorial' },
  { id: 'manrope', labelKey: 'font.manrope' },
  { id: 'vazirmatn', labelKey: 'font.vazirmatn' },
  { id: 'instrument', labelKey: 'font.instrument' },
  { id: 'lora', labelKey: 'font.lora' },
  { id: 'fraunces', labelKey: 'font.fraunces' },
  { id: 'dmsans', labelKey: 'font.dmsans' },
  { id: 'rubik', labelKey: 'font.rubik' },
]

export const FONT_SIZES: readonly FontSizeId[] = FONT_SIZE_IDS
