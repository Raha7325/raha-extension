import { useSettings } from '@/features/settings/SettingsProvider'
import { isSceneId, SCENES, type SceneId } from './palettes'
import { WallpaperScene } from './scenes'
import { useCustomWallpaperUrl } from './useCustomWallpaperUrl'

export function WallpaperLayer() {
  const { settings } = useSettings()
  const { wallpaperId, dim, pattern } = settings.appearance
  const custom = wallpaperId === 'custom'
  const customUrl = useCustomWallpaperUrl(custom)
  const scene: SceneId = isSceneId(wallpaperId) ? wallpaperId : 'ambient'

  return (
    <div className="wallpaper-layer" data-dim={dim} aria-hidden="true">
      {custom && customUrl ? (
        <div className="wp-custom" style={{ backgroundImage: `url("${customUrl}")` }} />
      ) : (
        <WallpaperScene id={scene} pattern={pattern} />
      )}
      <div className="wp-veil" />
      <div className="wp-vignette" />
      <div className="wp-grain" />
    </div>
  )
}

export function SceneThumbnail({ id }: { id: SceneId }) {
  const meta = SCENES.find((scene) => scene.id === id)
  return (
    <div className="wp-thumb" aria-hidden="true">
      <WallpaperScene id={id} pattern={meta?.supportsPattern ?? false} />
    </div>
  )
}
