'use client'
import { useAuth, useTranslation } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

import { Fa } from '../Fa.tsx'

/** Top of the side menu: volunteers and members, each in its own place, then the attendance scanner. */
export function PeopleNavLinks() {
  const { user } = useAuth<{ role?: string }>()
  const { i18n } = useTranslation()
  const path = usePathname()
  if (!user || !['admin', 'volunteerManager'].includes(user.role ?? '')) return null
  const fr = i18n.language === 'fr'
  const links = [
    ['/admin/volunteers', 'hand', fr ? 'Bénévoles' : 'المتطوعون'],
    ['/admin/membership', 'idCard', fr ? 'Membres adhérents' : 'المنخرطون'],
    ['/admin/scan', 'qrcode', fr ? 'Présence (scan)' : 'مسح الحضور'],
  ] as const
  return (
    <div className="ajf-nav">
      {links.map(([href, icon, label]) => (
        <a key={href} className="ajf-nav__link" href={href} aria-current={path === href ? 'page' : undefined}><Fa name={icon} size={15} />{label}</a>
      ))}
    </div>
  )
}
