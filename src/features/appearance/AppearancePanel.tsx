import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { SwitchRow } from '@/components/ui/Switch'
import { useSettings } from '@/features/settings/SettingsProvider'
import type { Settings } from '@/features/settings/settings'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { deleteStoredWallpaper } from '@/lib/idb'
import { FONT_FAMILIES, FONT_SIZE_IDS, type FontFamilyId, type FontSizeId } from './fonts'
import {
  DIM_IDS,
  PALETTES,
  SCENES,
  type SceneId,
  sceneSupportsPattern,
  THEME_MODES,
  type WallpaperId,
} from './palettes'
import { useResolvedTheme } from './ThemeProvider'
import {
  notifyWallpaperChanged,
  saveCustomWallpaperFile,
  type WallpaperUploadError,
} from './upload'
import { useCustomWallpaperUrl } from './useCustomWallpaperUrl'
import { SceneThumbnail } from './WallpaperLayer'

const UPLOAD_ERROR_KEYS: Record<WallpaperUploadError, MessageKey> = {
  type: 'settings.appearance.uploadErrorType',
  size: 'settings.appearance.uploadErrorSize',
  decode: 'settings.appearance.uploadErrorDecode',
  storage: 'settings.appearance.uploadErrorStorage',
}

export function AppearancePanel() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const resolvedTheme = useResolvedTheme()
  const customUrl = useCustomWallpaperUrl(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<MessageKey | null>(null)
  const appearance = settings.appearance

  const patchAppearance = (patch: Partial<Settings['appearance']>) => {
    update((previous) => ({
      ...previous,
      appearance: { ...previous.appearance, ...patch },
    }))
  }

  const selectWallpaper = (id: WallpaperId) => {
    setUploadError(null)
    patchAppearance({ wallpaperId: id })
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setUploadError(null)
    const result = await saveCustomWallpaperFile(file)
    setUploading(false)
    if (!result.ok) {
      setUploadError(UPLOAD_ERROR_KEYS[result.error])
      return
    }
    patchAppearance({ wallpaperId: 'custom' })
  }

  const removeCustom = async () => {
    setUploadError(null)
    await deleteStoredWallpaper()
    notifyWallpaperChanged()
    if (appearance.wallpaperId === 'custom') patchAppearance({ wallpaperId: 'ambient' })
  }

  const patternsSupported = sceneSupportsPattern(appearance.wallpaperId)

  return (
    <div className="settings-sections">
      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.theme')}</h3>
        <Segmented
          value={appearance.theme}
          onChange={(value) => patchAppearance({ theme: value })}
          label={t('settings.appearance.theme')}
          options={THEME_MODES.map((value) => ({ value, label: t(`theme.${value}`) }))}
        />
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.typography')}</h3>
        <label className="label" htmlFor="settings-font-family">
          {t('settings.appearance.fontFamily')}
        </label>
        <select
          id="settings-font-family"
          className="select settings-select"
          value={appearance.fontFamily}
          onChange={(event) => patchAppearance({ fontFamily: event.target.value as FontFamilyId })}
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font.id} value={font.id}>
              {t(font.labelKey)}
            </option>
          ))}
        </select>
        <span className="label">{t('settings.appearance.fontSize')}</span>
        <Segmented
          value={appearance.fontSize}
          onChange={(value) => patchAppearance({ fontSize: value as FontSizeId })}
          label={t('settings.appearance.fontSize')}
          options={FONT_SIZE_IDS.map((value) => ({
            value,
            label: t(`fontSize.${value}`),
          }))}
        />
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.palette')}</h3>
        <div className="palette-grid">
          {PALETTES.map((palette) => {
            const active = appearance.palette === palette.id
            const colors = palette.preview[resolvedTheme]
            return (
              <button
                key={palette.id}
                type="button"
                className="palette-card"
                data-on={active}
                aria-pressed={active}
                onClick={() => patchAppearance({ palette: palette.id })}
              >
                <span className="palette-swatches" aria-hidden="true">
                  <i style={{ background: colors[0] }} />
                  <i style={{ background: colors[1] }} />
                  <i style={{ background: colors[2] }} />
                </span>
                <span className="palette-name">{t(palette.labelKey)}</span>
                <span className="palette-desc">{t(palette.descKey)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.wallpaper')}</h3>
        <div className="scene-grid">
          {SCENES.map((scene) => {
            const active = appearance.wallpaperId === scene.id
            return (
              <button
                key={scene.id}
                type="button"
                className="scene-option"
                data-on={active}
                aria-pressed={active}
                onClick={() => selectWallpaper(scene.id)}
              >
                <SceneThumbnail id={scene.id as SceneId} />
                <span>{t(scene.labelKey)}</span>
              </button>
            )
          })}
          <div className="scene-custom">
            {customUrl ? (
              <button
                type="button"
                className="scene-option"
                data-on={appearance.wallpaperId === 'custom'}
                aria-pressed={appearance.wallpaperId === 'custom'}
                onClick={() => selectWallpaper('custom')}
              >
                <span
                  className="wp-thumb wp-thumb-custom"
                  style={{ backgroundImage: `url("${customUrl}")` }}
                  aria-hidden="true"
                />
                <span>{t('scene.custom')}</span>
              </button>
            ) : (
              <div className="scene-option scene-option-static">
                <span className="wp-thumb wp-thumb-empty" aria-hidden="true">
                  <ImagePlus size={22} strokeWidth={1.6} />
                </span>
                <span>{t('scene.custom')}</span>
              </div>
            )}
            <div className="scene-custom-actions">
              <input
                ref={fileInputRef}
                id="wallpaper-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="sr-only"
                onChange={(event) => {
                  void handleFile(event)
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <LoaderCircle size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Upload size={14} strokeWidth={1.9} aria-hidden="true" />
                )}
                {uploading
                  ? t('settings.appearance.uploading')
                  : customUrl
                    ? t('settings.appearance.replace')
                    : t('settings.appearance.upload')}
              </Button>
              {customUrl ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    void removeCustom()
                  }}
                >
                  <Trash2 size={14} strokeWidth={1.9} aria-hidden="true" />
                  {t('settings.appearance.remove')}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <p className="hint">{t('settings.appearance.customHint')}</p>
        {uploadError ? (
          <p className="field-error" role="status">
            {t(uploadError)}
          </p>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.dim')}</h3>
        <Segmented
          value={appearance.dim}
          onChange={(value) => patchAppearance({ dim: value })}
          label={t('settings.appearance.dim')}
          options={DIM_IDS.map((value) => ({ value, label: t(`dim.${value}`) }))}
        />
        <SwitchRow
          label={t('settings.appearance.pattern')}
          description={patternsSupported ? undefined : t('settings.appearance.patternDisabled')}
          checked={appearance.pattern && patternsSupported}
          disabled={!patternsSupported}
          onChange={(next) => patchAppearance({ pattern: next })}
        />
      </section>
    </div>
  )
}
