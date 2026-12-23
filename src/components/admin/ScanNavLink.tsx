'use client'
import { useAuth, useTranslation } from '@payloadcms/ui'

/** Sidebar shortcut to the attendance scanner (team members who handle volunteers). */
export function ScanNavLink() {
  const { user } = useAuth<{ role?: string }>()
  const { i18n } = useTranslation()
  if (!user || !['admin', 'volunteerManager'].includes(user.role ?? '')) return null
  return (
    <a className="nav__link ajf-scan-link" href="/admin/scan">
      <span aria-hidden="true">▣</span> {i18n.language === 'fr' ? 'Scanner la présence' : 'مسح الحضور (QR)'}
    </a>
  )
}
