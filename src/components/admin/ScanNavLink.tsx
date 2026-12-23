'use client'
import { useAuth, useTranslation } from '@payloadcms/ui'

/** Sidebar shortcut to the attendance scanner (team members who handle volunteers). */
export function ScanNavLink() {
  const { user } = useAuth<{ role?: string }>()
  const { i18n } = useTranslation()
  if (!user || !['admin', 'volunteerManager'].includes(user.role ?? '')) return null
  const fr = i18n.language === 'fr'
  return (
    <>
      <a className="nav__link ajf-scan-link" href="/admin/membership">
        <span aria-hidden="true">✎</span> {fr ? 'Demandes d’adhésion' : 'طلبات الانخراط'}
      </a>
      <a className="nav__link ajf-scan-link" href="/admin/scan">
        <span aria-hidden="true">▣</span> {fr ? 'Scanner (présence / carte membre)' : 'مسح QR (حضور / بطاقة عضو)'}
      </a>
    </>
  )
}
