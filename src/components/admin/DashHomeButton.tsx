'use client'
import { useTranslation } from '@payloadcms/ui'
import { usePathname, useRouter } from 'next/navigation'

import { Fa } from '../Fa.tsx'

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
      <Fa name="gauge" size={17} />
      <span>{fr ? 'Tableau de bord' : 'لوحة التحكم'}</span>
    </a>
  )
}
