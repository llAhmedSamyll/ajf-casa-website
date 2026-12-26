'use client'
import { useTranslation } from '@payloadcms/ui'

import { Fa } from '../Fa.tsx'

/** Back to the public website, in the reader's language: in the header of every admin page, and above the sign-in form. */
export function BackToSite({ login }: { login?: boolean }) {
  const { i18n } = useTranslation()
  const lang = i18n.language === 'fr' ? 'fr' : 'ar'
  const label = lang === 'fr' ? 'Retour au site' : 'العودة إلى الموقع'
  return (
    <a className={login ? 'ajf-site is-login' : 'ajf-site'} href={`/${lang}`} title={label} aria-label={label}>
      <Fa name={login ? 'home' : 'globe'} size={16} />
      <span>{label}</span>
    </a>
  )
}
export const BackToSiteLogin = () => <BackToSite login />
