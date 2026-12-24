'use client'
import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; lang?: 'ar' | 'fr'; quiet?: boolean }

/** Keeps a fault inside one part of the dashboard: that part shows a message, everything else keeps working. */
export class SafePart extends Component<Props, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.error('[admin] part failed', error) }
  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.quiet) return null
    const fr = this.props.lang === 'fr'
    return (
      <div className="ajf-partfail" role="alert">
        <p>{fr ? 'Cette partie n’a pas pu s’afficher. Le reste du tableau de bord fonctionne.' : 'تعذّر عرض هذا الجزء. بقية لوحة التحكم تعمل بشكل عادي.'}</p>
        <button type="button" className="ajf-btn" onClick={() => window.location.reload()}>{fr ? 'Recharger' : 'إعادة التحميل'}</button>
      </div>
    )
  }
}
