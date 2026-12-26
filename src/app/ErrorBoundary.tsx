import { Component, type ErrorInfo, type ReactNode } from 'react'
import { resolveLanguage } from '@/lib/i18n/locales'
import { translate } from '@/lib/i18n/translate'

export class ErrorBoundary extends Component<{ children: ReactNode }, { crashed: boolean }> {
  override state = { crashed: false }

  static getDerivedStateFromError(): { crashed: boolean } {
    return { crashed: true }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Raha does not report errors anywhere; the fallback screen is all we need.
  }

  override render() {
    if (!this.state.crashed) return this.props.children
    const lang = resolveLanguage(undefined)
    return (
      <div className="crash-screen" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
        <div className="glass-card crash-card">
          <h1>{translate(lang, 'app.crashed')}</h1>
          <button
            type="button"
            className="btn btn-primary btn-md"
            onClick={() => location.reload()}
          >
            {translate(lang, 'app.reload')}
          </button>
        </div>
      </div>
    )
  }
}
