import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useSettings } from '@/features/settings/SettingsProvider'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { useStorageSlice } from '@/lib/storage'
import {
  CURRENCIES_CACHE_KEY,
  currenciesCacheFresh,
  currencyName,
  FALLBACK_CURRENCIES,
  fetchCurrencies,
  normalizeCurrenciesCache,
} from './frankfurter'

export function MarketsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings()
  const { t, lang } = useI18n()
  const currenciesSlice = useStorageSlice(CURRENCIES_CACHE_KEY, normalizeCurrenciesCache)
  const [currencies, setCurrencies] = useState<Record<string, string>>(FALLBACK_CURRENCIES)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [draftBase, setDraftBase] = useState(settings.markets.base)
  const [draftQuotes, setDraftQuotes] = useState<string[]>(settings.markets.quotes)
  const [error, setError] = useState<MessageKey | null>(null)

  useEffect(() => {
    if (!open) return
    setDraftBase(settings.markets.base)
    setDraftQuotes([...settings.markets.quotes])
    setError(null)
    setLoadError(false)

    const cached = currenciesSlice.value
    const baseMap = cached ? { ...FALLBACK_CURRENCIES, ...cached.currencies } : FALLBACK_CURRENCIES
    setCurrencies(baseMap)
    if (cached && currenciesCacheFresh(cached, Date.now())) return

    const controller = new AbortController()
    setLoading(true)
    fetchCurrencies(controller.signal)
      .then((map) => {
        setCurrencies({ ...FALLBACK_CURRENCIES, ...map })
        currenciesSlice.setValue({ version: 1, fetchedAt: Date.now(), currencies: map })
        setLoadError(false)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        if ((err as Error).name === 'RequestAbortedError') return
        setLoadError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => {
      controller.abort()
    }
  }, [open])

  const names = useMemo(() => ({ ...FALLBACK_CURRENCIES, ...currencies }), [currencies])
  const codes = useMemo(() => {
    const set = new Set<string>([
      ...Object.keys(FALLBACK_CURRENCIES),
      ...Object.keys(currencies),
      draftBase,
      ...draftQuotes,
    ])
    return [...set].filter((code) => /^[A-Z]{3}$/.test(code)).sort()
  }, [currencies, draftBase, draftQuotes])

  const locale = lang === 'fa' ? 'fa-IR' : 'en-US'
  const optionLabel = (code: string) => `${code} — ${currencyName(code, locale, names)}`

  const changeBase = (next: string) => {
    setError(null)
    setDraftBase(next)
    setDraftQuotes((previous) => {
      const filtered = previous.filter((quote) => quote !== next)
      if (filtered.length > 0) return filtered
      const replacement = codes.find((code) => code !== next)
      return replacement ? [replacement] : previous
    })
  }

  const changeQuote = (index: number, next: string) => {
    setError(null)
    setDraftQuotes((previous) => previous.map((quote, i) => (i === index ? next : quote)))
  }

  const addQuote = () => {
    if (draftQuotes.length >= 4) {
      setError('markets.maxPairs')
      return
    }
    const candidate = codes.find((code) => code !== draftBase && !draftQuotes.includes(code))
    if (!candidate) return
    setDraftQuotes((previous) => [...previous, candidate])
    setError(null)
  }

  const removeQuote = (index: number) => {
    if (draftQuotes.length <= 1) {
      setError('markets.emptyQuotes')
      return
    }
    setDraftQuotes((previous) => previous.filter((_, i) => i !== index))
    setError(null)
  }

  const save = () => {
    const quotes = draftQuotes.filter((quote) => quote !== draftBase)
    if (quotes.length === 0) {
      setError('markets.emptyQuotes')
      return
    }
    if (quotes.length > 4) {
      setError('markets.maxPairs')
      return
    }
    if (new Set(quotes).size !== quotes.length) {
      setError('markets.sameCurrency')
      return
    }
    update((previous) => ({
      ...previous,
      markets: { ...previous.markets, base: draftBase, quotes },
    }))
    onClose()
  }

  const turnOff = () => {
    update((previous) => ({
      ...previous,
      markets: { ...previous.markets, enabled: false },
    }))
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('markets.dialogTitle')}
      size="md"
      footer={
        <div className="dialog-foot-split">
          <div>
            {settings.markets.enabled ? (
              <Button variant="dangerGhost" size="sm" onClick={turnOff}>
                {t('markets.turnOff')}
              </Button>
            ) : null}
          </div>
          <div className="dialog-foot-actions">
            <Button variant="quiet" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={save}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="form-stack">
        <div className="field">
          <label className="label" htmlFor="market-base">
            {t('markets.baseLabel')}
          </label>
          <select
            id="market-base"
            className="select"
            value={draftBase}
            onChange={(event) => changeBase(event.target.value)}
          >
            {codes.map((code) => (
              <option key={code} value={code}>
                {optionLabel(code)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <span className="label">{t('markets.quotesLabel')}</span>
          <div className="quote-list">
            {draftQuotes.map((quote, index) => (
              <div className="quote-row" key={quote}>
                <span className="quote-base ltr" aria-hidden="true">
                  {draftBase} →
                </span>
                <select
                  className="select"
                  value={quote}
                  onChange={(event) => changeQuote(index, event.target.value)}
                  aria-label={`${t('markets.quotesLabel')} ${index + 1}`}
                >
                  {codes
                    .filter(
                      (code) =>
                        code !== draftBase && (code === quote || !draftQuotes.includes(code)),
                    )
                    .map((code) => (
                      <option key={code} value={code}>
                        {optionLabel(code)}
                      </option>
                    ))}
                </select>
                <IconButton
                  label={t('markets.removePair')}
                  onClick={() => removeQuote(index)}
                  disabled={draftQuotes.length <= 1}
                >
                  <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                </IconButton>
              </div>
            ))}
          </div>
          <div>
            <Button variant="ghost" size="sm" onClick={addQuote} disabled={draftQuotes.length >= 4}>
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              {t('markets.addPair')}
            </Button>
          </div>
        </div>

        {loading ? (
          <p className="hint" role="status">
            {t('markets.loadingCurrencies')}
          </p>
        ) : null}
        {loadError ? (
          <p className="dialog-error" role="status">
            {t('markets.currenciesError')}
          </p>
        ) : null}
        {error ? (
          <p className="field-error" role="status">
            {t(error)}
          </p>
        ) : null}

        <p className="hint">{t('markets.sourceNote')}</p>
      </div>
    </Dialog>
  )
}
