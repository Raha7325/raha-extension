import { Check, LayoutGrid, Settings } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/lib/i18n'

export function PageControls({
  editing,
  onToggleEditing,
  onOpenSettings,
}: {
  editing: boolean
  onToggleEditing: () => void
  onOpenSettings: () => void
}) {
  const { t } = useI18n()
  return (
    <div className="page-controls">
      {editing ? (
        <Button variant="primary" size="sm" onClick={onToggleEditing}>
          <Check size={15} strokeWidth={2.2} aria-hidden="true" />
          {t('page.done')}
        </Button>
      ) : (
        <>
          <button
            type="button"
            className="top-ctrl"
            onClick={onToggleEditing}
            aria-label={t('page.editLayoutAria')}
            title={t('page.editLayoutAria')}
          >
            <LayoutGrid size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t('page.editLayout')}</span>
          </button>
          <button
            type="button"
            className="top-ctrl"
            onClick={onOpenSettings}
            aria-label={t('page.openSettingsAria')}
            title={t('page.settings')}
          >
            <Settings size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t('page.settings')}</span>
          </button>
        </>
      )}
    </div>
  )
}
