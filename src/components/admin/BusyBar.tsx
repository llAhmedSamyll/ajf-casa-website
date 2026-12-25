'use client'
import { useRouteTransition, useTranslation } from '@payloadcms/ui'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'

/**
 * Says "loading" whenever a list, search, filter or page of the dashboard is on its way, so nothing looks blank or
 * stuck: a pill at the top of the screen, and the old content dimmed underneath. After 12 seconds it offers a reload.
 */
export function BusyBar({ children }: { children?: ReactNode }) {
  const { i18n } = useTranslation()
  const { isTransitioning } = useRouteTransition()
  const path = usePathname(), query = useSearchParams()?.toString()
  const [leaving, setLeaving] = useState(false)
  const [slow, setSlow] = useState(false)
  const busy = isTransitioning || leaving
  const fr = i18n.language === 'fr'

  // Ordinary links and forms (people pages, dashboard) reload the page: show the same sign until it leaves.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return
      const to = new URL(a.href, window.location.href)
      if (to.origin !== window.location.origin || (to.pathname === window.location.pathname && to.search === window.location.search)) return
      setTimeout(() => { if (!e.defaultPrevented) setLeaving(true) }, 0)
    }
    const submit = (e: SubmitEvent) => { if (!e.defaultPrevented && (e.target as HTMLFormElement).matches('.ajf-search')) setLeaving(true) }
    const back = () => setLeaving(false)
    document.addEventListener('click', click)
    document.addEventListener('submit', submit)
    window.addEventListener('pageshow', back)
    window.addEventListener('popstate', back)
    return () => { document.removeEventListener('click', click); document.removeEventListener('submit', submit); window.removeEventListener('pageshow', back); window.removeEventListener('popstate', back) }
  }, [])
  useEffect(() => { setLeaving(false) }, [path, query])
  useEffect(() => {
    document.documentElement.classList.toggle('ajf-is-busy', busy)
    if (!busy) { setSlow(false); return }
    const t = setTimeout(() => setSlow(true), 12_000)
    return () => clearTimeout(t)
  }, [busy])

  return (
    <>
      {children}
      <div className={`ajf-busy${busy ? ' is-on' : ''}`} role="status" aria-live="polite" dir={fr ? 'ltr' : 'rtl'}>
        {busy && <><span className="spin" aria-hidden="true" /><span>{slow ? (fr ? 'C’est plus long que d’habitude.' : 'يستغرق وقتًا أطول من المعتاد.') : fr ? 'Chargement…' : 'جارٍ التحميل…'}</span>{slow && <button type="button" onClick={() => window.location.reload()}>{fr ? 'Recharger' : 'إعادة التحميل'}</button>}</>}
      </div>
    </>
  )
}
