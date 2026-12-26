import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Segmented } from '@/components/ui/Segmented'
import { useSettings } from '@/features/settings/SettingsProvider'
import { COMPANION_KINDS, type CompanionKind } from '@/features/settings/settings'
import { useI18n } from '@/lib/i18n'
import { cleanText } from '@/lib/text'

export function CompanionDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const [name, setName] = useState(settings.companion.name)
  const [kind, setKind] = useState<CompanionKind>(settings.companion.kind)

  useEffect(() => {
    if (!open) return
    setName(settings.companion.name)
    setKind(settings.companion.kind)
  }, [open, settings.companion.name, settings.companion.kind])

  const defaultName = t('companion.defaultName')
  const save = () => {
    const cleaned = cleanText(name, 24) || defaultName
    update((previous) => ({
      ...previous,
      companion: { ...previous.companion, name: cleaned, kind },
    }))
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('companion.dialogTitle')}
      size="sm"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={save}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="form-stack">
        <div className="field">
          <span className="label" id="companion-kind-label">
            {t('companion.kindLabel')}
          </span>
          <div>
            <Segmented
              value={kind}
              onChange={setKind}
              label={t('companion.kindLabel')}
              options={COMPANION_KINDS.map((value) => ({
                value,
                label: t(`companion.kind.${value}`),
              }))}
            />
          </div>
          <span className="hint">{t('companion.kindHint')}</span>
        </div>

        <div className="field">
          <label className="label" htmlFor="companion-name">
            {t('companion.nameLabel')}
          </label>
          <input
            id="companion-name"
            className="input"
            value={name}
            maxLength={24}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                save()
              }
            }}
            placeholder={t('companion.namePlaceholder')}
            autoComplete="off"
          />
          <span className="hint">{t('companion.nameHint')}</span>
        </div>
      </div>
    </Dialog>
  )
}
