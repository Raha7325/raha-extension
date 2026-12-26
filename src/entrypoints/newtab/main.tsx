import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/index.css'
import { App } from '@/app/App'
import { applyThemeToDocument } from '@/features/appearance/theme'
import { normalizeSettings, SETTINGS_KEY } from '@/features/settings/settings'
import { readStored } from '@/lib/storage'

async function bootstrap() {
  const settings = await readStored(SETTINGS_KEY, normalizeSettings)
  applyThemeToDocument(settings.appearance)
  const root = document.getElementById('root')
  if (!root) return
  createRoot(root).render(
    <StrictMode>
      <App initialSettings={settings} />
    </StrictMode>,
  )
}

void bootstrap()
