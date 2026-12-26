import {
  CalendarDays,
  ChartLine,
  Clock3,
  CloudSun,
  Heart,
  Link2,
  type LucideIcon,
  Newspaper,
  RotateCcw,
  Wifi,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Switch } from '@/components/ui/Switch'
import {
  defaultLayout,
  hideWidget,
  showWidget,
  WIDGET_IDS,
  type WidgetId,
} from '@/features/layout/grid-engine'
import { LAYOUT_KEY, normalizeLayout } from '@/features/layout/layout-store'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { useStorageSlice } from '@/lib/storage'

const WIDGET_ICONS: Record<WidgetId, LucideIcon> = {
  clock: Clock3,
  weather: CloudSun,
  calendar: CalendarDays,
  links: Link2,
  reading: Newspaper,
  markets: ChartLine,
  companion: Heart,
  network: Wifi,
}

export function WidgetsPanel() {
  const { t } = useI18n()
  const layoutSlice = useStorageSlice(LAYOUT_KEY, normalizeLayout)
  const [error, setError] = useState<MessageKey | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const toggle = (id: WidgetId, next: boolean) => {
    if (next) {
      const shown = showWidget(layoutSlice.value, id)
      if (!shown) {
        setError('settings.widgets.reEnableFailed')
        return
      }
      setError(null)
      layoutSlice.setValue(shown)
      return
    }
    setError(null)
    layoutSlice.setValue(hideWidget(layoutSlice.value, id))
  }

  return (
    <div className="settings-sections">
      <p className="hint">{t('settings.widgets.hint')}</p>

      <div className="widget-toggle-list">
        {WIDGET_IDS.map((id) => {
          const Icon = WIDGET_ICONS[id]
          const title = t(`widget.${id}.title` as MessageKey)
          const placement = layoutSlice.value.widgets[id]
          return (
            <div className="widget-toggle-row" key={id}>
              <span className="widget-toggle-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.7} />
              </span>
              <div className="widget-toggle-copy">
                <span className="widget-toggle-name">{title}</span>
                <span className="widget-toggle-desc">{t(`widget.${id}.desc` as MessageKey)}</span>
              </div>
              <Switch
                checked={placement.visible}
                onChange={(next) => toggle(id, next)}
                label={title}
              />
            </div>
          )
        })}
      </div>

      {error ? (
        <p className="field-error" role="status">
          {t(error)}
        </p>
      ) : null}

      <div className="settings-actions">
        <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={14} strokeWidth={1.9} aria-hidden="true" />
          {t('settings.widgets.reset')}
        </Button>
      </div>

      <p className="hint">{t('settings.widgets.narrowNote')}</p>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          layoutSlice.setValue(defaultLayout())
          setConfirmReset(false)
        }}
        title={t('settings.widgets.resetConfirmTitle')}
        message={t('settings.widgets.resetConfirmBody')}
        confirmLabel={t('settings.widgets.resetConfirm')}
      />
    </div>
  )
}
