import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useSettings } from '@/features/settings/SettingsProvider'
import { useI18n } from '@/lib/i18n'
import { removeOriginAccess } from '@/lib/permissions'
import { NETWORK_ORIGIN } from './network-api'

export function NetworkDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t } = useI18n()

  const turnOff = () => {
    update((previous) => ({
      ...previous,
      network: { ...previous.network, enabled: false },
    }))
    onClose()
    void removeOriginAccess(NETWORK_ORIGIN)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('network.dialogTitle')}
      size="sm"
      footer={
        <div className="dialog-foot-split">
          <div>
            {settings.network.enabled ? (
              <Button variant="dangerGhost" size="sm" onClick={turnOff}>
                {t('network.turnOff')}
              </Button>
            ) : null}
          </div>
          <div className="dialog-foot-actions">
            <Button variant="quiet" onClick={onClose}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="form-stack">
        <p className="hint">{t('network.sourceNote')}</p>
      </div>
    </Dialog>
  )
}
