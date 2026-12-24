'use client'
import { useTranslation } from '@payloadcms/ui'
import { usePathname, useRouter } from 'next/navigation'

/**
 * Header button, in the same place on every admin page: back to the dashboard home (not the public
 * site). Already on the dashboard, it returns to the first tab without reloading.
 */
export function DashHomeButton() {
  const { i18n } = useTranslation()
  const pathname = usePathname()
  const router = useRouter()
  const fr = i18n.language === 'fr'
  return (
    <a
      className="ajf-home"
      href="/admin"
      title={fr ? 'Retour à l’accueil du tableau de bord' : 'العودة إلى بداية لوحة التحكم'}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        if (pathname === '/admin') {
          if (window.location.search) window.history.pushState(null, '', '/admin')
          window.dispatchEvent(new PopStateEvent('popstate'))
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } else router.push('/admin')
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5" /></svg>
      <span>{fr ? 'Tableau de bord' : 'لوحة التحكم'}</span>
    </a>
  )
}
